import { education, type EducationEntry } from '../data/education'
import { strings, type L } from '../i18n/strings'
import { useLang } from '../i18n/context'

function Quests({ title, entries }: { title: L; entries: EducationEntry[] }) {
  const { t } = useLang()
  return (
    <section>
      <h2>{t(title)}</h2>
      <ul>
        {entries.map((entry) => (
          <li key={entry.course.pt} className={entry.done ? 'quest done' : 'quest'}>
            <h3>{t(entry.course)}</h3>
            <p>
              {entry.institution}
              {entry.period && `, ${t(entry.period)}`}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Quest journal: active first, completed below. */
export default function Education() {
  const { t } = useLang()
  return (
    <div className="journal">
      <h1 tabIndex={-1}>{t(strings.nav.formacao)}</h1>
      <Quests title={strings.education.active} entries={education.filter((e) => !e.done)} />
      <Quests title={strings.education.done} entries={education.filter((e) => e.done)} />
    </div>
  )
}
