# BukAlert - Emergency Video Call System

A comprehensive emergency video call application connecting citizens with emergency teams in Bukidnon province, Philippines.

## Overview

BukAlert enables citizens to initiate video calls to emergency teams (Police, Fire, Rescue) through a mobile app, while providing admins with a dashboard to manage calls and monitor incidents.

## Features

### Citizen Mobile App
- User registration and authentication
- Interactive map showing Bukidnon province with emergency team locations
- Video calling to emergency teams
- Call history tracking
- Location bookmarking

### Admin Dashboard
- Admin registration and authentication
- Real-time call monitoring
- Call logs and history
- User management
- Emergency team management
- Monthly incident reports

## Technology Stack

### Frontend
- **Mobile App**: React Native with Expo
- **Admin Dashboard**: React with TypeScript

### Backend
- **Database**: PostgreSQL (via Neon)
- **Authentication**: Supabase Auth
- **Realtime**: Supabase Realtime
- **API**: Supabase

### External Services
- **Maps**: Google Maps API
- **Video Calling**: WebRTC
- **Hosting**: Vercel (Frontend), Supabase (Backend)

## Project Structure

```
bukalert/
├── mobile-app/           # React Native citizen app
│   ├── screens/         # App screens
│   ├── components/      # Reusable components
│   ├── hooks/          # Custom hooks
│   └── config.ts       # Configuration
├── admin-dashboard/     # React admin dashboard
│   ├── src/
│   │   ├── screens/    # Dashboard screens
│   │   ├── components/ # Reusable components
│   │   └── config.ts   # Configuration
├── database/           # Database schema and migrations
└── shared/             # Shared utilities (future use)
```

## Setup Instructions

### Prerequisites

1. **Node.js** (v16 or higher)
2. **Expo CLI** for mobile development
3. **Supabase Account** for backend services
4. **Google Cloud Console** account for Maps API
5. **Neon Database** account (or use Supabase's PostgreSQL)

### 1. Supabase Setup

1. Create a new Supabase project at https://supabase.com
2. Go to Settings > API to get your project URL and anon key
3. Go to the SQL Editor and run the schema from `database/schema.sql`

### 2. Google Maps API Setup

1. Go to Google Cloud Console (https://console.cloud.google.com)
2. Create a new project or select existing one
3. Enable the Maps SDK for Android, Maps SDK for iOS, and Geocoding API
4. Create API credentials (API Key)
5. Restrict the API key to your app's package name/bundle ID

### 3. Mobile App Setup

```bash
cd mobile-app

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Edit .env with your credentials
# EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
# EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
# EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key

# Start development server
npm start
```

### 4. Admin Dashboard Setup

```bash
cd admin-dashboard

# Install dependencies
npm install

# Create environment file
# Edit the config.ts file with your credentials
# REACT_APP_SUPABASE_URL=your_supabase_url
# REACT_APP_SUPABASE_ANON_KEY=your_supabase_anon_key

# Start development server
npm start
```

### 5. Environment Variables

#### Mobile App (.env)
```
EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
EXPO_PUBLIC_SIGNALING_SERVER_URL=your_signaling_server_url
```

#### Admin Dashboard (config.ts)
```typescript
export const config = {
  supabase: {
    url: 'your_supabase_project_url',
    anonKey: 'your_supabase_anon_key',
  },
  signaling: {
    serverUrl: 'your_signaling_server_url',
  },
};
```

## Database Schema

The application uses the following main tables:

- `profiles` - User profiles (citizens and admins)
- `emergency_teams` - Emergency team information
- `call_logs` - Video call records
- `bookmarks` - Citizen location bookmarks
- `reports` - Monthly incident reports

See `database/schema.sql` for the complete schema.

## API Reference

### Authentication
- `registerUser(data)` - Register new user
- `loginUser(data)` - Login user
- `logoutUser()` - Logout current user
- `getCurrentUser()` - Get current user info

### Emergency Teams
- `GET /emergency_teams` - Get all emergency teams
- `POST /emergency_teams` - Create new team (admin only)

### Call Logs
- `GET /call_logs` - Get call history
- `POST /call_logs` - Create new call log

### Bookmarks
- `GET /bookmarks` - Get user bookmarks
- `POST /bookmarks` - Create new bookmark

## Deployment

### Mobile App
```bash
# Build for production
expo build:android
expo build:ios
```

### Admin Dashboard
```bash
# Build for production
npm run build

# Deploy to Vercel
vercel --prod
```

## Development

### Running Tests
```bash
# Mobile app
cd mobile-app && npm test

# Admin dashboard
cd admin-dashboard && npm test
```

### Code Quality
- ESLint for code linting
- Prettier for code formatting
- TypeScript for type safety

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support, please contact the development team or create an issue in the repository.

## Roadmap

- [ ] Push notifications for call alerts
- [ ] Offline map support
- [ ] Multi-language support
- [ ] Advanced analytics dashboard
- [ ] Integration with emergency dispatch systems
