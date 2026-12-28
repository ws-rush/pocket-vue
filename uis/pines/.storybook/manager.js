import { addons } from 'storybook/manager-api'
import { create } from 'storybook/theming'
import { GLOBALS_UPDATED, SET_GLOBALS } from 'storybook/internal/core-events'

const theme = base => create({ base, brandTitle: 'Pines', brandUrl: './' })

addons.setConfig({
  theme: theme('light'),
  selectedPanel: 'storybook/docs/panel'
})

addons.register('pines/theme', api => {
  const update = ({ globals }) => api.setOptions({ theme: theme(globals.theme === 'dark' ? 'dark' : 'light') })
  api.on(SET_GLOBALS, update)
  api.on(GLOBALS_UPDATED, update)
})
