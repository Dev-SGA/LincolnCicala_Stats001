# Lincoln Cicala — Stats de Jogo

App Next.js (Vercel) para exibir estatísticas individuais de **Lincoln Cicala** (FC Cincinnati) durante um jogo.

A visão **Season** soma todas as partidas. A chave **Total / Per game** troca os números absolutos entre os totais e a média por jogo (as porcentagens não mudam); o PDF segue o modo escolhido.

A aba **Fest** soma os jogos marcados com `"event": "Fest"` (CF Montréal, Seattle Sounders, Orlando City e FC Dallas, nessa ordem), com a chave **Total / Per game / Per 90'**. Os jogos do Fest têm 60 minutos (FC Dallas: 45 jogados); o campo `minutes` liga a chave **60' / 90'** no jogo, que abre nos minutos jogados (60'). No Progress, os jogos do Fest ficam numa faixa azul-clara e os jogos com menos de 90' levam um asterisco.

Estrutura alinhada ao repositório do Hudson Cicala, com visual SGA (tema escuro, tipografia Source Sans 3 + Good Times).

## Desenvolvimento

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

## Dados

Edite `data/gameStats.json` para atualizar números, logo do clube (`player.clubLogo`) e links de vídeo (`videos`).

## Deploy

Conecte o repositório na Vercel; o `vercel.json` já define o framework Next.js.
