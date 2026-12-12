
export interface FirebaseWebCredentials {
  apiKey?: string;
  authDomain?: string;
  projectId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
  vapidKey?: string;
}

const STORAGE_VAPID_KEY = 'shuffle_firebase_vapid_key';

const viteEnv: Record<string, string | undefined> =
  (import.meta as { env?: Record<string, string | undefined> }).env ?? {};

export const getStoredVapidKey = (): string => {
  if (typeof window === 'undefined') return '';
  const stored = localStorage.getItem(STORAGE_VAPID_KEY);
  if (stored) return stored.trim();
  return (viteEnv.VITE_FIREBASE_VAPID_KEY || '').trim();
};

export const saveStoredVapidKey = (key: string) => {
  if (typeof window === 'undefined') return;
  if (key.trim()) {
    localStorage.setItem(STORAGE_VAPID_KEY, key.trim());
  } else {
    localStorage.removeItem(STORAGE_VAPID_KEY);
  }
};

export const getFirebaseConfig = () => {
  const projectId = viteEnv.VITE_FIREBASE_PROJECT_ID || 'shuffle-security';
  const senderId = viteEnv.VITE_FIREBASE_MESSAGING_SENDER_ID || '1035252817088';
  return {
    apiKey: viteEnv.VITE_FIREBASE_API_KEY || 'AIzaSyDummyKeyForWebPushInit000000',
    authDomain: viteEnv.VITE_FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`,
    projectId,
    storageBucket: viteEnv.VITE_FIREBASE_STORAGE_BUCKET || `${projectId}.appspot.com`,
    messagingSenderId: senderId,
    appId: viteEnv.VITE_FIREBASE_APP_ID || `1:${senderId}:web:00000000000000`,
  };
};

// The functions below need the Firebase SDK. It is fetched the first time one
// of them runs instead of with the page.
const loadMessaging = () => import('@/Shuffle-Core/config/firebaseWebMessaging');

export const registerFirebaseWebPush = async (customVapidKey?: string): Promise<string | null> => {
  if (typeof window === 'undefined') return null;
  try {
    const mod = await loadMessaging();
    return await mod.registerFirebaseWebPush(customVapidKey);
  } catch (err) {
    console.warn('[Firebase] Failed to load Web Push support:', err);
    return null;
  }
};

export const subscribeToWebForegroundMessages = (
  onPayload: (payload: { title?: string; body?: string; data?: Record<string, string> }) => void,
) => {
  if (typeof window === 'undefined') return () => {};
  let cancelled = false;
  let unsubscribe: () => void = () => {};
  loadMessaging()
    .then((mod) => {
      if (cancelled) return;
      unsubscribe = mod.subscribeToWebForegroundMessages(onPayload);
    })
    .catch((err) => {
      console.warn('[Firebase] Failed to load Web Push support:', err);
    });
  return () => {
    cancelled = true;
    unsubscribe();
  };
};
