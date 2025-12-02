-- BukAlert Database Schema

-- Enable Row Level Security
ALTER DATABASE postgres SET "app.jwt_secret" TO 'your-jwt-secret';

-- Create custom types
CREATE TYPE user_type AS ENUM ('citizen', 'admin');
CREATE TYPE team_type AS ENUM ('police', 'rescue', 'fire');
CREATE TYPE call_status AS ENUM ('ongoing', 'completed', 'missed');

-- Profiles table (extends auth.users)
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  user_type user_type NOT NULL DEFAULT 'citizen',
  team_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Emergency teams table
CREATE TABLE emergency_teams (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  type team_type NOT NULL,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  hotline TEXT NOT NULL,
  address TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Add foreign key constraint for team_id in profiles
ALTER TABLE profiles ADD CONSTRAINT fk_profiles_team_id
FOREIGN KEY (team_id) REFERENCES emergency_teams(id) ON DELETE SET NULL;

-- Call logs table
CREATE TABLE call_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  citizen_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  team_id UUID REFERENCES emergency_teams(id) ON DELETE CASCADE NOT NULL,
  start_time TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  end_time TIMESTAMP WITH TIME ZONE,
  duration INTEGER, -- in seconds
  status call_status DEFAULT 'ongoing' NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Bookmarks table
CREATE TABLE bookmarks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  citizen_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Reports table
CREATE TABLE reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  team_id UUID REFERENCES emergency_teams(id) ON DELETE CASCADE NOT NULL,
  month TEXT NOT NULL, -- Format: '2024-01'
  year INTEGER NOT NULL,
  total_calls INTEGER DEFAULT 0 NOT NULL,
  completed_calls INTEGER DEFAULT 0 NOT NULL,
  missed_calls INTEGER DEFAULT 0 NOT NULL,
  average_duration DECIMAL(10, 2) DEFAULT 0 NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  UNIQUE(team_id, month, year)
);

-- Push tokens table for FCM notifications
CREATE TABLE push_tokens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  token TEXT NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('ios', 'android', 'web')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  UNIQUE(user_id, token)
);

-- Create indexes for better performance
CREATE INDEX idx_profiles_user_type ON profiles(user_type);
CREATE INDEX idx_profiles_team_id ON profiles(team_id);
CREATE INDEX idx_call_logs_citizen_id ON call_logs(citizen_id);
CREATE INDEX idx_call_logs_team_id ON call_logs(team_id);
CREATE INDEX idx_call_logs_status ON call_logs(status);
CREATE INDEX idx_call_logs_start_time ON call_logs(start_time);
CREATE INDEX idx_bookmarks_citizen_id ON bookmarks(citizen_id);
CREATE INDEX idx_reports_team_id ON reports(team_id);
CREATE INDEX idx_reports_month_year ON reports(month, year);
CREATE INDEX idx_push_tokens_user_id ON push_tokens(user_id);
CREATE INDEX idx_push_tokens_platform ON push_tokens(platform);

-- Row Level Security Policies

-- Profiles policies
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Users can read their own profile
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Admins can view all profiles
CREATE POLICY "Admins can view all profiles" ON profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND user_type = 'admin'
    )
  );

-- Emergency teams policies (public read access for citizens)
ALTER TABLE emergency_teams ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view emergency teams" ON emergency_teams
  FOR SELECT USING (true);

-- Only admins can modify emergency teams
CREATE POLICY "Admins can manage emergency teams" ON emergency_teams
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND user_type = 'admin'
    )
  );

-- Call logs policies
ALTER TABLE call_logs ENABLE ROW LEVEL SECURITY;

-- Citizens can view their own call logs
CREATE POLICY "Citizens can view own call logs" ON call_logs
  FOR SELECT USING (auth.uid() = citizen_id);

-- Admins can view all call logs
CREATE POLICY "Admins can view all call logs" ON call_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND user_type = 'admin'
    )
  );

-- Citizens can create call logs
CREATE POLICY "Citizens can create call logs" ON call_logs
  FOR INSERT WITH CHECK (auth.uid() = citizen_id);

