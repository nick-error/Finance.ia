# Configurar o "Lançar por texto" (IA)

Custo zero: Gemini no nível gratuito + Cloudflare Workers no plano gratuito. Nenhum dos dois pede cartão.

```
App ──(ID token do Firebase)──▶ Worker na Cloudflare ──(chave secreta)──▶ Gemini
```

A chave do Gemini fica **só no Worker**. Ela nunca vai para dentro do app.

## 1. Pegar a chave do Gemini
1. Acesse https://aistudio.google.com e entre com sua conta Google.
2. **Get API key → Create API key**.
3. **Não** vincule uma conta de faturamento, para continuar no nível gratuito.

> No nível gratuito, o Google pode usar o que é enviado para melhorar os produtos dele. Por isso o app manda só a frase digitada e o nome/tipo das contas, nunca valores ou histórico.

## 2. Publicar o Worker
Crie uma conta grátis em https://dash.cloudflare.com. Depois, no terminal:

```
cd D:\Finence.ia\finance-ia\worker
npm install
npx wrangler login
npx wrangler secret put GEMINI_API_KEY
npm run deploy
```

O `secret put` pede a chave: cole a do passo 1. O `deploy` mostra o endereço do Worker, algo como
`https://finance-ia-ai.SEU-USUARIO.workers.dev`.

## 3. Ligar no app
Em `src/config.ts`, cole o endereço em `AI_ENDPOINT`:

```ts
export const AI_ENDPOINT = 'https://finance-ia-ai.SEU-USUARIO.workers.dev';
```

O botão **Lançar por texto** aparece no Painel. Ele só funciona com login Google, porque o Worker confere quem está pedindo.

Para mandar para o celular, basta um **EAS Update**, sem APK novo (não entrou biblioteca nativa):

```
set EAS_NO_VCS=1
npx eas-cli@latest update --channel preview --environment preview --platform android --message "Lançar por texto com IA"
```

## Testar o Worker no PC (opcional)
```
cd worker
copy .dev.vars.example .dev.vars
```
Coloque a chave no `.dev.vars` (ele não vai para o git) e rode `npm run dev`. Testes automáticos: `npm test`.

## O que o Worker faz para proteger
- Só aceita `POST /parse` com um ID token válido do Firebase (assinatura, emissor e projeto conferidos).
- Limite de 10 interpretações por minuto por usuário (`wrangler.toml`).
- Corta o texto em 300 caracteres e o corpo em 8 KB.
- Coloca a frase do usuário entre `<frase>` e manda o modelo ignorar instruções dentro dela.
- Trata a resposta da IA como não confiável: tipo, valor, parcelas e conta são validados (`src/logic/aiDraft.ts`). Uma conta que não existe é descartada.
- Não repassa erros internos do Google para o app.
- A versão web só é aceita das origens em `ALLOWED_ORIGINS` (CORS).

## Problemas comuns
| Sintoma | Causa provável |
|---|---|
| "Sua sessão expirou" | Saia e entre de novo com o Google. |
| "A IA não respondeu agora" | Limite diário do nível gratuito atingido, ou o modelo em `GEMINI_MODEL` foi descontinuado. Veja os logs com `npx wrangler tail`. |
| Funciona no celular mas não na web | Adicione a origem da web em `ALLOWED_ORIGINS` no `wrangler.toml` e rode `npm run deploy` de novo. |
