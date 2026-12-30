import { useI18n } from '../../i18n/I18nProvider'
import { Eyebrow } from '../../components/Eyebrow'
import { Station } from '../../components/station/Station'
import './why.css'

/** Small Blender renders in /public/visuals/objects, one per card / step. */
const CARD_OBJECTS = ['layers', 'talk', 'press', 'board', 'measure']
const STEP_OBJECTS = ['tell', 'build', 'done']
const OBJECTS = `${import.meta.env.BASE_URL}visuals/objects/`

export function Why() {
  const { t } = useI18n()
  return (
    <section id="why" className="section why" aria-labelledby="why-title">
      <div className="why__aura" aria-hidden="true" />
      <Station sequence="pad" word={t.why.eyebrow}>
        <header className="section-head why__head" data-reveal>
          <Eyebrow text={t.why.eyebrow} />
          <h2 id="why-title">{t.why.title}</h2>
          <p className="lead">{t.why.lead}</p>
        </header>
      </Station>

      <div className="container">
        <ol className="why__grid">
          {t.why.items.map((item, i) => (
            <li key={item.title} className="why-card" data-reveal style={{ ['--d' as string]: i, ['--i' as string]: i }}>
              <div className="why-card__top">
                <span className="why-card__icon" aria-hidden="true">
                  <img src={`${OBJECTS}${CARD_OBJECTS[i % CARD_OBJECTS.length]}.webp`} width={360} height={360} alt="" loading="lazy" decoding="async" />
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
                <img className="process-step__object" src={`${OBJECTS}${STEP_OBJECTS[i % STEP_OBJECTS.length]}.webp`} width={360} height={360} alt="" loading="lazy" decoding="async" />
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
