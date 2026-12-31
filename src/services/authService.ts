import { Platform } from 'react-native';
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

export function subscribeAuthState(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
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

  // Native (Android / iOS) Google OAuth using Expo AuthSession PKCE / OpenID Connect
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim();
  const androidClientId = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID?.trim();
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim();
  const clientId =
    Platform.OS === 'android'
      ? androidClientId || webClientId
      : Platform.OS === 'ios'
      ? iosClientId || webClientId
      : webClientId;

  if (!clientId) {
    return {
      user: null,
      errorCode: 'auth/native-client-id-missing',
      errorMessage:
        'Google OAuth Client ID belum dikonfigurasi pada build APK ini. Gunakan versi Web CashMeow atau tambahkan EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID di GitHub Secrets.',
    };
  }

  try {
    const discovery = {
      authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
      tokenEndpoint: 'https://oauth2.googleapis.com/token',
    };
    const redirectUri = AuthSession.makeRedirectUri({ scheme: 'cashmeow' });
    const request = new AuthSession.AuthRequest({
      clientId,
      redirectUri,
      scopes: ['openid', 'profile', 'email'],
      responseType: AuthSession.ResponseType.IdToken,
      usePKCE: false,
      extraParams: {
        nonce: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      },
    });
    const response = await request.promptAsync(discovery);
    if (response.type !== 'success' || !response.params?.id_token) {
      return { user: null, cancelled: response.type === 'cancel' || response.type === 'dismiss' };
    }
    const credential = GoogleAuthProvider.credential(response.params.id_token);
    const signedIn = await signInWithCredential(auth, credential);
    return { user: signedIn.user };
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
