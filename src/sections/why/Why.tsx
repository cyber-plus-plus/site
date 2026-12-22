import { useI18n } from '../../i18n/I18nProvider'
import { Eyebrow } from '../../components/Eyebrow'
import { Icon, type IconName } from '../../components/Icon'
import './why.css'

const ICONS: IconName[] = ['layers', 'user', 'check', 'clipboard', 'code']

export function Why() {
  const { t } = useI18n()
  return (
    <section id="why" className="section why" aria-labelledby="why-title">
      <div className="why__aura" aria-hidden="true" />
      <div className="container">
        <header className="section-head why__head" data-reveal>
          <Eyebrow text={t.why.eyebrow} />
          <h2 id="why-title">{t.why.title}</h2>
          <p className="lead">{t.why.lead}</p>
        </header>

        <ol className="why__grid">
          {t.why.items.map((item, i) => (
            <li key={item.title} className="why-card" data-reveal style={{ ['--d' as string]: i, ['--i' as string]: i }}>
              <div className="why-card__top">
                <span className="why-card__icon" aria-hidden="true">
                  <Icon name={ICONS[i % ICONS.length]} size={21} />
                </span>
                <span className="why-card__idx mono" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                  <span className="pp">++</span>
                </span>
              </div>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
              <span className="why-card__rule" aria-hidden="true" />
            </li>
          ))}
        </ol>

        <div className="process" data-reveal>
          <div className="process__head">
            <h3 className="process__title">{t.why.processTitle}</h3>
            <span className="process__trace" aria-hidden="true" />
          </div>
          <ol className="process__steps">
            {t.why.steps.map((s, i) => (
              <li key={s.title} className="process-step" style={{ ['--i' as string]: i }}>
                <span className="process-step__node mono" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h4>{s.title}</h4>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
