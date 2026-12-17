import type { UiLanguage } from '../lang'
import { de } from './de'
import { en } from './en'
import { it } from './it'

export type Messages = typeof de
export const messages: Record<UiLanguage, Messages> = { de, en, it }

/** Show an error in the interface language: known codes are translated, server texts are already localised. */
export function errorText(t: Messages, error: unknown) {
  const message = error instanceof Error ? error.message : String(error)
  return t.errors[message as keyof Messages['errors']] ?? message
}
