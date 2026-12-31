import { Linking, Platform } from 'react-native';
import {
  GoogleAuthProvider,
  User,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import {
  auth,
  firebaseProjectConfig,
  getStandaloneSignInUrl,
  isEmbeddedIframe,
  normalizeLocalhostOrigin,
} from './firebase';

if (Platform.OS !== 'web') {
  WebBrowser.maybeCompleteAuthSession();
}

export interface GoogleSignInResult {
  user: User | null;
  cancelled?: boolean;
  needsStandaloneBrowser?: boolean;
  standaloneUrl?: string;
  errorCode?: string;
  errorMessage?: string;
}

const POPUP_FALLBACK_CODES = new Set([
  'auth/popup-blocked',
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/unauthorized-domain',
  'auth/operation-not-supported-in-this-environment',
]);

const processedIdTokens = new Set<string>();
let deepLinkListenerAttached = false;

function extractParamFromRedirectUrl(rawUrl: string, key: string): string | null {
  if (!rawUrl) return null;
  try {
    const qIdx = rawUrl.indexOf('?');
    const hIdx = rawUrl.indexOf('#');
    const segments: string[] = [];
    if (qIdx !== -1) {
      const end = hIdx !== -1 && hIdx > qIdx ? hIdx : rawUrl.length;
      segments.push(rawUrl.slice(qIdx + 1, end));
    }
    if (hIdx !== -1) {
      segments.push(rawUrl.slice(hIdx + 1));
    }
    for (const seg of segments) {
      const params = new URLSearchParams(seg);
      const val = params.get(key);
      if (val) return val;
    }
  } catch {
    // ignore malformed URL
  }
  return null;
}

async function consumeGoogleIdToken(idToken: string): Promise<User | null> {
  if (!idToken) return null;
  if (processedIdTokens.has(idToken)) {
    return auth.currentUser;
  }
  processedIdTokens.add(idToken);
  const credential = GoogleAuthProvider.credential(idToken);
  const signedIn = await signInWithCredential(auth, credential);
  return signedIn.user;
}

function attachNativeDeepLinkAuthListener(): void {
  if (Platform.OS === 'web' || deepLinkListenerAttached) return;
  deepLinkListenerAttached = true;

  const handleIncomingUrl = (url: string | null | undefined) => {
    if (!url || !url.includes('id_token=')) return;
    const token = extractParamFromRedirectUrl(url, 'id_token');
    if (token) {
      void consumeGoogleIdToken(token).catch((err) => {
        console.error('Deep-link Google credential sign-in failed:', err);
      });
    }
  };

  void Linking.getInitialURL().then(handleIncomingUrl).catch(() => {});
  Linking.addEventListener('url', (event) => handleIncomingUrl(event.url));
}

export function subscribeAuthState(callback: (user: User | null) => void): () => void {
  attachNativeDeepLinkAuthListener();
  return onAuthStateChanged(auth, callback);
}

function resolveGoogleWebClientId(): string {
  const envWeb = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim();
  if (envWeb) return envWeb;
  const cfgWeb = (firebaseProjectConfig as { googleWebClientId?: string }).googleWebClientId?.trim();
  return cfgWeb || '';
}

function resolveAuthBridgeOrigin(): string {
  const envBase = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
  if (envBase) return envBase.replace(/\/+$/, '');
  const cfgBase = (firebaseProjectConfig as { authBridgeOrigin?: string }).authBridgeOrigin?.trim();
  if (cfgBase) return cfgBase.replace(/\/+$/, '');
  return 'https://cashmeow-906382487584.asia-east1.run.app';
}

export async function signInWithGoogle(): Promise<GoogleSignInResult> {
  if (Platform.OS === 'web') {
    if (normalizeLocalhostOrigin()) {
      return { user: null, cancelled: true };
    }

    const standaloneUrl = getStandaloneSignInUrl();
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    try {
      const result = await signInWithPopup(auth, provider);
      return { user: result.user };
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : 'auth/unknown';
      const message = err instanceof Error ? err.message : String(err);

      if (POPUP_FALLBACK_CODES.has(code) || isEmbeddedIframe()) {
        return {
          user: null,
          cancelled: code === 'auth/popup-closed-by-user',
          needsStandaloneBrowser: true,
          standaloneUrl,
          errorCode: code,
          errorMessage: message,
        };
      }

      return {
        user: null,
        errorCode: code,
        errorMessage: message,
      };
    }
  }

  // Native (Android / iOS): HTTPS Cloud Run OAuth Bridge -> cashmeow://auth deep link
  // Works out of the box on all Android devices without needing SHA-1 or GitHub Secrets.
  const webClientId = resolveGoogleWebClientId();
  const bridgeOrigin = resolveAuthBridgeOrigin();

  if (!webClientId) {
    return {
      user: null,
      errorCode: 'auth/native-client-id-missing',
      errorMessage: 'Google OAuth Client ID tidak ditemukan di konfigurasi aplikasi.',
    };
  }

  try {
    attachNativeDeepLinkAuthListener();
    const appRedirectUri = AuthSession.makeRedirectUri({
      scheme: 'cashmeow',
      path: 'auth',
    });
    const httpsBridgeUri = `${bridgeOrigin}/__/auth/handler`;
    const nonce = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const statePayload = JSON.stringify({ appRedirectUri, nonce });

    const authUrl =
      `https://accounts.google.com/o/oauth2/v2/auth` +
      `?client_id=${encodeURIComponent(webClientId)}` +
      `&redirect_uri=${encodeURIComponent(httpsBridgeUri)}` +
      `&response_type=id_token` +
      `&response_mode=form_post` +
      `&scope=${encodeURIComponent('openid email profile')}` +
      `&prompt=select_account` +
      `&nonce=${encodeURIComponent(nonce)}` +
      `&state=${encodeURIComponent(statePayload)}`;

    const sessionResult = await WebBrowser.openAuthSessionAsync(authUrl, appRedirectUri);

    if (sessionResult.type === 'success' && sessionResult.url) {
      const oauthErr = extractParamFromRedirectUrl(sessionResult.url, 'error');
      if (oauthErr) {
        return {
          user: null,
          errorCode: `auth/${oauthErr}`,
          errorMessage: `Login Google dibatalkan atau ditolak (${oauthErr}).`,
        };
      }
      const idToken = extractParamFromRedirectUrl(sessionResult.url, 'id_token');
      if (idToken) {
        const user = await consumeGoogleIdToken(idToken);
        return { user };
      }
    }

    // Check if OS Linking listener already completed sign-in while Custom Tab was closing
    if (auth.currentUser) {
      return { user: auth.currentUser };
    }

    return {
      user: null,
      cancelled:
        sessionResult.type === 'cancel' ||
        sessionResult.type === 'dismiss' ||
        sessionResult.type === 'opened',
    };
  } catch (err: unknown) {
    return {
      user: null,
      errorCode: 'auth/native-signin-failed',
      errorMessage: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function signOutGoogle(): Promise<void> {
  await signOut(auth);
}

export async function getAuthIdToken(): Promise<string | null> {
  if (!auth.currentUser) return null;
  try {
    return await auth.currentUser.getIdToken();
  } catch {
    return null;
  }
}
