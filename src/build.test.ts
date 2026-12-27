/// <reference types="node" />
import { exec } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { stripVTControlCharacters } from 'node:util'
import { describe, expect, test, vi } from 'vitest'
import type { Locale } from './book.ts'
import { checkAddress, fillDocument } from './book.ts'
import * as fixture from './fixture.ts'
import { ru } from './locales/ru.ts'
import { pages } from './pages.ts'

const root = process.cwd()

test('language and title are filled in, and special characters in the title cannot break the page', () => {
  const title = `</title> & "$&"`
  expect(fillDocument('<html lang="%LANGUAGE%"><title>%TITLE%</title>', { ...fixture.locale.document, language: 'en-GB', title })).toBe(
    '<html lang="en-GB"><title>&#60;/title&#62; &#38; &#34;$&#38;&#34;</title>',
  )
})

type Row = Record<string, string>
interface Book {
  pages: Row[]
  locale: typeof fixture.locale
}

/**
 * Runs `npm run build` on a copy of this project after an edit of its files. SUBDIR reaches only this one build: whatever
 * it is outside, and whatever other tests do at the same time, does not matter.
 */
async function buildCopy(edit: (folder: string) => unknown, SUBDIR?: string) {
  const folder = await mkdtemp(join(root, '.build-test-')) // in here the copy finds node_modules
  try {
    const parts = ['index.html', 'package.json', 'public', 'src', 'vite.config.ts']
    for (const part of [...parts, 'tsconfig.json', 'tsconfig.app.json', 'tsconfig.node.json']) {
      const forTests = /\.test\.tsx?$|^(fixture|testing)\.ts$/
      await cp(join(root, part), join(folder, part), { recursive: true, filter: (path) => !forTests.test(basename(path)) })
    }
    await edit(folder)
    const env = { ...process.env, SUBDIR, NODE_ENV: undefined, VITEST: undefined, npm_config_update_notifier: 'false' }
    const [code, output] = await new Promise<[number, string]>((resolve) =>
      exec('npm run build', { cwd: folder, env }, (error, stdout, stderr) =>
        resolve([error ? Number(error.code) || 1 : 0, stripVTControlCharacters(stdout + stderr)]),
      ),
    )
    const built = (file: string) => readFile(join(folder, 'dist', file), 'utf8').catch(() => '')
    const html = await built('index.html')
    const script = await built(/<script [^>]*src="([^"]*)"/.exec(html)?.[1] ?? 'no script')
    return { code, output, html, script }
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
}

/** The same with the book of fixture.ts after an edit. */
function buildBook(edit: (book: Book) => unknown) {
  const book = structuredClone({ pages: fixture.pages, locale: fixture.locale }) as unknown as Book
  edit(book)
  return buildCopy(async (folder) => {
    const list = book.pages.map((page) => `  ${JSON.stringify(page)},\n`).join('')
    await writeFile(
      join(folder, 'src/pages.ts'),
      `import { definePages } from './book.ts'\nexport const pages = definePages([\n${list}])\n`,
    )
    await writeFile(
      join(folder, 'src/locales/ru.ts'),
      `import type { Locale } from '../book.ts'\nimport type { pages } from '../pages.ts'\n` +
        `export const ru: Locale<typeof pages> = ${JSON.stringify(book.locale, null, 2)}\n`,
    )
  })
}

/** The files that hold the public address. The tests take it from here, so that it can be changed without them. */
const [template, robots, sitemap] = ['index.html', 'public/robots.txt', 'public/sitemap.xml'].map((file) =>
  readFileSync(join(root, file), 'utf8'),
)
const address = new DOMParser().parseFromString(template, 'text/html').querySelector<HTMLLinkElement>('link[rel=canonical]')!.href
/** Another address, whatever the first one is. */
const other = address.replace('://', '://other.')

