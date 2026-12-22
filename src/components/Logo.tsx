/**
 * The official Cyber++ logo (assets/logo.png), trimmed of transparent margin
 * and served as responsive WebP. Never recoloured or re-drawn.
 * Intrinsic ratio 1744 × 891.
 */
interface LogoProps {
  /** Rendered CSS width in px (height follows the original ratio). */
  width: number
  className?: string
  /** Pass '' when the logo sits next to visible "Cyber++" text. */
  alt?: string
  priority?: boolean
}

export function Logo({ width, className, alt = 'Cyber++', priority = false }: LogoProps) {
  const height = Math.round((width * 891) / 1744)
  return (
    <img
      className={className}
      src="/brand/logo-480.webp"
      srcSet="/brand/logo-240.webp 240w, /brand/logo-480.webp 480w, /brand/logo-960.webp 960w"
      sizes={`${width}px`}
      width={width}
      height={height}
      alt={alt}
      decoding="async"
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      draggable={false}
    />
  )
}
