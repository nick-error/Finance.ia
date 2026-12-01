/**
 * Login com Google + dados na nuvem (Firebase).
 * Passo a passo em docs/CONFIGURAR_GOOGLE.md.
 *
 * 1. FIREBASE_CONFIG: Configurações do projeto > Seus apps > App da Web > "firebaseConfig".
 * 2. GOOGLE_WEB_CLIENT_ID: Authentication > Método de login > Google > "Configuração do SDK da Web" > ID do cliente da Web.
 *
 * Enquanto estiverem vazios, o app funciona só no modo "Continuar sem login".
 */
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCJhRTKjZKUWjxY2Ow5QvaJWJw4IQNMKRo',
  authDomain: 'finance-ia-cb312.firebaseapp.com',
  projectId: 'finance-ia-cb312',
  storageBucket: 'finance-ia-cb312.firebasestorage.app',
  messagingSenderId: '295097272977',
  appId: '1:295097272977:web:d0e78d41f2a2e5142e0d30',
};

export const GOOGLE_WEB_CLIENT_ID = '295097272977-lb1n38kisvt7g391rigp4g4ao9p6o9oa.apps.googleusercontent.com';

/**
 * Endereço do backend de IA (Cloudflare Worker em worker/), ex.:
 * 'https://finance-ia-ai.SEU-USUARIO.workers.dev'. Vazio = recurso de IA escondido.
 * Passo a passo em docs/CONFIGURAR_IA.md.
 */
export const AI_ENDPOINT = 'https://finance-ia-ai.nick-error.workers.dev';

export function googleConfigured() {
  return !!(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId && GOOGLE_WEB_CLIENT_ID);
}
