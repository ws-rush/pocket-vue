export let inOnce = false
export let inFor = false
// the $refs object of the scope that owns the active v-for template;
// Vue 3 collects all refs inside v-for into arrays on the owning template's
// $refs rather than each item's scoped $refs
export let forRefs: Record<string, any> | null = null

export const setInOnce = (value: boolean) => {
  inOnce = value
}

export const setInFor = (value: boolean) => {
  inFor = value
}

export const setForRefs = (value: Record<string, any> | null) => {
  forRefs = value
}
