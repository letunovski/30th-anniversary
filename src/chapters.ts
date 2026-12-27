import type { ReactNode } from 'react'
import type { LayoutName, LayoutText, Locale, PageConfig } from './book'

/** One row of pages.ts together with its text. */
export interface Page extends PageConfig {
  text: LayoutText[LayoutName]
}

export interface LayoutProps<Layout extends LayoutName = LayoutName> {
  text: LayoutText[Layout]
  /** Ready-made navigation. The continue button leads to the part after the `.spread` that it stands in: EDITING.md. */
  contentsButton: ReactNode
  continueButton: ReactNode
  nextLink: ReactNode
  /** For the cover: all other pages in reading order, and the labels that pages share. */
  chapters: Page[]
  shared: Locale['shared']
}
