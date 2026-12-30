import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useI18n } from '../../i18n/I18nProvider'
import { contact } from '../../config/site'
import { servicesOf } from '../../config/services'
import { Eyebrow } from '../../components/Eyebrow'
import { Icon, type IconName } from '../../components/Icon'
import { Socials } from '../../components/Socials'
import { onServiceRequested } from '../../lib/serviceRequest'
import { Station } from '../../components/station/Station'
import './contact.css'

const OTHER = '__other'

/** Clipboard fallback for non-secure contexts (old mobile browsers / plain http). */
function copyFallback(text: string): boolean {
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
  return ok
}

function InfoRow({ icon, label, children }: { icon: IconName; label: string; children: ReactNode }) {
  return (
    <li className="info-row">
      <span className="info-row__icon">
        <Icon name={icon} size={18} />
      </span>
      <div className="info-row__text">
        <span className="info-row__label">{label}</span>
        <span className="info-row__value">{children}</span>
      </div>
    </li>
  )
}

export function Contact() {
  const { t, pick } = useI18n()
  const digital = servicesOf('digital')
  const [service, setService] = useState('')
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState<{ service?: string; message?: string }>({})
  const [flash, setFlash] = useState(false)
  const [copied, setCopied] = useState(false)
  const selectRef = useRef<HTMLSelectElement>(null)
  const messageRef = useRef<HTMLTextAreaElement>(null)
  const copyTimer = useRef<number | undefined>(undefined)
  const id = useId()

  const canWhatsapp = Boolean(contact.whatsapp)
  const hasDetails = Boolean(contact.phone || contact.whatsapp || contact.address || contact.hours?.length)

  // "Ask about a service" buttons elsewhere pre-select the service here
  useEffect(
    () =>
      onServiceRequested((sid) => {
        setService(sid)
        setErrors((e) => ({ ...e, service: undefined }))
        setFlash(true)
        window.setTimeout(() => setFlash(false), 1200)
        window.setTimeout(() => selectRef.current?.focus({ preventScroll: true }), 450)
      }),
    [],
  )

  const serviceTitle = () => {
    if (service === OTHER) return t.contact.otherService
    const s = digital.find((x) => x.id === service)
    return s ? pick(s.title) : ''
  }

  const compose = () =>
    [t.contact.greeting, '', `${t.contact.service}: ${serviceTitle()}`, message.trim(), name.trim() ? `\n— ${name.trim()}` : '']
      .filter((l, i) => l !== '' || i === 1)
      .join('\n')

  const validate = () => {
    const next: typeof errors = {}
    if (!service) next.service = t.contact.errorService
    if (message.trim().length < 10) next.message = t.contact.errorMessage
    setErrors(next)
    if (next.service) selectRef.current?.focus()
    else if (next.message) messageRef.current?.focus()
    return !next.service && !next.message
  }

  const sendWhatsapp = () => {
    if (!validate() || !contact.whatsapp) return
    const url = `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(compose())}`
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  // When no channel is configured yet, the request can still leave the page:
  // validate, compose, copy. Works on http via the execCommand fallback.
  const copyRequest = async () => {
    if (!validate()) return
    const text = compose()
    let ok = false
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
        ok = true
      }
    } catch {
      ok = false
    }
    if (!ok) ok = copyFallback(text)
    if (!ok) return
    setCopied(true)
    window.clearTimeout(copyTimer.current)
    copyTimer.current = window.setTimeout(() => setCopied(false), 2400)
  }

  useEffect(() => () => window.clearTimeout(copyTimer.current), [])

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (canWhatsapp) sendWhatsapp()
    else void copyRequest()
  }

  return (
    <section id="contact" className="section contact" aria-labelledby="contact-title">
      <div className="contact__aura" aria-hidden="true" />
      <Station sequence="message" word={t.contact.eyebrow}>
        <header className="section-head contact__head" data-reveal>
          <Eyebrow text={t.contact.eyebrow} />
          <h2 id="contact-title">{t.contact.title}</h2>
          <p className="lead">{t.contact.lead}</p>
        </header>
      </Station>

      <div className="container">
        <div className="contact__grid">
          <form className="builder" noValidate onSubmit={onSubmit} data-reveal aria-labelledby={`${id}-bt`}>
            <div className="builder__head">
              <span className="builder__badge" aria-hidden="true">
                <Icon name="send" size={20} />
              </span>
              <h3 id={`${id}-bt`} className="builder__title">
                {t.contact.builderTitle}
              </h3>
              <span className="builder__step mono" aria-hidden="true">
                01<span className="pp">++</span>
              </span>
            </div>

            <div className={`field${flash ? ' is-flash' : ''}`}>
              <label htmlFor={`${id}-service`}>{t.contact.service}</label>
              <div className="select-wrap">
                <select
                  ref={selectRef}
                  id={`${id}-service`}
                  value={service}
                  onChange={(e) => {
                    setService(e.target.value)
                    if (e.target.value) setErrors((x) => ({ ...x, service: undefined }))
                  }}
                  aria-invalid={Boolean(errors.service)}
                  aria-describedby={errors.service ? `${id}-service-err` : undefined}
                  required
                >
                  <option value="" disabled>
                    {t.contact.servicePlaceholder}
                  </option>
                  <optgroup label={t.contact.groupDigital}>
                    {digital.map((s) => (
                      <option key={s.id} value={s.id}>
                        {pick(s.title)}
                      </option>
                    ))}
                  </optgroup>
                  <option value={OTHER}>{t.contact.otherService}</option>
                </select>
                <Icon name="chevron-right" size={18} className="select-wrap__chev" />
              </div>
              {errors.service && (
                <p id={`${id}-service-err`} className="field__error" role="alert">
                  {errors.service}
                </p>
              )}
            </div>

            <div className="field">
              <label htmlFor={`${id}-name`}>
                {t.contact.name} <span className="field__opt">({t.contact.optional})</span>
              </label>
              <input id={`${id}-name`} type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>

            <div className="field">
              <label htmlFor={`${id}-msg`}>{t.contact.message}</label>
              <textarea
                ref={messageRef}
                id={`${id}-msg`}
                rows={4}
                value={message}
                placeholder={t.contact.messagePlaceholder}
                onChange={(e) => {
                  const v = e.target.value
                  setMessage(v)
                  if (errors.message && v.trim().length >= 10) setErrors((x) => ({ ...x, message: undefined }))
                }}
                onBlur={() => message && message.trim().length < 10 && setErrors((x) => ({ ...x, message: t.contact.errorMessage }))}
                aria-invalid={Boolean(errors.message)}
                aria-describedby={errors.message ? `${id}-msg-err` : undefined}
                required
              />
              {errors.message && (
                <p id={`${id}-msg-err`} className="field__error" role="alert">
                  {errors.message}
                </p>
              )}
            </div>

            <div className="builder__actions">
              {canWhatsapp ? (
                <button type="submit" className="btn btn-primary">
                  <Icon name="whatsapp" size={18} />
                  {t.contact.sendWhatsapp}
                </button>
              ) : null}
              <button
                type="button"
                className={`btn ${canWhatsapp ? 'btn-ghost' : 'btn-primary'} builder__copy`}
                onClick={copyRequest}
              >
                <Icon name={copied ? 'check' : 'copy'} size={18} />
                {copied ? t.contact.copied : t.contact.copyRequest}
              </button>
            </div>

            <span className="visually-hidden" role="status">
              {copied ? t.contact.copied : ''}
            </span>
          </form>

          <div className="contact__side" data-reveal style={{ ['--d' as string]: 1 }}>
            {hasDetails && (
              <div className="info-card">
                <h3>{t.contact.infoTitle}</h3>
                <ul className="info-list">
                  {contact.phone && (
                    <InfoRow icon="phone" label={t.contact.phone}>
                      <a href={`tel:${contact.phone.replace(/\s+/g, '')}`} dir="ltr">
                        {contact.phone}
                      </a>
                    </InfoRow>
                  )}
                  {contact.whatsapp && (
                    <InfoRow icon="whatsapp" label={t.contact.whatsapp}>
                      <a href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noopener noreferrer" dir="ltr">
                        +{contact.whatsapp}
                        <span className="visually-hidden"> {t.common.newTab}</span>
                      </a>
                    </InfoRow>
                  )}
                  {contact.address && (
                    <InfoRow icon="map-pin" label={t.contact.address}>
                      {pick(contact.address)}
                      {contact.mapUrl && (
                        <a className="info-link" href={contact.mapUrl} target="_blank" rel="noopener noreferrer">
                          {t.contact.openMap}
                          <Icon name="arrow-up-right" size={14} />
                          <span className="visually-hidden">{t.common.newTab}</span>
                        </a>
                      )}
                    </InfoRow>
                  )}
                  {contact.hours?.length ? (
                    <InfoRow icon="clock" label={t.contact.hours}>
                      <span className="info-hours">
                        {contact.hours.map((h, i) => (
                          <span key={i}>{pick(h)}</span>
                        ))}
                      </span>
                    </InfoRow>
                  ) : null}
                </ul>
              </div>
            )}

            <div className="info-card info-card--social">
              <div className="info-card__head">
                <span className="info-card__icon" aria-hidden="true">
                  <Icon name="globe" size={22} />
                </span>
                <h3>{t.contact.socialTitle}</h3>
              </div>
              <p className="info-card__lead">{t.contact.socialLead}</p>
              <Socials showLabels />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
