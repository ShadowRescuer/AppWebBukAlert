import React, { useState, useEffect } from 'react';
import './App.css';
import { getCurrentUser, onAuthStateChange, AuthUser } from './auth';
import LoginScreen from './screens/LoginScreen';
import RegisterScreen from './screens/RegisterScreen';
import Dashboard from './screens/Dashboard';
import { requestWebNotificationPermission, onWebMessageListener, saveWebPushToken } from './firebase';

type ScreenType = 'login' | 'register' | 'dashboard';

function App() {
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('login');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for existing session
    const initializeAuth = async () => {
      try {
        const currentUser = await getCurrentUser();
        if (currentUser) {
          setUser(currentUser);
          setCurrentScreen('dashboard');

          // Initialize push notifications for logged-in admin
          initializeNotifications(currentUser.id);
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();

    // Listen for auth state changes
    const { data: { subscription } } = onAuthStateChange((user) => {
      setUser(user);
      setCurrentScreen(user ? 'dashboard' : 'login');
      setLoading(false);

      // Initialize notifications when user logs in
      if (user) {
        initializeNotifications(user.id);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const initializeNotifications = async (userId: string) => {
    try {
      // Request notification permission and get token
      const token = await requestWebNotificationPermission();

      if (token) {
        // Save token to database
        await saveWebPushToken(userId, token);
        console.log('Web push notifications enabled');

        // Listen for foreground messages
        onWebMessageListener().then((payload: any) => {
          if (payload) {
            // Handle foreground notification
            showNotification(payload);
          }
        });
      }
    } catch (error) {
      console.error('Error initializing notifications:', error);
    }
  };

  const showNotification = (payload: any) => {
    // Show in-app notification or alert
    if (payload.notification) {
      alert(`${payload.notification.title}\n${payload.notification.body}`);
    }
  };

  const handleLogin = (userData: AuthUser) => {
    setUser(userData);
    setCurrentScreen('dashboard');
  };

  const handleRegister = (userData: AuthUser) => {
    setUser(userData);
    setCurrentScreen('dashboard');
  };

  const handleLogout = () => {
    setUser(null);
    setCurrentScreen('login');
  };

  if (loading) {
    return (
      <div className="App">
        <div className="loading">
          <h2>Loading...</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      {currentScreen === 'login' && (
        <LoginScreen
          onLogin={handleLogin}
          onNavigateToRegister={() => setCurrentScreen('register')}
        />
      )}
      {currentScreen === 'register' && (
        <RegisterScreen
          onRegister={handleRegister}
          onNavigateToLogin={() => setCurrentScreen('login')}
        />
      )}
      {currentScreen === 'dashboard' && user && (
        <Dashboard user={user} onLogout={handleLogout} />
      )}
    </div>
  );
}

export default App;
