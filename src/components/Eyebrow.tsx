/** Section label in code style, e.g. "studio++" with the ++ in brand orange. */
export function Eyebrow({ text }: { text: string }) {
  const [base, ...rest] = text.split('++')
  return (
    <p className="eyebrow">
      <span dir="ltr" className="mono">
        {base}
        {rest.length > 0 && <span className="pp">++</span>}
        {rest.join('++')}
      </span>
    </p>
  )
}
