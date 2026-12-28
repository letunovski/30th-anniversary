import { existsSync } from 'node:fs'
import { z } from 'zod'

const text = (label: string) => z.string().trim().min(1).describe(label)
const object = z.strictObject
const list = <T extends z.ZodType>(label: string, item: T) => z.array(item).min(1).describe(label)
const heading = text('Заголовок')
const paragraph = text('Текст')
const body = list('Абзацы', paragraph)
const name = text('Название')
const date = text('Дата')
const description = text('Описание')
const attribution = text('Автор')
const caption = text('Подпись')
const picture = {
  placeholder: text('Описание изображения или текст заглушки'),
  image: z.string().nullable().transform(value => value || undefined)
    .refine(path => !path || (/^\/uploads\/[^/\\]+\.(png|jpe?g|webp|gif|avif)$/i.test(path) && existsSync('public' + path)),
      'Выберите файл из public/uploads')
    .optional().describe('Изображение'),
}
const media = object({ ...picture, caption }).describe('Иллюстрация')
const common = {
  label: text('Подпись в оглавлении'),
  bookmark: object({ short: text('Короткая подпись'), long: text('Полная подпись') }).describe('Закладка'),
  heading,
}

export const cover = object({
  ...common,
  date,
  subtitle: text('Подзаголовок'),
  openBook: text('Кнопка открытия книги'),
  jumpToContents: text('Кнопка перехода к содержанию'),
  contents: object({ heading, introduction: text('Вступление'), label: text('Подпись') }).describe('Содержание'),
})

export const layouts = [
  object({
    type: z.literal('origin'), body, media: media.optional().describe('Иллюстрация'),
    sections: list('Разделы', object({
      heading, byline: z.string().optional().describe('Автор и дата'), body,
      media: media.optional().describe('Иллюстрация'),
    })),
  }).describe('Рассказ'),
  object({
    type: z.literal('foundation'),
    events: list('События', object({ date, name, description })),
    document: object({ heading, description, ...picture }).describe('Документ'),
  }).describe('Хронология'),
  object({
    type: z.literal('family'), ...picture,
    aside: object({ heading, text: paragraph }).describe('Врезка'),
    reading: object({
      heading, cards: list('Карточки', object({ ...picture, name, text: paragraph })),
    }).describe('Второй разворот'),
  }).describe('Карточки'),
  object({
    type: z.literal('voices'), media, subheading: text('Подзаголовок'),
    note: object({ text: paragraph, attribution }).describe('Заметка'),
    reading: object({
      heading, articles: list('Статьи', object({ date, name, abstract: text('Аннотация') })),
    }).describe('Второй разворот'),
  }).describe('Журнал'),
  object({
    type: z.literal('campus'), media,
    reading: object({ heading, body, media }).describe('Второй разворот'),
  }).describe('Фоторепортаж'),
  object({
    type: z.literal('today'), media,
    metrics: list('Показатели', object({ name, value: text('Значение') })),
    reading: object({
      heading, people: list('Люди', object({ name: text('Имя'), story: text('История') })),
    }).describe('Второй разворот'),
  }).describe('Цифры и люди'),
  object({
    type: z.literal('future'),
    quote: object({ text: paragraph, attribution }).describe('Цитата'),
    reading: object({ heading, body, caption }).describe('Второй разворот'),
  }).describe('Цитата и текст'),
] as const

export const chapter = object({
  id: text('Адрес главы').regex(/^[a-z0-9-]+$/),
  order: z.int().positive().describe('Порядок в книге'),
  tab: text('Цвет закладки'),
  tabInk: text('Цвет текста закладки'),
  ...common,
  introduction: text('Вступление'),
  layout: z.array(z.discriminatedUnion('type', layouts)).length(1).describe('Макет'),
})
