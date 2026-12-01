# Finance.ia

Android app (with a web build for testing) to track bills and due dates, so you stop paying late fees and interest.

You register your accounts (credit cards, household bills, boletos, loans, financing, one-off reminders), log expenses inside each one, and the app notifies you before every due date and compares what you **planned** to spend with what you **actually** spent.

> UI language: Brazilian Portuguese.

<p>
  <img src="docs/screenshots/painel.jpg" width="200" alt="Dashboard">
  <img src="docs/screenshots/lancar-por-texto.jpg" width="200" alt="AI quick add">
  <img src="docs/screenshots/formulario-ia.jpg" width="200" alt="Form filled by AI">
  <img src="docs/screenshots/relatorios.jpg" width="200" alt="Reports">
</p>

## Features

- **AI quick add:** type "Phone, 1,200 in 10x on my Nubank card" and the app fills in the expense form (account, amount, type, installments) for you to review. Powered by Gemini through a small serverless backend.
- **Google sign-in with cloud sync** (Firebase Auth + Firestore), or a local-only mode with no account.
- **Account types** with installment limits: credit card bill, fixed bill, boleto, loan (up to 96x), financing (up to 120x), reminder.
- **Recurring vs. one-off accounts**, and bills that fall due in the following month (e.g. a November card bill due in December isn't flagged as late in November).
- **Expenses inside each account:** subscriptions, installment purchases (remaining installments roll forward automatically) and one-time purchases. Editing or removing an old subscription keeps the history intact.
- **Dashboard:** monthly total, amount paid, progress bar, share of income committed, "needs attention" list with a one-tap *Pay* button, planned vs. actual.
- **Reports:** month-over-month change, monthly average, remaining installment debt, 6-month history plus a 3-month forecast, breakdown by category and account.
- **Local notifications** before each due date (configurable days and time) and an overdue alert the day after.
- Dark/light theme and a "hide values" toggle.

## Stack

| | |
|---|---|
| App | Expo SDK 58, React Native 0.88, React 19, TypeScript |
| Storage | AsyncStorage (device) + Firestore (cloud copy, `users/{uid}`) |
| Auth | Firebase Authentication, `@react-native-google-signin/google-signin` |
| Notifications | `expo-notifications` |
| AI backend | Cloudflare Workers + Gemini API (free tiers), `jose` for Firebase token verification |
| Build & delivery | EAS Build (APK), EAS Update (over-the-air updates) |

## Project structure

```
App.tsx              Flow: login → onboarding → tabs (Dashboard, Reports, Settings) → account screen
src/
  types.ts           Data model (profile, account, expense, settings)
  store.tsx          Global state; persists locally and to the cloud, reschedules reminders
  cloud.ts           Firebase: Google sign-in, load/save/delete cloud data
  config.ts          Firebase web config and Google client ID
  notifications.ts   Permissions and reminder scheduling
  ai.ts              Client for the AI backend
  logic/finance.ts   Business rules: due dates, installments, status, summaries, averages
  logic/aiDraft.ts   Validation of AI output (shared with the backend)
  utils/             Date (YYYY-MM months) and BRL money helpers
  components/        UI kit, account and expense forms, status pill
  screens/           Login, Onboarding, Dashboard, Account, Reports, Settings
worker/              AI backend (Cloudflare Worker) and its tests
docs/                Setup guides (Firebase, AI) and project summary (PT-BR)
```

## Running it

```bash
npm install
npx expo start --web      # browser
npx expo start            # Expo Go (no Google sign-in there)
```

Google sign-in only works in the APK built with EAS, not in Expo Go:

```bash
npx eas-cli@latest build --platform android --profile preview
```

To use your own Firebase project, follow [`docs/CONFIGURAR_GOOGLE.md`](docs/CONFIGURAR_GOOGLE.md) and replace the values in `src/config.ts`. To enable the AI feature, follow [`docs/CONFIGURAR_IA.md`](docs/CONFIGURAR_IA.md).

Backend tests:

```bash
cd worker && npm install && npm test
```

## Security notes

- Each user's data lives in a single Firestore document, `users/{uid}`. Firestore rules only allow the authenticated owner to read or write it:
  ```
  match /users/{uid} {
    allow read, write: if request.auth != null && request.auth.uid == uid;
  }
  ```
- The Firebase web config in `src/config.ts` is a public client identifier, not a secret; access control is enforced by the rules above. The API key is restricted in Google Cloud to this app.
- **AI backend.** The Gemini key lives only in the Worker as a secret, never in the app. Each request must carry a valid Firebase ID token (signature, issuer and audience checked) and is rate-limited per user. Input size is capped, and the user's sentence is delimited in the prompt. The model's output is treated as untrusted and validated on both the server and the client: unknown accounts, invalid amounts and out-of-range installments are dropped. The user always reviews the form before saving.
- **Data minimization.** Only the typed sentence and account names/types are sent to the AI. Amounts and history never leave the app.
- Cloud writes wait for the persisted session to be restored and are skipped if the signed-in user doesn't match the data owner.

## Roadmap

- Voice input for quick add.
- Monthly spending analysis (needs a paid AI tier, so that financial data isn't used for model training).
- Play Store release (`production` profile, AAB).
- iOS build.

## License

MIT
