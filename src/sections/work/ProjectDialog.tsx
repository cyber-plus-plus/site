import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider'
import type { Project } from '../../config/projects'
import { Icon } from '../../components/Icon'
import { ProjectPreview } from './ProjectPreview'

/** Project details in a native <dialog> (focus trap, Esc and inert page for free). */
export function ProjectDialog({ project, onClose }: { project: Project | null; onClose: () => void }) {
  const { t, pick } = useI18n()
  const ref = useRef<HTMLDialogElement>(null)
  const [shot, setShot] = useState(0)
  const downOnBackdrop = useRef(false)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (project && !d.open) {
      setShot(0)
      d.showModal()
    } else if (!project && d.open) {
      d.close()
    }
  }, [project])

  const images = project ? [project.image, ...(project.gallery ?? [])].filter(Boolean) as string[] : []
  const title = project ? pick(project.title) : ''

  return (
    <dialog
      ref={ref}
      className="project-dialog"
      aria-labelledby="project-dialog-title"
      onClose={onClose}
      onPointerDown={(e) => {
        downOnBackdrop.current = e.target === e.currentTarget
      }}
      onClick={(e) => {
        // close only on a real backdrop click, not a text-selection drag ending there
        if (downOnBackdrop.current && e.target === e.currentTarget) e.currentTarget.close()
        downOnBackdrop.current = false
      }}
    >
      {project && (
        <div className="project-dialog__inner">
          <button type="button" className="icon-btn project-dialog__close" aria-label={t.work.close} onClick={() => ref.current?.close()}>
            <Icon name="x" size={20} />
          </button>

          <div className="project-dialog__media">
            {images.length > 0 ? (
              <>
                <div className={`pp-frame pp-frame--${project.category}`}>
                  <img src={images[shot]} alt={`${title} — ${shot + 1}/${images.length}`} decoding="async" />
                </div>
                {images.length > 1 && (
                  <div className="project-dialog__thumbs" role="group" aria-label={t.work.gallery}>
                    {images.map((src, i) => (
                      <button
                        key={src}
                        type="button"
                        aria-pressed={i === shot}
                        aria-label={`${t.work.gallery} ${i + 1}`}
                        onClick={() => setShot(i)}
                      >
                        <img src={src} alt="" loading="lazy" decoding="async" />
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <ProjectPreview project={project} alt="" />
            )}
          </div>

          <div className="project-dialog__body">
            <p className="project-card__meta">
              <span>{t.work.categories[project.category]}</span>
              {project.year && <span className="mono">{project.year}</span>}
              {project.placeholder && <span className="badge-example">{t.common.example}</span>}
            </p>
            <h3 id="project-dialog-title">{title}</h3>
            <p className="project-dialog__desc">{pick(project.description)}</p>

            {project.placeholder && <p className="project-dialog__note">{t.work.exampleNote}</p>}

            {Boolean(project.platforms?.length || project.tech?.length) && (
              <dl className="project-dialog__facts">
                {project.platforms?.length ? (
                  <div>
                    <dt>{t.work.platforms}</dt>
                    <dd>
                      {project.platforms.map((p) => (
                        <span key={p} className="chip">
                          {p}
                        </span>
                      ))}
                    </dd>
                  </div>
                ) : null}
                {project.tech?.length ? (
                  <div>
                    <dt>{t.work.tech}</dt>
                    <dd>
                      {project.tech.map((p) => (
                        <span key={p} className="chip">
                          {p}
                        </span>
                      ))}
                    </dd>
                  </div>
                ) : null}
              </dl>
            )}

            <div className="project-dialog__links">
              {project.url ? (
                <a className="btn btn-primary" href={project.url} target="_blank" rel="noopener noreferrer">
                  {t.work.visit}
                  <Icon name="arrow-up-right" size={18} />
                  <span className="visually-hidden">{t.common.newTab}</span>
                </a>
              ) : (
                <span className="chip">{t.work.noLink}</span>
              )}
              {project.demoUrl && (
                <a className="btn btn-ghost" href={project.demoUrl} target="_blank" rel="noopener noreferrer">
                  <Icon name="play" size={16} />
                  {t.work.demo}
                  <span className="visually-hidden">{t.common.newTab}</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </dialog>
  )
}
