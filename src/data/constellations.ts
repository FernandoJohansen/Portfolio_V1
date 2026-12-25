import type { L } from '../i18n/strings'

export interface Star {
  /** Position inside the constellation, in percent. */
  x: number
  y: number
  /** Stars without a name only complete the drawing. */
  name?: string
  /** Project tags that count as using this skill. */
  tags?: string[]
  /** Titles of projects that use it without listing it as a tag. */
  projects?: string[]
}

export interface Constellation {
  id: string
  name: L
  /** Nebula colour behind the constellation, as "r g b". */
  glow: string
  stars: Star[]
  lines: [number, number][]
}

export const constellations: Constellation[] = [
  {
    id: 'ia',
    name: { pt: 'Inteligência Artificial', en: 'Artificial Intelligence' },
    glow: '96 92 168',
    stars: [
      { x: 50, y: 50, name: 'LLM APIs', tags: ['Claude', 'OpenAI', 'Gemini'] },
      { x: 12, y: 50, name: 'Ollama', tags: ['Ollama'] },
      { x: 88, y: 50, name: 'Whisper', tags: ['faster-whisper'] },
      { x: 31, y: 30.5 },
      { x: 50, y: 24 },
      { x: 69, y: 30.5 },
      { x: 31, y: 69.5 },
      { x: 50, y: 76 },
      { x: 69, y: 69.5 },
    ],
    lines: [[1, 3], [3, 4], [4, 5], [5, 2], [2, 8], [8, 7], [7, 6], [6, 1], [4, 0], [0, 7]],
  },
  {
    id: 'backend',
    name: { pt: 'Backend e Linguagens', en: 'Backend & Languages' },
    glow: '48 104 160',
    stars: [
      { x: 50, y: 80, name: 'Python', tags: ['Python'], projects: ['NEXUS', 'Carolina Viapiana - Loja Virtual'] },
      { x: 17, y: 64, name: 'Django' },
      { x: 41, y: 57, name: 'FastAPI', tags: ['FastAPI'] },
      { x: 83, y: 64, name: 'SQLAlchemy', projects: ['SOC Copilot', 'NEXUS'] },
      { x: 75, y: 44, name: 'SQL', projects: ['SOC Copilot', 'NEXUS', 'Carolina Viapiana - Loja Virtual', 'kof-auth-api'] },
      { x: 88, y: 27, name: 'PostgreSQL', tags: ['PostgreSQL'], projects: ['Carolina Viapiana - Loja Virtual'] },
      { x: 57, y: 27, name: 'SQLite', tags: ['SQLite'] },
      { x: 68, y: 9, name: 'Supabase', tags: ['Supabase'] },
      { x: 24, y: 43, name: 'Redis / Celery', tags: ['Redis', 'Celery'] },
      { x: 31, y: 20, name: 'Hono' },
      { x: 7, y: 47, name: 'Kof', tags: ['Kof'] },
      { x: 12, y: 25, name: 'Bash', tags: ['Bash'] },
      { x: 63, y: 61, name: 'C', tags: ['C17'] },
      { x: 57, y: 44, name: 'C++' },
      { x: 46, y: 8, name: 'GDScript' },
    ],
    lines: [[0, 1], [0, 2], [0, 3], [3, 4], [4, 5], [6, 13], [5, 7], [2, 8], [8, 9], [1, 10], [10, 11], [0, 12], [12, 13], [9, 14]],
  },
  {
    id: 'frontend',
    name: { pt: 'Frontend', en: 'Frontend' },
    glow: '44 128 118',
    stars: [
      { x: 50, y: 88, name: 'HTML5', projects: ['SOC Copilot', 'NEXUS', 'Carolina Viapiana - Loja Virtual'] },
      { x: 20, y: 88, name: 'JavaScript' },
      { x: 80, y: 88, name: 'CSS3', projects: ['SOC Copilot', 'NEXUS', 'Carolina Viapiana - Loja Virtual'] },
      { x: 20, y: 48, name: 'TypeScript', projects: ['SOC Copilot', 'NEXUS', 'Carolina Viapiana - Loja Virtual'] },
      { x: 50, y: 31, name: 'React', projects: ['SOC Copilot', 'NEXUS', 'Carolina Viapiana - Loja Virtual'] },
      { x: 80, y: 48, name: 'Tailwind', projects: ['SOC Copilot', 'NEXUS', 'Carolina Viapiana - Loja Virtual'] },
      { x: 74, y: 25, name: 'shadcn/ui', projects: ['NEXUS', 'Carolina Viapiana - Loja Virtual'] },
      { x: 26, y: 25, name: 'Vite', projects: ['SOC Copilot', 'NEXUS', 'Carolina Viapiana - Loja Virtual'] },
      { x: 30, y: 66, name: 'TanStack', projects: ['SOC Copilot', 'NEXUS', 'Carolina Viapiana - Loja Virtual'] },
      { x: 50, y: 5, name: 'Zustand', projects: ['NEXUS'] },
      { x: 70, y: 66, name: 'Svelte' },
    ],
    lines: [[9, 7], [7, 3], [3, 1], [1, 0], [0, 2], [2, 5], [5, 6], [6, 9], [9, 4], [4, 8], [4, 10]],
  },
  {
    id: 'seguranca',
    name: { pt: 'Segurança e Sistemas', en: 'Security & Systems' },
    glow: '150 66 58',
    stars: [
      { x: 50, y: 88, name: 'Linux / WSL' },
      { x: 33, y: 74, name: 'C', tags: ['C17'] },
      { x: 81, y: 45, name: 'Docker', tags: ['Docker'] },
      { x: 82, y: 15, name: 'Git / GitHub', tags: ['GitHub Actions'] },
      { x: 18, y: 15, name: 'Nmap / NSE' },
      { x: 50, y: 8, name: 'JWT / AuthN', tags: ['JWT'] },
      { x: 19, y: 45, name: 'C++' },
      { x: 67, y: 74 },
    ],
    lines: [[0, 1], [1, 6], [6, 4], [4, 5], [5, 3], [3, 2], [2, 7], [7, 0]],
  },
]
