# BukAlert Deployment Guide

This comprehensive guide covers deploying both the BukAlert mobile app and admin dashboard to production environments.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Admin Dashboard Deployment (Vercel)](#admin-dashboard-deployment-vercel)
3. [Mobile App Deployment](#mobile-app-deployment)
4. [Supabase Configuration](#supabase-configuration)
5. [Environment Variables](#environment-variables)
6. [Domain Configuration](#domain-configuration)
7. [SSL Certificates](#ssl-certificates)
8. [Monitoring & Analytics](#monitoring--analytics)
9. [Rollback Procedures](#rollback-procedures)
10. [Troubleshooting](#troubleshooting)

## Prerequisites

### Required Accounts
- [Vercel Account](https://vercel.com) (for admin dashboard)
- [Supabase Account](https://supabase.com) (backend)
- [Firebase Account](https://console.firebase.google.com) (push notifications)
- [Google Cloud Console](https://console.cloud.google.com) (Maps API)
- Apple Developer Account (iOS app store)
- Google Play Console Account (Android app store)

### Development Tools
```bash
# Install Vercel CLI
npm install -g vercel

# Install Expo CLI (for mobile app)
npm install -g @expo/cli

# Install Firebase CLI (optional)
npm install -g firebase-tools
```

### DNS Configuration
Prepare your domain names:
- `admin.bukalert.ph` or `dashboard.bukalert.ph` (admin dashboard)
- `api.bukalert.ph` (Supabase custom domain, optional)

## Admin Dashboard Deployment (Vercel)

### Step 1: Project Setup

1. **Clone and navigate to admin dashboard:**
```bash
cd admin-dashboard
```

2. **Install dependencies:**
```bash
npm install
```

3. **Configure environment variables:**
```bash
cp env.example .env
# Edit .env with your actual values
```

### Step 2: Vercel Configuration

1. **Login to Vercel:**
```bash
vercel login
```

2. **Deploy to staging first:**
```bash
npm run deploy:staging
```

3. **Configure environment variables in Vercel:**
```bash
# Or set them in Vercel dashboard:
# Project Settings → Environment Variables

REACT_APP_SUPABASE_URL=https://your-project.supabase.co
REACT_APP_SUPABASE_ANON_KEY=your-anon-key
REACT_APP_FIREBASE_API_KEY=your-firebase-api-key
# ... other variables
```

4. **Deploy to production:**
```bash
npm run deploy
```

### Step 3: Custom Domain Setup

1. **Add custom domain in Vercel:**
```bash
vercel domains add admin.bukalert.ph
```

2. **Configure DNS:**
   - **Type:** CNAME
   - **Name:** admin (or @ for root domain)
   - **Value:** cname.vercel-dns.com
   - **TTL:** 300

3. **Verify domain:**
```bash
vercel domains ls
```

### Step 4: Build Configuration

The `vercel.json` file handles:
- **SPA routing** (React Router support)
- **Security headers** (XSS protection, frame options)
- **Caching** (static assets)
- **Build optimization**

## Mobile App Deployment

### iOS App Store Deployment

#### Prerequisites
1. **Apple Developer Account** ($99/year)
2. **Xcode** (latest version)
3. **App Store Connect** access

#### Step 1: Build Preparation

1. **Install iOS dependencies:**
```bash
cd mobile-app
npm install
npx expo install --fix
```

2. **Configure app.json:**
```json
{
  "expo": {
    "ios": {
      "bundleIdentifier": "ph.bukalert.citizen",
      "buildNumber": "1.0.0"
    }
  }
}
```

3. **Build for iOS:**
```bash
npx expo build:ios
```

#### Step 2: App Store Submission

1. **Create App Store Connect app:**
   - Name: BukAlert Citizen
   - Bundle ID: ph.bukalert.citizen
   - SKU: BUKALERT_IOS_001

2. **Prepare assets:**
   - App Icon (1024x1024)
   - Screenshots (various sizes)
   - App description and keywords

3. **Upload build:**
```bash
# Using Xcode or Transporter app
# Submit for review
```

4. **App Store review process:**
   - Usually takes 24-48 hours
   - May require additional information

### Android Google Play Store Deployment

#### Prerequisites
1. **Google Play Console Account** ($25 one-time)
2. **Android Studio** (for APK generation)
3. **Java JDK** (for build tools)

#### Step 1: Build Preparation

1. **Configure app.json:**
```json
{
  "expo": {
    "android": {
      "package": "ph.bukalert.citizen",
      "versionCode": 1
    }
  }
}
```

2. **Build APK/AAB:**
```bash
npx expo build:android
```

#### Step 2: Play Store Submission

1. **Create Play Store app:**
   - App name: BukAlert Citizen
   - Package name: ph.bukalert.citizen

2. **Prepare store listing:**
   - Feature graphic (1024x500)
   - Screenshots (various devices)
   - Short/long descriptions
   - Privacy policy URL

3. **Upload and publish:**
   - Upload AAB (Android App Bundle)
   - Set content rating
   - Submit for review

### Expo Application Services (EAS)

For easier deployments, consider using EAS:

```bash
# Install EAS CLI
npm install -g @expo/eas-cli

# Login
eas login

# Configure build
eas build:configure

# Build for both platforms
eas build --platform ios
eas build --platform android

# Submit to stores
eas submit --platform ios
eas submit --platform android
```

## Supabase Configuration

### Custom Domain (Optional)

1. **Add custom domain in Supabase:**
   - Dashboard → Settings → Custom Domains
   - Add `api.bukalert.ph`

2. **Configure DNS:**
   - **Type:** CNAME
   - **Name:** api
   - **Value:** Provided by Supabase
   - **TTL:** 300

### Database Optimization

1. **Enable Row Level Security** (already configured in schema)

2. **Set up database indexes:**
```sql
-- Performance indexes (already in schema.sql)
CREATE INDEX idx_call_logs_start_time ON call_logs(start_time);
CREATE INDEX idx_push_tokens_user_id ON push_tokens(user_id);
```

3. **Configure backup:**
   - Daily automated backups
   - Point-in-time recovery

## Environment Variables

### Admin Dashboard (.env)

```bash
# Supabase
REACT_APP_SUPABASE_URL=https://your-project.supabase.co
REACT_APP_SUPABASE_ANON_KEY=your-anon-key

# Firebase (Push Notifications)
REACT_APP_FIREBASE_API_KEY=your-api-key
REACT_APP_FIREBASE_AUTH_DOMAIN=bukalert.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=bukalert
REACT_APP_FIREBASE_STORAGE_BUCKET=bukalert.appspot.com
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
REACT_APP_FIREBASE_APP_ID=your-app-id
REACT_APP_FIREBASE_VAPID_KEY=your-vapid-key

# App Configuration
REACT_APP_APP_NAME=BukAlert Admin Dashboard
REACT_APP_VERSION=1.0.0
REACT_APP_ENVIRONMENT=production
```

### Mobile App (app.config.js or .env)

```javascript
// app.config.js
export default {
  expo: {
    extra: {
      supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
      supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
      googleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
      firebaseApiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    }
  }
};
```

## Domain Configuration

### DNS Setup

```
# Primary Domain: bukalert.ph
├── admin.bukalert.ph (Vercel) → Admin Dashboard
├── api.bukalert.ph (Supabase) → Backend API
└── app.bukalert.ph (Optional) → App download page
```

### SSL Certificates

- **Vercel**: Automatic SSL certificates
- **Supabase**: Automatic SSL certificates
- **Custom domains**: Managed by respective providers

## Monitoring & Analytics

### Vercel Analytics

1. **Enable analytics:**
```bash
vercel analytics enable
```

2. **Monitor performance:**
   - Response times
   - Error rates
   - User sessions

### Supabase Monitoring

1. **Database metrics:**
   - Query performance
   - Connection counts
   - Storage usage

2. **API monitoring:**
   - Request rates
   - Error rates
   - Response times

### Firebase Analytics

1. **App performance:**
   - Crash reports
   - User engagement
   - Notification delivery

## Rollback Procedures

### Vercel Rollback

```bash
# List deployments
vercel ls

# Rollback to previous deployment
vercel rollback [deployment-id]
```

### App Store Rollback

1. **iOS:** Submit new version with fixes
2. **Android:** Use Play Console to rollback or submit update

### Database Rollback

```sql
-- Use Supabase point-in-time recovery
-- Or restore from backup
```

## Troubleshooting

### Common Issues

#### Vercel Deployment
```bash
# Check build logs
vercel logs

# Clear cache
vercel rm admin-dashboard

# Rebuild
npm run build && npm run deploy
```

#### Mobile App Issues
```bash
# Clear Expo cache
npx expo r -c

# Check Expo status
npx expo diagnostics

# Rebuild native code
npx expo run:ios
npx expo run:android
```

#### Push Notification Issues
- Check Firebase Console for errors
- Verify FCM server key in Supabase
- Test notifications with Firebase tools

#### Supabase Issues
- Check Edge Function logs
- Verify RLS policies
- Monitor database performance

### Performance Optimization

#### Vercel
- Enable compression
- Optimize images
- Use CDN for static assets

#### Mobile App
- Code splitting
- Image optimization
- Bundle size monitoring

#### Database
- Query optimization
- Connection pooling
- Index maintenance

## Post-Deployment Checklist

### Admin Dashboard
- [ ] Domain configured and SSL working
- [ ] Environment variables set
- [ ] Authentication working
- [ ] All features functional
- [ ] Performance acceptable

### Mobile App
- [ ] iOS app approved and published
- [ ] Android app published
- [ ] Push notifications working
- [ ] In-app purchases configured (if any)

### Backend
- [ ] Supabase configured
- [ ] Database migrated
- [ ] Edge functions deployed
- [ ] Monitoring enabled

### Security
- [ ] SSL certificates valid
- [ ] API keys secured
- [ ] Authentication working
- [ ] Data encryption enabled

## Maintenance

### Regular Tasks
- **Weekly:** Check error logs
- **Monthly:** Update dependencies
- **Quarterly:** Security audit
- **Annually:** Renew certificates

### Monitoring Alerts
- Set up alerts for:
  - High error rates
  - Performance degradation
  - Security incidents
  - Storage limits

---

## Support

For deployment issues:
1. Check logs in respective platforms
2. Review error messages
3. Consult platform documentation
4. Contact support if needed

## Success Metrics

Track these KPIs post-deployment:
- **User acquisition rate**
- **App crash rate** (<1%)
- **API response time** (<500ms)
- **Notification delivery rate** (>95%)
- **User engagement** (session duration, feature usage)

🎉 **Congratulations! BukAlert is now deployed and ready to help citizens connect with emergency services!**
