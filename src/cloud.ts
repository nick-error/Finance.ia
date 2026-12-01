/**
 * Login com Google + cópia dos dados na nuvem (Firebase Auth + Firestore).
 * Cada usuário tem um documento `users/{uid}` com todos os dados do app.
 */
import { Platform } from 'react-native';
import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth, GoogleAuthProvider, Persistence, getAuth, initializeAuth, signInWithCredential, signInWithPopup, signOut,
} from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Firestore, deleteDoc, doc, getDoc, initializeFirestore, setDoc } from 'firebase/firestore';
import { FIREBASE_CONFIG, GOOGLE_WEB_CLIENT_ID, googleConfigured } from './config';
import type { AppData } from './types';

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

function init() {
  if (!googleConfigured()) throw new Error('Login com Google não configurado (src/config.ts).');
  if (!app) {
    app = getApps().length ? getApp() : initializeApp(FIREBASE_CONFIG);
    if (Platform.OS === 'web') {
      auth = getAuth(app);
    } else {
      // No celular, guarda a sessão no AsyncStorage para continuar logado ao reabrir o app.
      // (getReactNativePersistence existe só no build React Native do Firebase, por isso o require.)
      const { getReactNativePersistence } = require('firebase/auth') as {
        getReactNativePersistence: (s: typeof AsyncStorage) => Persistence;
      };
      auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
    }
    // Long polling é mais estável no React Native.
    db = initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
  }
  return { auth: auth!, db: db! };
}

/** Módulo nativo só existe no APK (não no Expo Go nem na web). */
function nativeGoogle() {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require('@react-native-google-signin/google-signin');
    mod.GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID });
    return mod as typeof import('@react-native-google-signin/google-signin');
  } catch {
    throw new Error('O login com Google só funciona no app instalado (APK), não no Expo Go.');
  }
}

export interface GoogleResult {
  uid: string;
  email?: string;
  name?: string;
  photo?: string;
  /** Dados já salvos na nuvem para essa conta (se houver). */
  saved: AppData | null;
}

/** Abre o login do Google. Retorna null se a pessoa cancelar. */
export async function signInWithGoogle(): Promise<GoogleResult | null> {
  const { auth } = init();
  let cred;
  if (Platform.OS === 'web') {
    cred = await signInWithPopup(auth, new GoogleAuthProvider());
  } else {
    const { GoogleSignin, isSuccessResponse } = nativeGoogle();
    await GoogleSignin.hasPlayServices();
    const res = await GoogleSignin.signIn();
    if (!isSuccessResponse(res)) return null;
    const idToken = res.data.idToken;
    if (!idToken) throw new Error('O Google não retornou o token de acesso.');
    cred = await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
  }
  const u = cred.user;
  return {
    uid: u.uid,
    email: u.email ?? undefined,
    name: u.displayName?.split(' ')[0],
    photo: u.photoURL ?? undefined,
    saved: await loadFromCloud(u.uid),
  };
}

export async function signOutGoogle() {
  if (!googleConfigured()) return;
  const { auth } = init();
  await signOut(auth);
  if (Platform.OS !== 'web') {
    try {
      await nativeGoogle().GoogleSignin.signOut();
    } catch {
      /* ignora */
    }
  }
}

/** ID token do usuário logado (prova de identidade para o backend de IA). */
export async function getIdToken(): Promise<string | null> {
  if (!googleConfigured()) return null;
  const { auth } = init();
  await auth.authStateReady();
  return auth.currentUser ? auth.currentUser.getIdToken() : null;
}

export async function loadFromCloud(uid: string): Promise<AppData | null> {
  const { db } = init();
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  const raw = snap.data().data;
  return typeof raw === 'string' ? (JSON.parse(raw) as AppData) : null;
}

export async function saveToCloud(uid: string, data: AppData) {
  if (!googleConfigured()) return;
  const { auth, db } = init();
  // Espera a sessão salva ser restaurada (ao reabrir o app) e só grava se for desse usuário.
  await auth.authStateReady();
  if (auth.currentUser?.uid !== uid) return;
  await setDoc(doc(db, 'users', uid), { data: JSON.stringify(data), updatedAt: new Date().toISOString() });
}

export async function deleteCloudData(uid: string) {
  const { db } = init();
  await deleteDoc(doc(db, 'users', uid));
}
