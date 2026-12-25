import { Fragment } from 'react'
import { strings, type L } from '../i18n/strings'
import { useLang } from '../i18n/context'
import { AREAS, type Route, type Screen } from '../router'

const { navigate, choose, rotate, star, back } = strings.hud
const hints: Record<Screen, [string, L][]> = {
  menu: [['← ↑ ↓ →', navigate]],
  projetos: [['↑ ↓', choose], ['Esc', back]],
  skills: [['← →', rotate], ['↑ ↓', star], ['Esc', back]],
  formacao: [['Esc', back]],
  sobre: [['Esc', back]],
}

/** Bottom bar: who this is, how much was explored, and the keys that work here. */
export default function Hud({ route }: { route: Route }) {
  const { t } = useLang()
  const found = route.discovered.length
  return (
    <footer className="hud">
      <span className="hud-name">Fernando Johansen</span>
      <span className="hud-areas">
        {t(strings.hud.areas)}
        <span className="gauge">
          <span style={{ transform: `scaleX(${found / AREAS.length})` }} />
        </span>
        {found}/{AREAS.length}
      </span>
      <span className="hud-keys">
        {hints[route.screen].map(([key, label]) => (
          <Fragment key={key}>
            <kbd>{key}</kbd> {t(label)}
          </Fragment>
        ))}
      </span>
    </footer>
  )
}
