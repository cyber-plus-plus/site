/** Join class names, ignoring empty values. Same call shape as shadcn's `cn`. */
export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}
