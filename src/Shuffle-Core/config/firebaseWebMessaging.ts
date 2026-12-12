/**
 * Firebase-dependent half of the web push setup. Loaded on demand from
 * firebaseWebConfig.ts so the Firebase SDK is not part of a host's first
 * page load.
 */
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getMessaging, getToken, onMessage, Messaging } from 'firebase/messaging';
import { isCapacitorNative } from '@/Shuffle-Core/api';
import { getFirebaseConfig, getStoredVapidKey } from '@/Shuffle-Core/config/firebaseWebConfig';


let webApp: FirebaseApp | null = null;
let webMessaging: Messaging | null = null;

export const getFirebaseWebApp = (): FirebaseApp | null => {
  if (typeof window === 'undefined') return null;
  if (webApp) return webApp;

  try {
    if (getApps().length > 0) {
      webApp = getApp();
    } else {
      webApp = initializeApp(getFirebaseConfig());
    }
    return webApp;
  } catch (err) {
    console.warn('[Firebase] Failed to initialize web app:', err);
    return null;
  }
};

export const getFirebaseWebMessaging = (): Messaging | null => {
  if (typeof window === 'undefined' || isCapacitorNative()) return null;
  if (webMessaging) return webMessaging;

  try {
    const app = getFirebaseWebApp();
    if (!app) return null;
    webMessaging = getMessaging(app);
    return webMessaging;
  } catch (err) {
    console.warn('[Firebase] Web Messaging not supported in this browser environment:', err);
    return null;
  }
};

export const registerFirebaseWebPush = async (customVapidKey?: string): Promise<string | null> => {
  if (typeof window === 'undefined' || isCapacitorNative()) return null;

  const vapidKey = customVapidKey || getStoredVapidKey();
  if (!vapidKey) {
    console.warn('[Firebase] No VAPID Key available for Web Push registration.');
    return null;
  }

  try {
    if (!('serviceWorker' in navigator)) {
      console.warn('[Firebase] Service Workers not supported in this browser.');
      return null;
    }

    // Register or retrieve the firebase-messaging-sw.js service worker
    const swRegistration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    await navigator.serviceWorker.ready;

    const messaging = getFirebaseWebMessaging();
    if (!messaging) return null;

    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: swRegistration,
    });

    if (token) {
      console.log('[Firebase] Successfully registered Web Push FCM token:', token);
      return token;
    }
    return null;
  } catch (err) {
    console.warn('[Firebase] Failed to retrieve Web Push token:', err);
    return null;
  }
};

export const subscribeToWebForegroundMessages = (
  onPayload: (payload: { title?: string; body?: string; data?: Record<string, string> }) => void,
) => {
  const messaging = getFirebaseWebMessaging();
  if (!messaging) return () => {};

  try {
    const unsubscribe = onMessage(messaging, (payload) => {
      onPayload({
        title: payload.notification?.title || payload.data?.title,
        body: payload.notification?.body || payload.data?.body,
        data: payload.data as Record<string, string> | undefined,
      });
    });
    return unsubscribe;
  } catch (err) {
    console.warn('[Firebase] Failed to attach onMessage listener:', err);
    return () => {};
  }
};
