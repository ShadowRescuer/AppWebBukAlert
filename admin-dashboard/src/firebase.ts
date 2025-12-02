// Firebase configuration for BukAlert Admin Dashboard (Web)
import { initializeApp } from 'firebase/app';
import { getMessaging, getToken, onMessage, isSupported } from 'firebase/messaging';

// Firebase configuration from Firebase Console
const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY || "AIzaSyAf48yyRbvgoMsNQVuhon9Bto73zH_KGUs",
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN || "bukalert-ca90d.firebaseapp.com",
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID || "bukalert-ca90d",
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET || "bukalert-ca90d.firebasestorage.app",
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID || "332581046132",
  appId: process.env.REACT_APP_FIREBASE_APP_ID || "1:332581046132:web:55ac1933f52af65550ce21",
  measurementId: process.env.REACT_APP_FIREBASE_MEASUREMENT_ID || "G-47L8Y0C0G7"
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
      const vapidKey = process.env.REACT_APP_FIREBASE_VAPID_KEY;
      if (!vapidKey) {
        console.error('REACT_APP_FIREBASE_VAPID_KEY environment variable not set');
        return null;
      }

      const token = await getToken(messaging, {
        vapidKey: vapidKey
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
    const { savePushToken } = await import('./notifications');
    await savePushToken(userId, token, 'web');
  } catch (error) {
    console.error('Error saving web push token:', error);
  }
};

export { app, messaging };
