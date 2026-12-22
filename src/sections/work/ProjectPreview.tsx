import type { CSSProperties } from 'react'
import type { Project } from '../../config/projects'

/**
 * Card preview: the real screenshot when `image` is set; otherwise a small
 * illustrated frame (browser / phone / window) tinted with `accent`, so empty
 * slots still look intentional — and are never mistaken for screenshots.
 */
export function ProjectPreview({ project, alt, eager = false }: { project: Project; alt: string; eager?: boolean }) {
  const style = { '--pa': project.accent ?? 'var(--orange-500)' } as CSSProperties

  if (project.image) {
    return (
      <div className={`pp-frame pp-frame--${project.category}`} style={style}>
        <img src={project.image} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" width={1600} height={1000} />
      </div>
    )
  }

  return (
    <div className={`pp-frame pp-frame--illustrated pp-frame--${project.category}`} style={style} aria-hidden="true">
      {project.category === 'mobile' ? (
        <div className="pp-phone">
          <i className="pp-phone__notch" />
          <i className="pp-line pp-line--sm" />
          <i className="pp-block pp-block--hero" />
          <i className="pp-row" />
          <i className="pp-row" />
          <i className="pp-tabbar" />
        </div>
      ) : project.category === 'desktop' ? (
        <div className="pp-window">
          <div className="pp-window__bar">
            <i />
            <i />
            <i />
            <b className="pp-title" />
          </div>
          <div className="pp-window__body">
            <div className="pp-side">
              <i className="pp-brand" />
              <i className="pp-side__item is-on" />
              <i className="pp-side__item" />
              <i className="pp-side__item" />
            </div>
            <div className="pp-window__main">
              <div className="pp-stats">
                <i />
                <i />
                <i />
              </div>
              <i className="pp-block pp-block--chart" />
            </div>
          </div>
        </div>
      ) : (
        <div className="pp-browser">
          <div className="pp-window__bar">
            <i />
            <i />
            <i />
            <b className="pp-url" />
          </div>
          <div className="pp-browser__body">
            <div className="pp-nav">
              <i className="pp-brand" />
              <i className="pp-line" />
              <i className="pp-line" />
            </div>
            <div className="pp-hero">
              <div className="pp-hero__text">
                <i className="pp-line pp-line--lg" />
                <i className="pp-line pp-line--md" />
                <i className="pp-btn" />
              </div>
              <i className="pp-block pp-hero__art" />
            </div>
            <div className="pp-cards">
              <i />
              <i />
              <i />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
