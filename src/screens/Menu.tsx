import profile from '../assets/profile.jpg'
import { strings } from '../i18n/strings'
import { useLang } from '../i18n/context'
import { AREAS, go } from '../router'
import { useKeys } from '../useKeys'

const keys = {
  ArrowUp: () => go('skills'),
  ArrowRight: () => go('projetos'),
  ArrowDown: () => go('formacao'),
  ArrowLeft: () => go('sobre'),
}

export default function Menu() {
  const { t } = useLang()
  useKeys(keys)
  return (
    <div className="cross">
      <div className="cross-center">
        <div className="portrait">
          <img src={profile} alt="" width="420" height="420" />
        </div>
        <h1 tabIndex={-1}>Fernando Johansen</h1>
        <p>Full Stack Developer &amp; AI Engineer</p>
      </div>
      <nav>
        {AREAS.map((area) => (
          <a key={area} href={`#${area}`} className={`way way-${area}`}>
            <span>{t(strings.nav[area])}</span>
          </a>
        ))}
      </nav>
    </div>
  )
}
