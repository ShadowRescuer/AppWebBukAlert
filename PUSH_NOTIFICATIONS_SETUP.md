# Push Notifications Setup Guide

This guide explains how to set up Firebase Cloud Messaging (FCM) push notifications for the BukAlert emergency call system.

## Overview

The BukAlert system uses push notifications to alert emergency team administrators when citizens initiate video calls. The system supports notifications on both mobile devices (iOS/Android) and web browsers.

## Firebase Project Setup

### 1. Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Create a project" (or select existing project)
3. Enter project name: `bukalert`
4. Enable Google Analytics (optional)
5. Complete project creation

### 2. Enable Cloud Messaging

1. In Firebase Console, go to **Project Settings** (gear icon)
2. Click on the **Cloud Messaging** tab
3. Generate a server key (this will be your `FIREBASE_SERVER_KEY`)

### 3. Configure Web Push

1. In Cloud Messaging tab, scroll to **Web configuration**
2. Click **Generate key pair** to create VAPID keys
3. Save the **Key pair** (this will be your `FIREBASE_VAPID_KEY`)

### 4. Get Firebase Config

1. In Project Settings, go to **General** tab
2. Scroll to **Your apps** section
3. Click **Add app** and select **Web** (`</>`)
4. Register your app with name: `BukAlert Web`
5. Copy the Firebase config object

## Supabase Edge Function Setup

### 1. Create Edge Function

1. In your Supabase dashboard, go to **Edge Functions**
2. Click **Create a new function**
3. Name: `send-push-notification`
4. Copy the code from `supabase-functions/send-push-notification/index.ts`

### 2. Set Environment Variables

In Supabase dashboard:
1. Go to **Settings** > **Edge Functions**
2. Add environment variable:
   - Key: `FIREBASE_SERVER_KEY`
   - Value: Your Firebase server key from step 2

## Mobile App Configuration

### 1. Update Firebase Config

Edit `mobile-app/firebase.ts`:
```typescript
const firebaseConfig = {
  apiKey: "your-firebase-api-key",
  authDomain: "bukalert.firebaseapp.com",
  projectId: "bukalert",
  storageBucket: "bukalert.appspot.com",
  messagingSenderId: "your-messaging-sender-id",
  appId: "your-app-id",
  measurementId: "your-measurement-id"
};
```

### 2. Update VAPID Key

In `mobile-app/firebase.ts`, update the `vapidKey`:
```typescript
const token = await getToken(messaging, {
  vapidKey: 'your-vapid-key' // From Firebase Console
});
```

### 3. iOS Specific Setup (if supporting iOS)

For iOS, you need to:
1. Create an APNs certificate/key in Apple Developer Console
2. Upload it to Firebase Console under Cloud Messaging > iOS app configuration
3. Add push notification capabilities to your iOS app

## Admin Dashboard Configuration

### 1. Update Firebase Config

Edit `admin-dashboard/src/firebase.ts` with the same Firebase config as the mobile app.

### 2. Update VAPID Key

Update the `vapidKey` in `admin-dashboard/src/firebase.ts`:
```typescript
const token = await getToken(messaging, {
  vapidKey: 'your-vapid-key' // Same as mobile app
});
```

## Database Setup

### 1. Run Database Migration

Execute the updated `database/schema.sql` in your Supabase SQL Editor to create the `push_tokens` table.

### 2. Verify RLS Policies

Ensure the Row Level Security policies are correctly set up for the `push_tokens` table.

## Testing Push Notifications

### 1. Mobile App Testing

1. Install the app on a physical device (simulators don't support push notifications)
2. Log in as a citizen
3. Make sure the app has notification permissions
4. Initiate an emergency call
5. Check that admin devices receive push notifications

### 2. Web App Testing

1. Open the admin dashboard in a supported browser (Chrome, Firefox, Edge)
2. Grant notification permissions when prompted
3. Have a citizen initiate a call from the mobile app
4. Verify that the web admin receives push notifications

### 3. Supabase Edge Function Testing

1. Check Supabase Edge Function logs for any errors
2. Verify that notifications are being sent successfully
3. Monitor FCM delivery statistics in Firebase Console

## Troubleshooting

### Common Issues

1. **Notifications not received on mobile:**
   - Ensure device has internet connection
   - Check notification permissions in device settings
   - Verify Firebase config is correct
   - Check that app is not in battery-saving mode

2. **Web notifications not working:**
   - Ensure browser supports push notifications
   - Check that HTTPS is enabled (required for web push)
   - Verify VAPID key is correct
   - Check browser console for errors

3. **Edge Function errors:**
   - Verify FIREBASE_SERVER_KEY environment variable
   - Check Supabase function logs
   - Ensure proper CORS headers

### Debug Steps

1. **Check Firebase Console:**
   - Go to Cloud Messaging > Reports
   - Check delivery statistics
   - Verify APNs/FCM certificates are valid

2. **Test FCM directly:**
   ```bash
   curl -X POST \
     -H "Authorization: key=YOUR_SERVER_KEY" \
     -H "Content-Type: application/json" \
     -d '{
       "to": "DEVICE_TOKEN",
       "notification": {
         "title": "Test Notification",
         "body": "This is a test"
       }
     }' \
     https://fcm.googleapis.com/fcm/send
   ```

3. **Check device logs:**
   - iOS: Use Xcode console
   - Android: Use Android Studio logcat
   - Web: Browser developer tools console

## Security Considerations

1. **Token Storage:** Push tokens are stored securely in the database with user-specific access
2. **Server Key Protection:** Firebase server key is stored as environment variable, never in client code
3. **VAPID Key Security:** VAPID keys are used for web push authentication
4. **Permission Handling:** App requests notification permissions appropriately

## Cost Considerations

- **Firebase Cloud Messaging:** Free tier includes 500,000 messages/month
- **Supabase Edge Functions:** Generous free tier, pay per invocation after limits
- **APNs (iOS):** Free for development, minimal cost for production

## Production Deployment

### 1. Environment Variables

Ensure all environment variables are set in production:
- `FIREBASE_SERVER_KEY` in Supabase Edge Functions
- Firebase config in both mobile and web apps
- VAPID keys properly configured

### 2. Certificate Management

- Keep APNs certificates up to date
- Monitor Firebase project quotas
- Set up alerts for delivery failures

### 3. Monitoring

- Monitor notification delivery rates
- Track user engagement with notifications
- Set up alerts for failed deliveries

## Support

For issues with push notification setup:
1. Check Firebase Console for errors
2. Review Supabase Edge Function logs
3. Verify device/browser compatibility
4. Test with Firebase's built-in testing tools

The push notification system is now ready to keep emergency responders instantly informed of incoming calls! 🚨📱
