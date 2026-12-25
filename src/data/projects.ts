import type { L } from '../i18n/strings'

export interface Project {
  title: string
  meta: L
  tags: string[]
  description: L
  link?: { label: string; href: string }
  note?: L
}

export const projects: Project[] = [
  {
    title: 'SOC Copilot',
    meta: { pt: 'Pessoal — IA + segurança', en: 'Personal — AI + security' },
    tags: ['Python', 'FastAPI', 'PostgreSQL', 'pgvector', 'RAG', 'Ollama', 'Claude', 'React', 'Docker'],
    description: {
      pt: 'Agente de LLM que transforma logs de segurança em incidentes explicados, com severidade, técnica do MITRE ATT&CK e próximos passos. Usa RAG sobre o ATT&CK e roda com modelo local, Claude ou OpenAI. Na avaliação com 67 casos rotulados, detectou 98% dos ataques, contra 56% das regras fixas no estilo Sigma, sem nenhum falso positivo.',
      en: 'LLM agent that turns security logs into explained incidents, with severity, MITRE ATT&CK technique and next steps. It uses RAG over ATT&CK and runs on a local model, Claude or OpenAI. In an evaluation with 67 labelled cases, it detected 98% of the attacks, against 56% for fixed Sigma-style rules, with no false positives.',
    },
    link: { label: 'Source', href: 'https://github.com/FernandoJohansen/soc-copilot' },
  },
  {
    title: 'Packet Scope',
    meta: { pt: 'Pessoal — segurança, redes', en: 'Personal — security, networking' },
    tags: ['C17', 'libpcap', 'libFuzzer', 'AddressSanitizer', 'GitHub Actions'],
    description: {
      pt: 'Analisador de pacotes de rede para linha de comando, em C17. Decodifica tráfego ao vivo ou de arquivos de captura, acompanha conexões, lê DNS e alerta sobre varredura de portas. Trata cada byte da rede como hostil: o decodificador e o leitor de DNS passaram por 67 milhões de entradas de fuzzing sem nenhuma falha.',
      en: 'Command-line network packet analyzer written in C17. It decodes live traffic or capture files, tracks connections, reads DNS and flags port scans. It treats every byte from the network as hostile: the decoder and DNS parser went through 67 million fuzzing inputs without a crash.',
    },
    link: { label: 'Source', href: 'https://github.com/FernandoJohansen/Packet-Scope' },
  },
  {
    title: 'NEXUS',
    meta: { pt: 'Pessoal — IA + full stack', en: 'Personal — AI + full stack' },
    tags: ['FastAPI', 'PostgreSQL', 'Redis', 'Celery', 'Claude', 'OpenAI', 'Gemini', 'React', 'Docker'],
    description: {
      pt: 'Plataforma de automação para YouTube, da descoberta de tendências ao roteiro e à narração. Backend FastAPI assíncrono com PostgreSQL e filas em Redis + Celery, adaptadores para Claude, OpenAI e Gemini, síntese de voz com vários provedores e frontend React + TypeScript com shadcn/ui, tudo orquestrado com Docker Compose e Nginx.',
      en: 'YouTube automation platform that goes from trend discovery to script and voiceover. Async FastAPI backend with PostgreSQL and Redis + Celery job queues, adapters for Claude, OpenAI and Gemini, multi-provider text-to-speech, and a React + TypeScript frontend with shadcn/ui, all orchestrated with Docker Compose and Nginx.',
    },
    link: { label: 'Source', href: 'https://github.com/FernandoJohansen/nexus' },
  },
  {
    title: 'Carolina Viapiana - Loja Virtual',
    meta: {
      pt: 'Projeto para cliente — e-commerce em produção, 2026',
      en: 'Client project — e-commerce in production, 2026',
    },
    tags: ['FastAPI', 'React 19', 'TypeScript', 'Supabase', 'Docker', 'GitHub Actions'],
    description: {
      pt: 'E-commerce full stack para uma marca artesanal de aromas: API em camadas sobre Supabase/PostgreSQL com JWT, frontend React 19 + TypeScript com SSR (TanStack Start/Router/Query, Tailwind) publicado na Cloudflare Workers, CI/CD com GitHub Actions e revisão de segurança documentada.',
      en: 'Full-stack e-commerce for an artisanal fragrance brand: layered API on Supabase/PostgreSQL with JWT, React 19 + TypeScript SSR frontend (TanStack Start/Router/Query, Tailwind) deployed to Cloudflare Workers, CI/CD with GitHub Actions and a documented security review.',
    },
    note: { pt: 'Projeto de cliente — sem link público', en: 'Client project — no public link' },
  },
  {
    title: 'Meeting Copilot',
    meta: { pt: 'Pessoal — IA, desktop', en: 'Personal — AI, desktop' },
    tags: ['Python', 'PySide6', 'faster-whisper', 'OpenAI', 'Ollama'],
    description: {
      pt: 'Assistente de reuniões que transcreve microfone e áudio do sistema 100% local com faster-whisper e sugere pontos de fala com um LLM, na nuvem (OpenAI) ou totalmente local (Ollama). Mostra um aviso visível de que há uma IA assistindo a reunião e troca a interface entre português e inglês em tempo real.',
      en: 'Meeting assistant that transcribes microphone and system audio fully locally with faster-whisper and suggests talking points with an LLM, in the cloud (OpenAI) or fully local (Ollama). It shows a visible notice that an AI is assisting the meeting and switches its interface between Portuguese and English on the fly.',
    },
    link: { label: 'Source', href: 'https://github.com/FernandoJohansen/Meeting_Copilot' },
  },
  {
    title: 'kof-auth-api',
    meta: { pt: 'Pessoal — segurança', en: 'Personal — security' },
    tags: ['Kof', 'JVM', 'JWT', 'SQLite', 'Bash'],
    description: {
      pt: 'API de autenticação em Kof, linguagem brasileira que compila para JVM, com tokens JWT, rate limit por IP e rotas restritas a admin. Vem com um script que ataca a própria API: na última execução, os 37 ataques foram bloqueados. No caminho, encontrei e documentei bugs na própria linguagem.',
      en: 'Authentication API written in Kof, a Brazilian language that compiles to the JVM, with JWT tokens, per-IP rate limiting and admin-only routes. It ships with a script that attacks the API itself: on the last run, all 37 attacks were blocked. Along the way, I found and documented bugs in the language itself.',
    },
    link: { label: 'Source', href: 'https://github.com/FernandoJohansen/kof-auth-api' },
  },
]
