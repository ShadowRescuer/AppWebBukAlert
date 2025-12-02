import { supabase } from './supabase';
import { UserProfile } from './supabase';

export interface AuthUser {
  id: string;
  email: string;
  profile?: UserProfile;
}

export interface RegisterData {
  email: string;
  password: string;
  confirmPassword: string;
  fullName: string;
  userType: 'citizen' | 'admin';
  teamId?: string;
}

export interface LoginData {
  email: string;
  password: string;
}

// Register a new user
export const registerUser = async (data: RegisterData): Promise<AuthUser> => {
  const { email, password, fullName, userType, teamId } = data;

  // Create auth user
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
  });

  if (authError) throw authError;
  if (!authData.user) throw new Error('Registration failed');

  // Create profile
  const { error: profileError } = await supabase
    .from('profiles')
    .insert({
      id: authData.user.id,
      full_name: fullName,
      email,
      user_type: userType,
      team_id: teamId,
    });

  if (profileError) throw profileError;

  return {
    id: authData.user.id,
    email: authData.user.email!,
  };
};

// Login user
export const loginUser = async (data: LoginData): Promise<AuthUser> => {
  const { email, password } = data;

  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (authError) throw authError;
  if (!authData.user) throw new Error('Login failed');

  // Get user profile
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authData.user.id)
    .single();

  if (profileError) throw profileError;

  return {
    id: authData.user.id,
    email: authData.user.email!,
    profile,
  };
};

// Logout user
export const logoutUser = async (): Promise<void> => {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
};

// Get current user
export const getCurrentUser = async (): Promise<AuthUser | null> => {
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) return null;

  // Get user profile
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (profileError) return null;

  return {
    id: user.id,
    email: user.email!,
    profile,
  };
};

// Listen to auth state changes
export const onAuthStateChange = (
  callback: (user: AuthUser | null) => void
) => {
  return supabase.auth.onAuthStateChange(async (event, session) => {
    if (session?.user) {
      // Get user profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();

      callback({
        id: session.user.id,
        email: session.user.email!,
        profile: profile || undefined,
      });
    } else {
      callback(null);
    }
  });
};
