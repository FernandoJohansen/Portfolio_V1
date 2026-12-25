# Portfolio

Meu portfólio pessoal, feito como se fosse o menu de um jogo, inspirado em Skyrim.

- **Projetos**: inventário com um emblema 3D para cada projeto
- **Habilidades**: constelações, cada estrela é uma skill
- **Formação**: diário de missões
- **Sobre e contato**

Dá para navegar com mouse, teclado (setas e Esc) ou controle. Tem versão em português e inglês.

## Stack

- React 19 + TypeScript
- Vite
- Three.js (emblemas 3D)
- WebGL2 (relevos das constelações)
- Web Audio (som ambiente e efeitos)
- Tailwind CSS v4

## Rodando

```bash
npm install
npm run dev
```

Build e lint:

```bash
npm run build
npm run lint
```

## Onde mexer

```
src/
  data/           projetos, habilidades e formação
  i18n/           textos em pt e en
  screens/        uma tela por arquivo
  components/     céu, emblemas, barras
  emblems3d.ts    modelos 3D dos projetos
  relief.ts       shader dos relevos
  sound.ts        sons
```

Projeto novo entra em `src/data/projects.ts`.

## Deploy

Todo push na `main` publica na Vercel e no GitHub Pages.

## Créditos

- A primeira versão usou como base a arquitetura do [portfolio-v2](https://github.com/LeonardoLopesHonda/portfolio-v2), do Leonardo Honda.
- A fonte é derivada da Jost, licença em `src/assets/fonts/OFL.txt`.

## Autor

Fernando Johansen - [GitHub](https://github.com/FernandoJohansen) · [LinkedIn](https://www.linkedin.com/in/fernando-johansen-3721a7370/)
