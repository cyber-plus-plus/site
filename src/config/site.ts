/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  SITE + CONTACT CONFIGURATION
 * ─────────────────────────────────────────────────────────────────────────────
 *  Everything here is a placeholder until you fill it in.
 *
 *  Rules:
 *   • `null` means "not provided yet". The site never shows a fake value or a
 *     broken link for a `null` field — it shows a clearly marked
 *     "coming soon" state instead.
 *   • Replace `null` with the real value and it appears everywhere it is used
 *     (contact section, footer, request builder, structured data).
 *
 *  See docs/CUSTOMIZING.md for examples.
 */
import type { LocalizedText } from '../i18n/types'

export type SocialId = 'facebook' | 'instagram' | 'email'

export interface SocialLink {
  id: SocialId
  /** Full profile URL, e.g. 'https://www.facebook.com/your.page'. `null` = not set yet. */
  url: string | null
  /** Optional @handle shown next to the icon. */
  handle?: string | null
}

export interface ContactConfig {
  /** International format, e.g. '+213 555 12 34 56'. */
  phone: string | null
  /** WhatsApp number in international format WITHOUT spaces or '+', e.g. '213555123456'. */
  whatsapp: string | null
  /** Street address in each language. */
  address: LocalizedText | null
  /** Optional Google Maps (or other) link for the address. */
  mapUrl: string | null
  /** Opening hours, one line per entry, in each language. */
  hours: LocalizedText[] | null
}

export const site = {
  name: 'Cyber++',
  /** Public URL of the deployed site (used for canonical / social previews). TODO: set when deployed. */
  url: null as string | null,
  /** Year shown in the footer copyright. */
  foundedYear: null as number | null,
}

// TODO(cyber++): replace each `null` with the real information.
export const contact: ContactConfig = {
  phone: null,
  whatsapp: null,
  address: null,
  mapUrl: null,
  hours: null,
}

/** Social links shown in the contact section and footer. Order here = order on the page. */
export const socials: SocialLink[] = [
  { id: 'facebook', url: 'https://www.facebook.com/people/Cyber-Plus-Plus/61597431355934/', handle: 'Cyber Plus Plus' },
  { id: 'instagram', url: 'https://www.instagram.com/cyber.plus.plus/', handle: '@cyber.plus.plus' },
  { id: 'email', url: 'contact.cyberplusplus@gmail.com', handle: 'contact.cyberplusplus@gmail.com' },
]

/** Lists every field that still needs real data — printed once in the dev console. */
export function missingConfig(): string[] {
  const missing: string[] = []
  if (!site.url) missing.push('site.url')
  ;(Object.keys(contact) as (keyof ContactConfig)[]).forEach((k) => {
    if (contact[k] == null) missing.push(`contact.${k}`)
  })
  socials.forEach((s) => {
    if (!s.url) missing.push(`socials.${s.id}`)
  })
  return missing
}
