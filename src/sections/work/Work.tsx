import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useI18n } from '../../i18n/I18nProvider'
import { visibleProjects, type Project, type ProjectCategory } from '../../config/projects'
import { Eyebrow } from '../../components/Eyebrow'
import { Station } from '../../components/station/Station'
import { WorksWheel, type WorksWheelHandle, type WorksWheelItem } from '../../components/ui/works-wheel'
import { ProjectPreview } from './ProjectPreview'
import { ProjectDialog } from './ProjectDialog'
import './work.css'

const CATEGORY_ORDER: ProjectCategory[] = ['web', 'mobile', 'desktop', 'other']

export function Work() {
  const { t, pick } = useI18n()
  const all = useMemo(() => visibleProjects(), [])
  const categories = CATEGORY_ORDER.filter((c) => all.some((p) => p.category === c))
  const [filter, setFilter] = useState<ProjectCategory | 'all'>('all')
  const [open, setOpen] = useState<Project | null>(null)
  const wheelRef = useRef<WorksWheelHandle>(null)
  const reelRef = useRef<HTMLDivElement>(null)
  const shown = filter === 'all' ? all : all.filter((p) => p.category === filter)

  const wheelItems: WorksWheelItem[] = shown.map((p) => {
    const title = pick(p.title)
    return {
      key: `${filter}-${p.id}`,
      title,
      preview: <ProjectPreview project={p} alt={title} />,
      meta: t.work.categories[p.category],
      badge: p.placeholder ? t.common.example : undefined,
    }
  })

  // The reel is a tall newsroom of scroll: the wheel docks under the header and
  // page position drives `turn`. At the end of the reel the page moves on.
  useEffect(() => {
    const reel = reelRef.current
    if (!reel) return
    let frame = 0

    const update = () => {
      frame = 0
      const sticky = reel.firstElementChild as HTMLElement | null
      if (!sticky) return
      const travel = Math.max(1, reel.offsetHeight - sticky.offsetHeight)
      const dockTop = window.innerHeight - sticky.offsetHeight
      const raw = (dockTop - reel.getBoundingClientRect().top) / travel
      wheelRef.current?.setProgress(Math.min(1, Math.max(0, raw)))
    }

    const request = () => {
      if (frame) return
      frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', request)
    return () => {
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', request)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [shown.length, filter])

  // The index jumps the page to the matching notch, so the wheel stays in sync
  // with where the site actually is.
  const goToIndex = (index: number) => {
    const reel = reelRef.current
    const sticky = reel?.firstElementChild as HTMLElement | null
    if (!reel || !sticky || !shown.length) return
    const travel = reel.offsetHeight - sticky.offsetHeight
    const dockTop = window.innerHeight - sticky.offsetHeight
    const start = window.scrollY + reel.getBoundingClientRect().top - dockTop
    const progress = (index + 1) / shown.length
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({
      top: start + progress * travel,
      behavior: reduced ? 'auto' : 'smooth',
    })
  }

  return (
    <section id="work" className="section work work--wheel" aria-labelledby="work-title">
      <Station sequence="devices" word={t.work.eyebrow}>
        <div className="work__head">
          <header className="section-head" data-reveal>
            <Eyebrow text={t.work.eyebrow} />
            <h2 id="work-title">{t.work.title}</h2>
            <p className="lead">{t.work.lead}</p>
          </header>

          {categories.length > 1 && (
            <div className="work__filters" role="group" aria-label={t.work.filterLabel} data-reveal>
              {(['all', ...categories] as const).map((c) => (
                <button key={c} type="button" className="filter-chip" aria-pressed={filter === c} onClick={() => setFilter(c)}>
                  {c === 'all' ? t.work.all : t.work.categories[c]}
                  <span className="filter-chip__count mono">{c === 'all' ? all.length : all.filter((p) => p.category === c).length}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </Station>

      {shown.length === 0 ? (
        <p className="container work__empty">{t.work.empty}</p>
      ) : (
        <div ref={reelRef} className="work__reel" style={{ '--turns': shown.length } as CSSProperties}>
          <div className="work__sticky">
            <WorksWheel
              ref={wheelRef}
              scrollDriven
              items={wheelItems}
              label={t.work.wheelLabel}
              action={t.work.open}
              hint={t.work.wheelHint}
              onIndexSelect={goToIndex}
              onSelect={(i) => {
                const project = shown[i]
                if (project) setOpen(project)
              }}
            />
          </div>
        </div>
      )}

      <ProjectDialog project={open} onClose={() => setOpen(null)} />
    </section>
  )
}
