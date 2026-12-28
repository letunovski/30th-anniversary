import { z } from 'zod'
import { chapter, cover, layouts } from './schema.ts'

function fields(schema: z.ZodObject): object[] {
  return Object.entries(schema.shape).filter(([name]) => name !== 'type').map(([name, field]) => {
    const required = !(field instanceof z.ZodOptional)
    const value = required ? field : field.unwrap()
    const base = { name, label: field.description, required }
    if (name === 'layout') {
      const types = layouts.map(layout => ({
        name: layout.shape.type.value, label: layout.description, widget: 'object', fields: fields(layout),
      }))
      return { ...base, widget: 'list', types, min: 1, max: 1 }
    }
    if (value instanceof z.ZodObject) return { ...base, widget: 'object', fields: fields(value) }
    if (value instanceof z.ZodArray) {
      const item = value.element
      const items = item instanceof z.ZodObject
        ? { fields: fields(item) }
        : { field: { name: 'paragraph', label: 'Абзац', widget: 'text' } }
      return { ...base, widget: 'list', min: 1, ...items }
    }
    if (name === 'id') return { ...base, widget: 'string', pattern: ['^[a-z0-9-]+$', 'Допустимы a–z, 0–9 и дефис'] }
    if (name === 'order') return { ...base, widget: 'number', min: 1, value_type: 'int', hint: 'Например, 25 между 20 и 30' }
    if (name === 'tab' || name === 'tabInk') return { ...base, widget: 'color', default: name === 'tab' ? '#e5cc98' : '#342d25' }
    if (name === 'image') return { ...base, widget: 'image', choose_url: false }
    const multiline = ['heading', 'text', 'introduction', 'description', 'story', 'abstract']
    return { ...base, widget: multiline.includes(name) ? 'text' : 'string' }
  })
}

export const config = {
  backend: {
    name: 'github', repo: process.env.CMS_REPO || 'letunovski/30th-anniversary', branch: 'main',
    auth_scope: 'public_repo',
  },
  locale: 'ru',
  publish_mode: 'editorial_workflow',
  media_folder: 'public/uploads',
  public_folder: '/uploads',
  collections: [
    {
      name: 'chapters', label: 'Главы', label_singular: 'Глава',
      folder: 'chapters', format: 'json', extension: 'json', create: true,
      identifier_field: 'id', summary: '{{order}} · {{label}} — {{heading}}',
      sortable_fields: [{ field: 'order', default_sort: 'asc' }, 'label'], fields: fields(chapter),
    },
    {
      name: 'book', label: 'Книга',
      files: [{ name: 'cover', label: 'Обложка', file: 'src/locales/cover.json', format: 'json', fields: fields(cover) }],
    },
  ],
}
