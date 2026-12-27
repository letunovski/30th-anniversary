export const quote = (value: unknown) => JSON.stringify(value)

export function refuse(mistakes: string[]) {
  if (mistakes.length > 0) throw new Error(`The book has mistakes:\n${mistakes.map((text) => `- ${text}`).join('\n')}`)
}
