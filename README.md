# Pedro Piveta Barrotti — Portfólio

Portfólio pessoal de Pedro Piveta Barrotti, com foco em pesquisa em visão computacional, mestrado em Computação e desenvolvimento de software.

O site usa HTML semântico, CSS responsivo, JavaScript, Vite e Three.js. A página é independente do canvas: a visualização 3D é carregada separadamente e dispõe de uma ilustração estática alternativa caso WebGL não esteja disponível.

## Desenvolvimento

```sh
npm ci
npm run dev
```

## Build de produção

```sh
npm run build
npm run preview
```

O build gera a pasta `dist/`, compatível com a hospedagem estática e com a configuração Vite da Vercel.

## Estrutura

- `index.html` — conteúdo, metadados e estrutura semântica;
- `style.css` — identidade visual, layouts e responsividade;
- `main.js` — navegação, carregamento da cena e integrações existentes da Vercel;
- `scene.js` — visualização Three.js e controles de interação;
- `public/Pedro/` — imagem de perfil e favicon.

## Visualização

A cena 3D exibe um veículo genérico modelado proceduralmente em nuvem de pontos. Não é uma captura LiDAR nem um resultado de pesquisa. É possível girá-la com o mouse, toque ou botões; também é possível pausar a rotação. A animação respeita a preferência por movimento reduzido e é suspensa quando a cena fica fora da tela ou a aba está oculta.
