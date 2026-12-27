import type { Locale } from './types.ts'
import { quote, refuse } from './errors.ts'

const addressOf = (html: string) => /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1] ?? ''

export function checkAddress(html: string, robots: string, sitemap: string) {
  const address = addressOf(html)
  if (!/^https?:\/\/[^\s/"&<>?#]+\/([^\s"&<>?#]*\/)?$/.test(address)) {
    refuse([`index.html, canonical link: ${quote(address)} is not a complete web address that ends with /.`])
  }
  const find = (text: string, pattern: RegExp) => [...text.matchAll(pattern)].map((match) => match[1])
  const places: [place: string, found: string[], expected: string][] = [
    ['public/robots.txt, Sitemap', find(robots, /^sitemap:\s*(\S*)/gim), `${address}sitemap.xml`],
    ['public/sitemap.xml, <loc>', find(sitemap, /<loc>\s*([^<]*?)\s*<\/loc>/g), address],
  ]
  refuse(
    places
      .filter(([, found, expected]) => found.length === 0 || found.some((other) => other !== expected))
      .map(([place, found, expected]) => {
        const problem = found.length === 0 ? 'is missing' : found.map(quote).join(', ')
        return `${place}: ${problem}. The canonical link in index.html asks for ${quote(expected)}.`
      }),
  )
}

export function fillDocument(html: string, copy: Locale['document']) {
  const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`)
  const escapeJsonLd = (text: string) => JSON.stringify(text).replaceAll('<', '\\u003c')
  const { language, region } = new Intl.Locale(copy.language).maximize()
  const address = addressOf(html)
  const values: Record<string, string> = {
    ADDRESS: address,
    LANGUAGE: escapeHtml(copy.language),
    TITLE: escapeHtml(copy.title),
    DESCRIPTION: escapeHtml(copy.description),
    FALLBACKHEADING: escapeHtml(copy.fallbackHeading),
    SUMMARY: escapeHtml(copy.summary),
    ENABLEJS: escapeHtml(copy.enableJS),
    OG_LOCALE: escapeHtml(region ? `${language}_${region}` : language),
    JSON_ADDRESS: escapeJsonLd(address),
    JSON_LANGUAGE: escapeJsonLd(copy.language),
    JSON_TITLE: escapeJsonLd(copy.title),
    JSON_SCHOOL: escapeJsonLd(copy.school),
  }
  return html.replace(/%([A-Z_]+)%/g, (token, key) => values[key] ?? token)
}
