import { useMemo, type CSSProperties } from 'react'
import Emblem from '../components/Emblem'
import { projects, type Project } from '../data/projects'
import { slug } from '../data/slug'
import { strings } from '../i18n/strings'
import { useLang } from '../i18n/context'
import { select } from '../router'
import { play } from '../sound'
import { useKeys } from '../useKeys'

function Detail({ project }: { project: Project }) {
  const { t } = useLang()
  return (
    <>
      <Emblem id={slug(project.title)} />
      <h2>{project.title}</h2>
      <p className="meta">{t(project.meta)}</p>
      <p className="desc">{t(project.description)}</p>
      <ul className="tags">
        {project.tags.map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
      {project.link && (
        <a className="action" href={project.link.href} target="_blank" rel="noopener">
          {t(strings.projects.source)}
        </a>
      )}
      {project.note && <p className="meta">{t(project.note)}</p>}
    </>
  )
}

/** Inventory: list on the left, inspected item on the right. */
export default function Projects({ sub }: { sub: string }) {
  const { t } = useLang()
  const found = projects.findIndex((p) => slug(p.title) === sub)
  const current = found === -1 ? 0 : found
  const keys = useMemo(() => {
    const move = (step: number) => () => {
      const to = current + step
      if (!projects[to]) {
        play('stop')
        return
      }
      select(`projetos/${slug(projects[to].title)}`)
    }
    return { ArrowDown: move(1), ArrowUp: move(-1) }
  }, [current])
  useKeys(keys)

  return (
    <div className="inventory">
      <div className="inventory-list">
        <h1 tabIndex={-1}>{t(strings.nav.projetos)}</h1>
        <ul style={{ '--i': current } as CSSProperties}>
          <li className="glide" aria-hidden="true" />
          {projects.map((project, i) => (
            <li key={project.title}>
              <button
                type="button"
                aria-expanded={i === current}
                onClick={() => select(`projetos/${slug(project.title)}`)}
              >
                {project.title}
              </button>
              {/* phones: the item opens in place, under its name */}
              {i === current && (
                <div className="item inline">
                  <Detail project={project} />
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
      <article className="item pane" key={current}>
        <Detail project={projects[current]} />
      </article>
    </div>
  )
}
