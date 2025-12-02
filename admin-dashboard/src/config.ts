// Configuration for BukAlert Admin Dashboard
export const config = {
  supabase: {
    url: process.env.REACT_APP_SUPABASE_URL || 'https://bhhjjstrsdwkzehookld.supabase.co',
    anonKey: process.env.REACT_APP_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJoaGpqc3Ryc2R3a3plaG9va2xkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ2Mzk3NTYsImV4cCI6MjA4MDIxNTc1Nn0.iowBk6cvMcqyZKRNULbgvA3bLL-yNplxdKfjLsoMaWo',
  },
  signaling: {
    serverUrl: process.env.REACT_APP_SIGNALING_SERVER_URL || 'your_signaling_server_url',
  },
};
