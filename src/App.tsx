import { useEffect, useRef } from 'react'
import Hud from './components/Hud'
import LangToggle from './components/LangToggle'
import SoundToggle from './components/SoundToggle'
import Sky from './components/Sky'
import { constellations } from './data/constellations'
import { strings } from './i18n/strings'
import { useLang } from './i18n/context'
import { go, PLACE, useRoute } from './router'
import About from './screens/About'
import Education from './screens/Education'
import Menu from './screens/Menu'
import Projects from './screens/Projects'
import Skills from './screens/Skills'
import { useGamepad } from './useGamepad'
import { useKeys } from './useKeys'

const DUSK = '74 90 104'
const keys = { Escape: () => go('') }

export default function App() {
  const { t } = useLang()
  const route = useRoute()
  const { screen, sub, fresh } = route
  const main = useRef<HTMLElement>(null)
  const shown = useRef(screen)
  useKeys(keys)
  useGamepad()

  // Move focus to the new screen's title, but never on the first load.
  useEffect(() => {
    if (shown.current === screen) return
    shown.current = screen
    window.scrollTo(0, 0)
    main.current?.querySelector('h1')?.focus({ preventScroll: true })
  }, [screen])

  const sky = constellations.find((c) => c.id === sub) ?? constellations[0]
  return (
    <div className="game">
      <Sky place={PLACE[screen]} glow={screen === 'skills' ? sky.glow : DUSK} />
      <header>
        {screen !== 'menu' && (
          <a className="back" href="#">
            ‹ {t(strings.nav.menu)}
          </a>
        )}
        <SoundToggle />
        <LangToggle />
      </header>
      <main ref={main} key={screen}>
        {screen === 'menu' && <Menu />}
        {screen === 'projetos' && <Projects sub={sub} />}
        {screen === 'skills' && <Skills sub={sub} />}
        {screen === 'formacao' && <Education />}
        {screen === 'sobre' && <About />}
      </main>
      {screen !== 'menu' && fresh && (
        <div className="toast" key={`toast-${screen}`} aria-hidden="true">
          <small>{t(strings.hud.discovered)}</small>
          {t(strings.nav[screen])}
        </div>
      )}
      <Hud route={route} />
    </div>
  )
}
