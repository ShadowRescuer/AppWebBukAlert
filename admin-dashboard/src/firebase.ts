// Firebase configuration for BukAlert Admin Dashboard (Web)
import { initializeApp } from 'firebase/app';
import { getMessaging, getToken, onMessage, isSupported } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: "your-firebase-api-key",
  authDomain: "bukalert.firebaseapp.com",
  projectId: "bukalert",
  storageBucket: "bukalert.appspot.com",
  messagingSenderId: "your-messaging-sender-id",
  appId: "your-app-id",
  measurementId: "your-measurement-id"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Cloud Messaging (only if supported)
let messaging: any = null;

const initializeMessaging = async () => {
  try {
    const isSupportedBrowser = await isSupported();
    if (isSupportedBrowser) {
      messaging = getMessaging(app);
      return messaging;
    }
    return null;
  } catch (error) {
    console.warn('Firebase messaging not supported:', error);
    return null;
  }
};

// Request notification permission for web
export const requestWebNotificationPermission = async (): Promise<string | null> => {
  try {
    if (!messaging) {
      messaging = await initializeMessaging();
    }

    if (!messaging) {
      console.warn('Firebase messaging not supported in this browser');
      return null;
    }

    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      const token = await getToken(messaging, {
        vapidKey: 'your-vapid-key' // You'll need to generate this from Firebase Console
      });
      return token;
    }
    return null;
  } catch (error) {
    console.error('Error requesting web notification permission:', error);
    return null;
  }
};

// Handle foreground messages for web
export const onWebMessageListener = () =>
  new Promise((resolve) => {
    if (messaging) {
      onMessage(messaging, (payload) => {
        resolve(payload);
      });
    } else {
      resolve(null);
    }
  });

// Save web push token to database
export const saveWebPushToken = async (userId: string, token: string) => {
  try {
    const { savePushToken } = await import('../../shared/notifications');
    await savePushToken(userId, token, 'web');
  } catch (error) {
    console.error('Error saving web push token:', error);
  }
};

export { app, messaging };
