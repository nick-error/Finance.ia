# Finance.ia: resumo do projeto

Aplicativo mobile (Android, com versão web para testes) para controlar contas e vencimentos e evitar atrasos e juros.

O usuário cadastra suas contas: cartão, contas da casa, boletos, empréstimos, financiamentos e lembretes avulsos. Dentro de cada conta, lança os gastos. O app avisa antes de cada vencimento por notificação e compara o que **deveria** ser gasto com o que **foi** gasto.

---

## 1. Funcionalidades

### Entrada
- **Login:** tela formal "Finance.ia · Gestão de contas e vencimentos", com duas opções:
  - **Entrar com Google:** os dados ficam salvos na nuvem e voltam em qualquer aparelho.
  - **Continuar sem login:** os dados ficam apenas no aparelho.
- **Cadastro inicial em 2 etapas:**
  1. como prefere ser chamado;
  2. objetivo principal: evitar atrasos, organizar despesas, acompanhar indicadores ou reduzir despesas.

### Contas
- **Tipos e limite de parcelas:**

  | Tipo | Até |
  |---|---|
  | Fatura de cartão | 24x |
  | Conta fixa | 24x |
  | Boleto / carnê | 24x |
  | Empréstimo | 96x |
  | Financiamento | 120x |
  | Outro / lembrete | 24x |

- **"É um gasto fixo?"**
  - **Sim:** aparece todo mês.
  - **Não:** aparece só uma vez, no mês escolhido. Ex.: "Pagar mãe".
- **Vencimento:**
  - dia do vencimento;
  - se vence **no mês seguinte**: a fatura de novembro vence em dezembro e não aparece como atrasada em novembro.
- **Parcelas:** só para boleto, empréstimo e financiamento. A fatura e a conta fixa não têm parcelas; as parcelas ficam nos gastos de dentro delas.
- **Outros campos:** limite (opcional) e cor.
- **Meses válidos:**
  - a conta só aparece a partir do mês em que foi criada, então não fica "atrasada" em meses anteriores;
  - não é possível voltar para meses anteriores ao início do app.

### Gastos dentro de uma conta
O app pergunta "Que tipo de gasto é?":
- **Assinatura / débito automático:** todo mês, sem data para acabar.
- **Compra parcelada:**
  - informa o valor da parcela ou o valor total;
  - informa o total de parcelas e a parcela atual;
  - as próximas parcelas passam sozinhas para os meses seguintes.
- **Compra à vista:** só no mês atual.

Edição e remoção:
- Tocar num gasto abre a edição.
- Reajustar uma assinatura antiga: o novo valor vale do mês atual em diante e o histórico continua igual.
- Remover uma assinatura antiga: ela é encerrada no mês anterior ao que está sendo visto, e o histórico é mantido.

### Painel (tela principal)
- Resumo do mês: total, já pago, contas pagas (x de y) e barra de progresso.
- Percentual da renda comprometido, se a renda estiver informada.
- **Requer atenção:** contas atrasadas ou que vencem logo, com botão **Pagar**.
- **Previsto × realizado.**
- Filtros: Todas / Pendentes / Pagas.
- Grupos:
  - **Gastos fixos**, por categoria: Cartões, Contas da casa, Boletos, Empréstimos, Financiamentos, Outros;
  - **Gastos eventuais.**
- Status de cada conta: Pago, Vence hoje, Vence amanhã, Vence em N dias ou Em atraso há N dias.
- Botão de olho para **ocultar valores**.

### Tela da conta
- Cabeçalho na cor da conta e caminho "Painel › Nome da conta", para deixar claro onde o usuário está.
- Total do mês e botão de marcar ou desmarcar o pagamento.
- Progresso das parcelas e previsto × realizado.
- Lançamentos separados por tipo: assinaturas, parceladas e à vista.

### Relatórios
- Total do mês, com a variação em relação ao mês anterior.
- Média mensal.
- Valor ainda a pagar em parcelas.
- Renda comprometida.
- Gráfico de evolução: últimos 6 meses e previsão dos próximos 3.
- Despesas por categoria e por conta.
- Parcelamentos em andamento, com o mês de término.

### Ajustes
- Perfil: nome e objetivo.
- Tema **escuro ou claro** e a opção de ocultar valores.
- Renda mensal (opcional).
- Lembretes:
  - quantos dias antes avisar: 7, 5, 3, 2, 1 ou no dia;
  - horário do aviso;
  - botão de notificação de teste.
- Sair, ou apagar todos os dados, inclusive os da nuvem.

### Notificações
- Avisos locais agendados antes de cada vencimento, nos dias e horário escolhidos.
- Aviso de conta em atraso no dia seguinte ao vencimento, se ela não foi paga.
- Os avisos são reagendados sempre que os dados mudam.

---

## 2. Tecnologias usadas

