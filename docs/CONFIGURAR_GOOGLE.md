# Configurar "Entrar com Google" + dados na nuvem

Tudo gratuito (plano Spark do Firebase). Leva uns 10 minutos.

## 1. Criar o projeto Firebase
1. Acesse https://console.firebase.google.com e clique em **Criar projeto**.
2. Nome: `finance-ia` (o Google Analytics pode ficar desativado).

## 2. Ativar o login com Google
1. Menu **Criação > Authentication > Começar**.
2. Aba **Método de login > Google > Ativar**, escolha seu e-mail de suporte e **Salvar**.
3. Abra o Google de novo e expanda **Configuração do SDK da Web**: copie o **ID do cliente da Web**.
   Cole em `src/config.ts` → `GOOGLE_WEB_CLIENT_ID`.

## 3. Criar o banco de dados
1. Menu **Criação > Firestore Database > Criar banco de dados** (local: `southamerica-east1`, modo produção).
2. Aba **Regras**, substitua tudo por e clique em **Publicar**:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

Assim cada pessoa só lê e grava os próprios dados.

## 4. Registrar o app Web (para pegar as chaves)
1. **Configurações do projeto** (engrenagem) > **Seus apps** > ícone **Web `</>`**.
2. Apelido `finance-ia-web` > **Registrar app**.
3. Copie os valores de `firebaseConfig` para `src/config.ts` → `FIREBASE_CONFIG`.

## 5. Registrar o app Android (necessário para o APK)
1. **Configurações do projeto > Seus apps > Adicionar app > Android**.
2. Nome do pacote: `com.financeia.app`.
3. **SHA-1**: obtido depois do primeiro build do APK com
   `npx eas-cli@latest credentials -p android` (copie o "SHA1 Fingerprint").
4. Pode pular o download do `google-services.json` (não é usado).

> O login com Google **não funciona no Expo Go** — só no APK gerado pelo EAS.
> No navegador (`npx expo start --web`) ele funciona assim que os passos 1–4 estiverem feitos.
