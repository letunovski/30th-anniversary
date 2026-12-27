import type { ReactNode } from 'react'
import type { LayoutName, LayoutText, Locale, PageConfig } from './book'

export interface Page<K extends LayoutName = LayoutName> extends PageConfig<K> {
  text: LayoutText[K]
}

export interface LayoutProps<Layout extends LayoutName = LayoutName> {
  text: LayoutText[Layout]
  contentsButton: ReactNode
  continueButton: ReactNode
  nextLink: ReactNode
  chapters: Page[]
  shared: Locale['shared']
}
