import { useI18n } from '../../i18n/I18nProvider'
import { site } from '../../config/site'
import { Logo } from '../../components/Logo'
import { Icon } from '../../components/Icon'
import { Socials } from '../../components/Socials'
import { LanguageList, ThemeToggle } from '../../components/Controls'
import { NAV_ITEMS } from '../../components/nav'
import './footer.css'

const YEAR = new Date().getFullYear()

export function Footer() {
  const { t } = useI18n()
  const year = YEAR
  const from = site.foundedYear && site.foundedYear < year ? `${site.foundedYear}–${year}` : `${year}`

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__grid">
          <div className="site-footer__brand">
            <Logo width={150} />
            <p>{t.footer.description}</p>
            <p className="site-footer__tag mono">
              <span className="pp">++</span> {t.common.tagline}
            </p>
          </div>

          <nav aria-label={t.footer.navTitle}>
            <h2 className="site-footer__h">{t.footer.navTitle}</h2>
            <ul className="site-footer__links">
              {NAV_ITEMS.map((n) => (
                <li key={n.id}>
                  <a href={`#${n.id}`}>{t.nav[n.key]}</a>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="site-footer__h">{t.footer.langTitle}</h2>
            <LanguageList className="site-footer__langs" />
            <div className="site-footer__theme">
              <span>{t.controls.theme}</span>
              <ThemeToggle />
            </div>
          </div>

          <div>
            <h2 className="site-footer__h">{t.footer.followTitle}</h2>
            <Socials />
          </div>
        </div>

        <div className="site-footer__bottom">
          <p>
            © {from} <span className="brand-ltr">Cyber++</span> {t.footer.rights}
          </p>
          <a href="#top" className="site-footer__top">
            {t.footer.top}
            <Icon name="arrow-up" size={16} />
          </a>
        </div>
      </div>
    </footer>
  )
}
