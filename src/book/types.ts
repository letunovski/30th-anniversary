interface PageText {
  label: string
  bookmark: { short: string; long: string }
  heading: string
}

export interface Picture {
  image?: string
  placeholder: string
}

export interface Media extends Picture {
  caption: string
}

interface CoverText extends PageText {
  date: string
  subtitle: string
  openBook: string
  jumpToContents: string
  contents: {
    heading: string
    introduction: string
    label: string
  }
}

interface OriginText extends PageText {
  introduction: string
  body: string[]
  media?: Media
  sections: {
    heading: string
    byline?: string
    body: string[]
    media?: Media
  }[]
}

interface FoundationText extends PageText {
  introduction: string
  events: { date: string; name: string; description: string }[]
  document: Picture & { heading: string; description: string }
}

interface FamilyText extends PageText, Picture {
  introduction: string
  aside: { heading: string; text: string }
  reading: {
    heading: string
    cards: (Picture & { name: string; text: string })[]
  }
}

interface VoicesText extends PageText {
  media: Media
  subheading: string
  introduction: string
  note: { text: string; attribution: string }
  reading: {
    heading: string
    articles: { date: string; name: string; abstract: string }[]
  }
}

interface CampusText extends PageText {
  introduction: string
  media: Media
  reading: { heading: string; body: string[]; media: Media }
}

interface TodayText extends PageText {
  introduction: string
  metrics: { name: string; value: string }[]
  media: Media
  reading: {
    heading: string
    people: { name: string; story: string }[]
  }
}

interface FutureText extends PageText {
  introduction: string
  quote: { text: string; attribution: string }
  reading: { heading: string; body: string[]; caption: string }
}

export interface LayoutText {
  cover: CoverText
  origin: OriginText
  foundation: FoundationText
  family: FamilyText
  voices: VoicesText
  campus: CampusText
  today: TodayText
  future: FutureText
}

export type LayoutName = keyof LayoutText

export interface PageConfig<Layout extends LayoutName = LayoutName, Text extends string = string> {
  id: string
  layout: Layout
  content: Text
  tab: string
  tabInk: string
}

export type BookConfig = readonly [PageConfig<'cover'>, ...PageConfig<Exclude<LayoutName, 'cover'>>[]]

export interface Locale<Pages extends BookConfig = BookConfig> {
  document: {
    language: string
    title: string
    description: string
    school: string
    fallbackHeading: string
    summary: string
    enableJS: string
  }
  shared: {
    book: string
    bookmarks: string
    contents: string
    continueReading: string
    down: string
    forward: string
    back: string
  }
  pages: { [Page in Pages[number] as Page['content']]: LayoutText[Page['layout']] }
}