| Item | Para quê |
|---|---|
| **Expo SDK 58 + React Native 0.88 + React 19** | Base do app: um único código para Android, iOS e web |
| **TypeScript** | Tipagem do código |
| **AsyncStorage** | Salvar os dados no aparelho |
| **expo-notifications** | Lembretes de vencimento agendados |
| **Firebase Authentication** | Login com Google |
| **Firebase Firestore** | Cópia dos dados na nuvem (documento `users/{uid}`) |
| **@react-native-google-signin/google-signin** | Janela nativa de login Google no Android |
| **@expo/vector-icons (Ionicons)** | Ícones |
| **react-native-safe-area-context** | Respeitar notch e barra de navegação |
| **EAS Build** | Gerar o APK na nuvem da Expo |
| **EAS Update** | Atualizações pelo ar (OTA), sem reinstalar o APK |
| **Node.js LTS** | Ambiente de desenvolvimento, instalado via winget |

---

## 3. Como o código está organizado

```
finance-ia/
├── App.tsx                 Fluxo: login → cadastro → abas (Painel, Relatórios, Ajustes) → tela da conta
├── app.json                Nome, pacote Android (com.financeia.app), plugins, canal de updates
├── eas.json                Perfis de build (development, preview = APK, production)
├── src/
│   ├── types.ts            Modelo de dados (Perfil, Conta, Gasto, Ajustes)
│   ├── store.tsx           Estado global; salva no aparelho e na nuvem e reagenda os lembretes
│   ├── cloud.ts            Firebase: login Google, carregar, salvar e apagar na nuvem
│   ├── config.ts           Chaves do Firebase e o ID do cliente Google
│   ├── notifications.ts    Permissão e agendamento dos lembretes
│   ├── theme.ts            Cores dos temas escuro e claro
│   ├── logic/finance.ts    Regras: tipos de conta, vencimentos, parcelas, status, resumos e médias
│   ├── utils/date.ts       Meses (AAAA-MM), datas de vencimento, dias restantes
│   ├── utils/money.ts      Formatação em R$, leitura de valores, ocultar valores
│   ├── components/
│   │   ├── ui.tsx          Componentes visuais (cartões, botões, abas, seletor de mês, diálogos)
│   │   ├── AccountForm.tsx Formulário de conta
│   │   ├── ItemForm.tsx    Formulário de gasto (novo e edição)
│   │   └── StatusPill.tsx  Etiqueta de status (Pago, Vence em…, Em atraso…)
│   └── screens/            Login, Cadastro, Painel, Conta, Relatórios, Ajustes
├── docs/
│   ├── CONFIGURAR_GOOGLE.md  Passo a passo do Firebase e do login Google
│   └── RESUMO_DO_PROJETO.md  Este arquivo
├── start-web.cmd           Abre a versão web para testes
└── start-celular.cmd       Abre o servidor para testar no Expo Go
```

### Regras principais

- **Meses e pagamentos:**
  - os meses são guardados como `AAAA-MM`;
  - os pagamentos são guardados como `idDaConta|AAAA-MM` → data do pagamento.
- **Data de vencimento** = dia de vencimento no mês visto, ou no mês seguinte se a conta vence no mês seguinte (caso das faturas).
- **Parcela atual** = meses desde o início + 1. A compra some sozinha depois da última parcela.
- **Valor de referência** (previsto): limite da conta, se informado; senão, a soma dos gastos fixos.
- **Média mensal:** conta apenas os meses desde que a conta existe.

---

## 4. Como rodar, gerar e atualizar

Os comandos rodam dentro de `D:\Finence.ia\finance-ia`.

**Testar no navegador:**
```
start-web.cmd
```

**Testar no celular pelo Expo Go** (não tem login Google):
```
start-celular.cmd
```

**Gerar um novo APK.** Só é necessário quando mudam bibliotecas nativas, plugins, `app.json` ou a versão:
```
set EAS_NO_VCS=1
npx eas-cli@latest build --platform android --profile preview
```

**Enviar atualização pelo ar.** Serve para mudanças só de telas e lógica. O app baixa a atualização ao ser reaberto:
```
set EAS_NO_VCS=1
npx eas-cli@latest update --channel preview --environment preview --platform android --message "descrição"
```

Observações:
- O projeto não usa git. Por isso `EAS_NO_VCS=1`, e o arquivo `.easignore` define o que vai para o build.
- A versão de runtime segue a versão do app (1.0.0). Se a versão em `app.json` mudar, é preciso gerar um APK novo.

---

## 5. Login com Google: o que foi configurado

- **Projeto Firebase:** `finance-ia-cb312`, com o login Google ativado e o Firestore criado.
- **Regras do Firestore:** cada usuário lê e grava apenas o próprio documento.
- **App Android no Firebase:** pacote `com.financeia.app` e o SHA-1 da chave de assinatura do EAS:
  `CF:F1:79:23:0D:00:77:70:7E:30:6C:A5:D7:DF:A3:8D:1F:BE:79:66`
- **Erro `DEVELOPER_ERROR` no celular:** o pacote ou o SHA-1 não batem com um cliente OAuth Android no Google Cloud (APIs e serviços › Credenciais).

Detalhes completos em `docs/CONFIGURAR_GOOGLE.md`.

---

## 6. Próximos passos possíveis

- Recurso de IA: análise dos gastos, sugestões e cadastro por texto ou voz.
- Versão iOS: exige a conta Apple Developer (US$ 99/ano).
- Publicação na Play Store, com o perfil `production` (AAB).