/** A built page says in every place what the locale says, read the way a browser without JavaScript reads it. */
function expectDocument(html: string, copy: Locale['document'], ogLocale: string) {
  const page = new DOMParser().parseFromString(html, 'text/html')
  const all = (selector: string, name: string) => [...page.querySelectorAll(selector)].map((tag) => tag.getAttribute(name))
  const openGraph = [...page.querySelectorAll('meta[property^="og:"]')].map((tag) => [
    tag.getAttribute('property'),
    tag.getAttribute('content'),
  ])
  expect(page.documentElement.lang).toBe(copy.language)
  expect([...page.querySelectorAll('title')].map((title) => title.textContent)).toEqual([copy.title])
  expect(all('meta[name=description]', 'content')).toEqual([copy.description])
  expect(all('link[rel=canonical]', 'href')).toEqual([address])
  expect(openGraph).toEqual([
    ['og:type', 'website'],
    ['og:locale', ogLocale],
    ['og:url', address],
    ['og:title', copy.title],
    ['og:description', copy.description],
  ])
  const jsonLd = [...page.querySelectorAll('script[type="application/ld+json"]')].map((script) => JSON.parse(script.textContent))
  expect(jsonLd).toEqual([
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      url: address,
      name: copy.title,
      inLanguage: copy.language,
      about: { '@type': 'School', name: copy.school },
    },
  ])
  expect([...page.querySelectorAll('noscript h1, noscript p')].map((text) => [text.localName, text.textContent])).toEqual([
    ['h1', copy.fallbackHeading],
    ['p', copy.summary],
    ['p', copy.enableJS],
  ])
  expect(page.querySelectorAll('noscript .fallback > *')).toHaveLength(3) // .fallback: book.css lets these texts scroll
  expect(page.querySelectorAll('body > *')).toHaveLength(2) // noscript and the root: no text has broken out of its place
}

/** Runs the script of a built page inside that page, as a browser does. jsdom does not run modules by itself. */
function start(html: string, script: string) {
  const frame = document.body.appendChild(document.createElement('iframe'))
  const page = frame.contentDocument!
  page.open()
  page.write(html)
  page.close()
  ;(frame.contentWindow as Window & typeof globalThis).eval(script)
  return page
}

