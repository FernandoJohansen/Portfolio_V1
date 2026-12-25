import { strings } from '../i18n/strings'
import { useLang } from '../i18n/context'
import { toggleSound, useSound } from '../sound'

/** Sound is on by default; the choice is remembered. */
export default function SoundToggle() {
  const { t } = useLang()
  const on = useSound()
  return (
    <button type="button" className="sound-toggle" aria-pressed={on} onClick={toggleSound}>
      {t(strings.nav.sound)}
      <span className={on ? 'bars on' : 'bars'} aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </button>
  )
}
