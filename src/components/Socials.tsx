import { useEffect, useRef, useState } from 'react'
import { socials } from '../config/site'
import { useI18n } from '../i18n/I18nProvider'
import { Icon } from './Icon'
import './socials.css'

const NAMES = { facebook: 'Facebook', instagram: 'Instagram', email: 'Email' } as const

function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text).then(() => true, () => false)
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.top = '-1000px'
  document.body.appendChild(area)
  area.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  area.remove()
  return Promise.resolve(ok)
}

/**
 * Social profile links from src/config/site.ts. A profile without a URL is
 * shown as a clearly disabled "coming soon" icon — never as a dead link.
 * Email is a button that copies the address instead of opening a mail app.
 */
export function Socials({ showLabels = false, className = '' }: { showLabels?: boolean; className?: string }) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  return (
    <ul className={`socials${showLabels ? ' socials--labels' : ''} ${className}`}>
      {socials.map((s) => {
        const name = NAMES[s.id]
        const email = s.id === 'email' && s.url ? s.url.replace(/^mailto:/i, '') : ''
        const external = Boolean(s.url && /^https?:/i.test(s.url))
        const content = (
          <>
            <Icon name={email ? (copied ? 'check' : 'mail') : s.id === 'email' ? 'mail' : s.id} size={20} />
            {showLabels && (
              <span className="socials__text">
                <strong>{name}</strong>
                <span>{email ? (copied ? t.common.emailCopied : email) : s.url ? (s.handle ?? name) : t.contact.notSet}</span>
              </span>
            )}
          </>
        )
        return (
          <li key={s.id}>
            {email ? (
              <button
                type="button"
                className="socials__link"
                onClick={() => {
                  void copyText(email).then((ok) => {
                    if (!ok) return
                    setCopied(true)
                    window.clearTimeout(timer.current)
                    timer.current = window.setTimeout(() => setCopied(false), 2400)
                  })
                }}
                aria-label={showLabels ? undefined : `Email: ${email}${copied ? ` — ${t.common.emailCopied}` : ''}`}
                title={email}
              >
                {content}
              </button>
            ) : s.url ? (
              <a
                className="socials__link"
                href={s.url}
                target={external ? '_blank' : undefined}
                rel={external ? 'noopener noreferrer me' : undefined}
                aria-label={showLabels ? undefined : `${name}${external ? ` ${t.common.newTab}` : ''}`}
              >
                {content}
                {showLabels && external && <span className="visually-hidden">{t.common.newTab}</span>}
              </a>
            ) : (
              <span
                className="socials__link is-pending"
                aria-disabled="true"
                title={`${name} — ${t.contact.notSet}`}
                aria-label={showLabels ? undefined : `${name} — ${t.contact.notSet}`}
                role={showLabels ? undefined : 'img'}
              >
                {content}
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )
}
