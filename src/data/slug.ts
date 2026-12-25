/** "SOC Copilot" -> "soc-copilot", used in links such as #projetos/soc-copilot. */
export function slug(title: string) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-')
}
