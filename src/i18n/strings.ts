export type Lang = 'pt' | 'en'

/** A piece of text available in both languages. */
export type L = Record<Lang, string>

/** Interface copy that isn't part of the data files. */
export const strings = {
  nav: {
    menu: { pt: 'Menu', en: 'Menu' },
    sound: { pt: 'Som', en: 'Sound' },
    language: { pt: 'Idioma', en: 'Language' },
    projetos: { pt: 'Projetos', en: 'Projects' },
    skills: { pt: 'Habilidades', en: 'Skills' },
    formacao: { pt: 'Formação', en: 'Education' },
    sobre: { pt: 'Sobre e contato', en: 'About & contact' },
  },
  hud: {
    discovered: { pt: 'Descoberto', en: 'Discovered' },
    areas: { pt: 'Áreas descobertas', en: 'Areas discovered' },
    navigate: { pt: 'navegar', en: 'navigate' },
    choose: { pt: 'escolher projeto', en: 'choose project' },
    rotate: { pt: 'girar o céu', en: 'turn the sky' },
    star: { pt: 'escolher estrela', en: 'pick a star' },
    back: { pt: 'voltar ao menu', en: 'back to menu' },
  },
  skills: {
    hint: {
      pt: 'Escolha uma estrela para ver em quais projetos ela aparece.',
      en: 'Pick a star to see which projects use it.',
    },
    lit: { pt: 'Estrelas acesas', en: 'Stars lit' },
    complete: { pt: 'Constelação completa', en: 'Constellation complete' },
    usedIn: { pt: 'Usada em', en: 'Used in' },
    prev: { pt: 'Constelação anterior', en: 'Previous constellation' },
    next: { pt: 'Próxima constelação', en: 'Next constellation' },
  },
  projects: {
    source: { pt: 'Ver código no GitHub', en: 'View source on GitHub' },
  },
  education: {
    active: { pt: 'Em andamento', en: 'In progress' },
    done: { pt: 'Concluído', en: 'Completed' },
  },
  about: {
    greeting: { pt: 'Oi, eu sou o Fernando.', en: "Hi, I'm Fernando." },
    open: {
      pt: 'Aberto a oportunidades como AI Engineer e desenvolvedor full stack.',
      en: 'Open to opportunities as an AI Engineer and full-stack developer.',
    },
    cta: { pt: 'Falar comigo', en: 'Get in touch' },
  },
  meta: {
    title: {
      pt: 'Fernando Johansen — Full Stack Developer & AI Engineer',
      en: 'Fernando Johansen — Full Stack Developer & AI Engineer',
    },
  },
} satisfies Record<string, Record<string, L>>
