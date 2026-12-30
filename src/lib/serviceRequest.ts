/**
 * Tiny event bridge: any "ask about this" button can pre-select a service in
 * the contact request builder and scroll to it — no global state library.
 */
const EVENT = 'cyberpp:request-service'

export function requestService(serviceId: string) {
  window.dispatchEvent(new CustomEvent<string>(EVENT, { detail: serviceId }))
  // the form, not the section: a full scene sits above it
  document.querySelector('#contact form')?.scrollIntoView({ block: 'start' })
}

export function onServiceRequested(cb: (id: string) => void): () => void {
  const handler = (e: Event) => cb((e as CustomEvent<string>).detail)
  window.addEventListener(EVENT, handler)
  return () => window.removeEventListener(EVENT, handler)
}
