import profile from '../assets/profile.jpg'
import { strings, type L } from '../i18n/strings'
import { useLang } from '../i18n/context'

const EMAIL = 'fernando.johansenn@gmail.com'

const stats: { k: L; v: L }[] = [
  {
    k: { pt: 'Local', en: 'Location' },
    v: { pt: 'Corumbá – MS, Brasil', en: 'Corumbá – MS, Brazil' },
  },
  {
    k: { pt: 'Idiomas', en: 'Languages' },
    v: { pt: 'Português (nativo), inglês (C2)', en: 'Portuguese (native), English (C2)' },
  },
  {
    k: { pt: 'Sistema', en: 'System' },
    v: { pt: 'Arch Linux', en: 'Arch Linux' },
  },
]

export default function About() {
  const { lang, t } = useLang()
  return (
    <div className="about">
      <div className="portrait large">
        <img src={profile} alt="Fernando Johansen" width="420" height="420" />
      </div>
      <div>
        <h1 tabIndex={-1}>{t(strings.about.greeting)}</h1>
        {lang === 'pt' ? (
          <p>
            Sou <b>Desenvolvedor Full Stack</b> e <b>AI Engineer</b>, focado em Python, FastAPI,
            React e PostgreSQL. Construo aplicações do zero ao deploy, coloco LLMs para trabalhar
            dentro delas e trato segurança como parte do projeto, não como etapa final.
          </p>
        ) : (
          <p>
            I'm a <b>Full Stack Developer</b> and <b>AI Engineer</b> focused on Python, FastAPI,
            React and PostgreSQL. I build applications from scratch to deploy, put LLMs to work
            inside them, and treat security as part of the design, not a final step.
          </p>
        )}
        <dl>
          {stats.map(({ k, v }) => (
            <div key={k.pt}>
              <dt>{t(k)}</dt>
              <dd>{t(v)}</dd>
            </div>
          ))}
        </dl>
        <p>{t(strings.about.open)}</p>
        <div className="links">
          <a className="action" href={`mailto:${EMAIL}`}>
            {t(strings.about.cta)}
          </a>
          <a href="https://github.com/FernandoJohansen" target="_blank" rel="noopener">
            GitHub
          </a>
          <a
            href="https://www.linkedin.com/in/fernando-johansen-3721a7370/"
            target="_blank"
            rel="noopener"
          >
            LinkedIn
          </a>
        </div>
      </div>
    </div>
  )
}