-- Admins can update call logs
CREATE POLICY "Admins can update call logs" ON call_logs
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND user_type = 'admin'
    )
  );

-- Bookmarks policies
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;

-- Citizens can manage their own bookmarks
CREATE POLICY "Citizens can manage own bookmarks" ON bookmarks
  FOR ALL USING (auth.uid() = citizen_id);

-- Reports policies
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

-- Only admins can view reports
CREATE POLICY "Admins can view reports" ON reports
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND user_type = 'admin'
    )
  );

-- Only admins can manage reports
CREATE POLICY "Admins can manage reports" ON reports
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND user_type = 'admin'
    )
  );

-- Push tokens policies
ALTER TABLE push_tokens ENABLE ROW LEVEL SECURITY;

-- Users can manage their own push tokens
CREATE POLICY "Users can manage own push tokens" ON push_tokens
  FOR ALL USING (auth.uid() = user_id);

-- Admins can view all push tokens
CREATE POLICY "Admins can view all push tokens" ON push_tokens
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND user_type = 'admin'
    )
  );

-- Functions

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = TIMEZONE('utc'::text, NOW());
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger to automatically update updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to calculate call duration
CREATE OR REPLACE FUNCTION calculate_call_duration()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.end_time IS NOT NULL AND OLD.end_time IS NULL THEN
    NEW.duration = EXTRACT(EPOCH FROM (NEW.end_time - NEW.start_time));
  END IF;
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger to calculate duration when call ends
CREATE TRIGGER calculate_call_duration_trigger BEFORE UPDATE ON call_logs
  FOR EACH ROW EXECUTE FUNCTION calculate_call_duration();

-- Function to generate monthly reports
CREATE OR REPLACE FUNCTION generate_monthly_report(target_team_id UUID, target_month TEXT, target_year INTEGER)
RETURNS VOID AS $$
DECLARE
  total_calls_count INTEGER;
  completed_calls_count INTEGER;
  missed_calls_count INTEGER;
  avg_duration DECIMAL(10, 2);
BEGIN
  -- Calculate statistics
  SELECT
    COUNT(*),
    COUNT(CASE WHEN status = 'completed' THEN 1 END),
    COUNT(CASE WHEN status = 'missed' THEN 1 END),
    COALESCE(AVG(duration), 0)
  INTO total_calls_count, completed_calls_count, missed_calls_count, avg_duration
  FROM call_logs
  WHERE team_id = target_team_id
    AND DATE_TRUNC('month', start_time) = TO_DATE(target_month || '-01', 'YYYY-MM-DD');

  -- Insert or update report
  INSERT INTO reports (team_id, month, year, total_calls, completed_calls, missed_calls, average_duration)
  VALUES (target_team_id, target_month, target_year, total_calls_count, completed_calls_count, missed_calls_count, avg_duration)
  ON CONFLICT (team_id, month, year)
  DO UPDATE SET
    total_calls = EXCLUDED.total_calls,
    completed_calls = EXCLUDED.completed_calls,
    missed_calls = EXCLUDED.missed_calls,
    average_duration = EXCLUDED.average_duration;
END;
$$ language 'plpgsql';

-- Insert sample emergency teams data for Bukidnon
INSERT INTO emergency_teams (name, type, latitude, longitude, hotline, address) VALUES
('Malaybalay City Police Station', 'police', 8.1576, 125.1278, '+63-88-813-1234', 'Malaybalay City, Bukidnon'),
('Valencia City Fire Station', 'fire', 7.9064, 125.0942, '+63-88-828-5678', 'Valencia City, Bukidnon'),
('Bukidnon Provincial Rescue', 'rescue', 7.9048, 125.0892, '+63-88-221-9012', 'Maramag, Bukidnon'),
('Manolo Fortich Police Station', 'police', 8.3697, 124.8647, '+63-88-813-3456', 'Manolo Fortich, Bukidnon'),
('Sumilao Fire Station', 'fire', 8.2878, 124.9472, '+63-88-828-7890', 'Sumilao, Bukidnon'),
('Kibawe Rescue Team', 'rescue', 7.5697, 124.9872, '+63-88-221-3456', 'Kibawe, Bukidnon');