describe('the built app', { concurrent: true, timeout: 120_000 }, () => {
  test.each([
    { name: 'production', SUBDIR: undefined, robotsTags: [] },
    { name: 'a preview', SUBDIR: 'staging/pr-42/', robotsTags: ['noindex'] },
  ])('$name has the metadata of the locale, the right robots tag and relative files, and it starts', async ({ SUBDIR, robotsTags }) => {
    const { code, output, html, script } = await buildCopy(() => {}, SUBDIR)
    expect(code, output).toBe(0)
    expectDocument(html, ru.document, fillDocument('%OG_LOCALE%', ru.document))
    expect(html).not.toMatch(/%[A-Z_]+%/)
    const tags = new DOMParser().parseFromString(html, 'text/html').querySelectorAll('meta[name=robots]')
    expect([...tags].map((tag) => tag.getAttribute('content'))).toEqual(robotsTags)
    expect(html.match(/(?:src|href)="[^"]*/g)).toEqual([
      `href="${address}`,
      'href="./favicon.svg',
      expect.stringMatching(/^src="\.\/assets\/.+\.js$/),
      expect.stringMatching(/^href="\.\/assets\/.+\.css$/),
    ])

    const page = start(html, script)
    await vi.waitFor(() => expect(page.querySelectorAll('.chapter')).toHaveLength(pages.length))
    expect(page.querySelector('.chapter:not([inert])')!.id).toBe(pages[0].id)
    expect(page.querySelector('.fallback')).toBeNull() // only for readers without JavaScript
  })

  test('special characters in the texts of the document arrive as they are and break nothing', async () => {
    const copy = {
      language: 'en-GB',
      title: `</title><script>1</script> & "$&" 'a' %SUMMARY%`,
      description: '"><img src=x> & &amp; $1 \u00fc \u2014 \u{1f642}',
      school: '</script><!-- \\ "P" & S\u00f6hne %TITLE%',
      fallbackHeading: '</h1></noscript><b>Notes</b> &lt;',
      summary: '</noscript><script>2</script> & "s"',
      enableJS: '</p></div></noscript> $$ %ENABLEJS%',
    }
    const { code, output, html } = await buildBook(({ locale }) => Object.assign(locale.document, copy))
    expect(code, output).toBe(0)
    expectDocument(html, copy, 'en_GB')
  })
})

describe('the public address', () => {
  const move = (text: string) => text.replaceAll(address, other)

  test('the three files agree', () => {
    expect(() => checkAddress(template, robots, sitemap)).not.toThrow()
  })

  test('it can be replaced everywhere, and the page then has the new one in all its places', () => {
    expect(() => checkAddress(move(template), move(robots), move(sitemap))).not.toThrow()
    const html = fillDocument(move(template), ru.document)
    expect(html.split(other)).toHaveLength(4) // canonical link, og:url, JSON-LD
    expect(html).not.toContain(address)
  })

  const inRobots = (found: string, expected: string) =>
    `- public/robots.txt, Sitemap: ${found}. The canonical link in index.html asks for "${expected}sitemap.xml".`
  const inSitemap = (found: string, expected: string) =>
    `- public/sitemap.xml, <loc>: ${found}. The canonical link in index.html asks for "${expected}".`
  const canonical = (found: string) => `- index.html, canonical link: "${found}" is not a complete web address that ends with /.`

  test.each<[string, [string, string, string], string[]]>([
    ['only index.html is changed', [move(template), robots, sitemap], [inRobots(`"${address}sitemap.xml"`, other), inSitemap(`"${address}"`, other)]],
    ['robots.txt has another one', [template, move(robots), sitemap], [inRobots(`"${other}sitemap.xml"`, address)]],
    ['sitemap.xml has another one', [template, robots, move(sitemap)], [inSitemap(`"${other}"`, address)]],
    ['robots.txt names no sitemap', [template, 'User-agent: *', sitemap], [inRobots('is missing', address)]],
    ['the canonical link is gone', [template.replace('rel="canonical"', ''), robots, sitemap], [canonical('')]],
    ['the canonical link is relative', [template.replace(address, './'), robots, sitemap], [canonical('./')]],
    ['the canonical link has no / at the end', [template.replace(address, address.slice(0, -1)), robots, sitemap], [canonical(address.slice(0, -1))]],
  ])('%s: refused', (_, files, lines) => {
    expect(() => checkAddress(...files)).toThrow(new Error(['The book has mistakes:', ...lines].join('\n')))
  })
})

describe('npm run build', { concurrent: true, timeout: 120_000 }, () => {
  test('builds a correct book', async () => {
    const { code, output, html } = await buildBook(() => {})
    expect(code, output).toBe(0)
    expect(html).toContain('<html lang="en-GB">')
    expect(html).toContain('<title>Test book</title>')
  })

  // Every mistake stops the command, and the output names the page and the field: the type check with the line, the row
  // and the field, the checks in book.ts in words. Page 6 is #meadow; its row is line 8 of the copy's pages.ts.
  test.each<[string, (book: Book) => unknown, RegExp]>([
    ['an unknown layout', ({ pages }) => (pages[5].layout = 'gardn'), /src\/pages\.ts:8:\d+ - error .*'"gardn"' is not assignable to type '"origin" /],
    ['a missing ID', ({ pages }) => delete pages[5].id, /src\/pages\.ts:8:\d+ - error .*Property 'id' is missing/],
    ['a cover in second place', ({ pages }) => pages.unshift(...pages.splice(1, 1)), /src\/pages\.ts:3:\d+ - error .*'"origin"' is not assignable to type '"cover"'/],
    ['a page without its text', ({ locale }) => Reflect.deleteProperty(locale.pages, 'plants'), /src\/locales\/ru\.ts:\d+:\d+ - error .*Property 'plants' is missing/],
    ['a page without its label', ({ locale }) => Reflect.deleteProperty(locale.pages.plants, 'label'), /src\/locales\/ru\.ts:\d+:\d+ - error .*Property 'label' is missing[^]*"plants": \{/],
    ['the text of another layout', ({ pages }) => (pages[5].layout = 'today'), /src\/locales\/ru\.ts:\d+:\d+ - error .*'"?body"?' does not exist/],
    ['an invalid ID', ({ pages }) => (pages[5].id = 'The meadow'), /src\/pages\.ts, page 6 "The meadow", field "id": "The meadow" cannot be an address/],
    ['a duplicate ID', ({ pages }) => (pages[5].id = 'spring'), /src\/pages\.ts, page 6 "spring", field "id": "spring" is already taken by page 2/],
    ['a repeated text key', ({ pages }) => (pages[5].content = 'firstYears'), /src\/pages\.ts:8:\d+ - error .*'"firstYears"' is not assignable to type '"the name of a text that no other page uses"'/],
    ['a blank text key', ({ pages }) => (pages[5].content = ''), /src\/pages\.ts:8:\d+ - error .*'""' is not assignable to type '"the name of a text that no other page uses"'/],
    ['an invalid color', ({ pages }) => (pages[5].tab = 'c6d6cb'), /src\/pages\.ts, page 6 "meadow", field "tab": "c6d6cb" is not a color/],
    ['a blank title', ({ locale }) => (locale.document.title = ' '), /src\/locales\/ru\.ts, field "document\.title": must not be blank/],
    ['a blank label', ({ locale }) => (locale.pages.plants.label = ''), /src\/locales\/ru\.ts, page 6 "meadow", field "pages\.plants\.label": must not be blank/],
    ['blank texts of the document', ({ locale }) => Object.assign(locale.document, { description: '', school: ' ', fallbackHeading: '\n', summary: '\t', enableJS: '\u00a0' }), /"document\.description": must not be blank[^]*"document\.school": must[^]*"document\.fallbackHeading": must[^]*"document\.summary": must[^]*"document\.enableJS": must/],
    ['a missing text of the document', ({ locale }) => Reflect.deleteProperty(locale.document, 'school'), /src\/locales\/ru\.ts:\d+:\d+ - error .*Property 'school' is missing/],
    ['a malformed language tag', ({ locale }) => (locale.document.language = 'en_GB'), /src\/locales\/ru\.ts, field "document\.language": "en_GB" is not a language tag/],
  ])('refuses %s', async (_, edit, message) => {
    const { code, output, html } = await buildBook(edit)
    expect(code, output).not.toBe(0)
    expect(output).toMatch(message)
    expect(html).toBe('')
  })

  test('refuses another address in sitemap.xml', async () => {
    const { code, output, html } = await buildCopy((folder) =>
      writeFile(join(folder, 'public/sitemap.xml'), sitemap.replace(address, other)),
    )
    expect(code, output).not.toBe(0)
    expect(output).toContain(`public/sitemap.xml, <loc>: "${other}". The canonical link in index.html asks for "${address}".`)
    expect(html).toBe('')
  })
})

test('JSON-LD is valid even when the title contains a closing script tag', () => {
  const title = '</script> & "quoted" %SUMMARY%'
  const payload = fillDocument('{"name":%JSON_TITLE%}', { ...ru.document, title })
  expect(payload).not.toContain('</script>')
  expect(JSON.parse(payload).name).toBe(title)
})

test('package.json and package-lock.json ask for the same Node versions', () => {
  const [{ engines }, lock] = ['package.json', 'package-lock.json'].map((file) => JSON.parse(readFileSync(join(root, file), 'utf8')))
  expect(lock.packages[''].engines).toEqual(engines)
})
