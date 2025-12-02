// Notification service for BukAlert
import { supabase } from '../mobile-app/supabase';

export interface NotificationPayload {
  title: string;
  body: string;
  data?: {
    callId?: string;
    callerId?: string;
    teamId?: string;
    type?: 'emergency_call' | 'call_accepted' | 'call_ended' | 'system_alert';
    [key: string]: any;
  };
}

export interface PushToken {
  id: string;
  user_id: string;
  token: string;
  platform: 'ios' | 'android' | 'web';
  created_at: string;
  updated_at: string;
}

// Database operations for push tokens
export const savePushToken = async (
  userId: string,
  token: string,
  platform: 'ios' | 'android' | 'web'
): Promise<void> => {
  try {
    // Check if token already exists
    const { data: existingToken } = await supabase
      .from('push_tokens')
      .select('id')
      .eq('user_id', userId)
      .eq('token', token)
      .single();

    if (existingToken) {
      // Update existing token
      await supabase
        .from('push_tokens')
        .update({
          updated_at: new Date().toISOString()
        })
        .eq('id', existingToken.id);
    } else {
      // Insert new token
      await supabase
        .from('push_tokens')
        .insert({
          user_id: userId,
          token,
          platform
        });
    }
  } catch (error) {
    console.error('Error saving push token:', error);
  }
};

export const removePushToken = async (token: string): Promise<void> => {
  try {
    await supabase
      .from('push_tokens')
      .delete()
      .eq('token', token);
  } catch (error) {
    console.error('Error removing push token:', error);
  }
};

export const getPushTokensForUsers = async (userIds: string[]): Promise<PushToken[]> => {
  try {
    const { data, error } = await supabase
      .from('push_tokens')
      .select('*')
      .in('user_id', userIds);

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error getting push tokens:', error);
    return [];
  }
};

// Notification sending functions
export const sendEmergencyCallNotification = async (
  teamId: string,
  callId: string,
  callerInfo: any
): Promise<void> => {
  try {
    // Get all admin users for this team
    const { data: teamAdmins, error } = await supabase
      .from('profiles')
      .select('id')
      .eq('team_id', teamId)
      .eq('user_type', 'admin');

    if (error || !teamAdmins || teamAdmins.length === 0) {
      console.warn('No admin users found for team:', teamId);
      return;
    }

    const adminIds = teamAdmins.map(admin => admin.id);

    // Get push tokens for these admins
    const pushTokens = await getPushTokensForUsers(adminIds);

    if (pushTokens.length === 0) {
      console.warn('No push tokens found for admin users');
      return;
    }

    // Prepare notification payload
    const notificationPayload: NotificationPayload = {
      title: '🚨 Emergency Call Alert!',
      body: `New emergency call from ${callerInfo?.teamName || 'citizen'} - ${callerInfo?.emergencyType || 'Emergency'}`,
      data: {
        callId,
        callerId: callerInfo?.citizenId,
        teamId,
        type: 'emergency_call'
      }
    };

    // Send notifications via Supabase Edge Function (you'll need to create this)
    await sendPushNotifications(pushTokens, notificationPayload);

  } catch (error) {
    console.error('Error sending emergency call notification:', error);
  }
};

export const sendCallAcceptedNotification = async (
  callerId: string,
  callId: string,
  teamInfo: any
): Promise<void> => {
  try {
    const pushTokens = await getPushTokensForUsers([callerId]);

    if (pushTokens.length === 0) return;

    const notificationPayload: NotificationPayload = {
      title: '📞 Call Accepted',
      body: `Your emergency call has been accepted by ${teamInfo?.name || 'emergency team'}`,
      data: {
        callId,
        teamId: teamInfo?.id,
        type: 'call_accepted'
      }
    };

    await sendPushNotifications(pushTokens, notificationPayload);
  } catch (error) {
    console.error('Error sending call accepted notification:', error);
  }
};

export const sendCallEndedNotification = async (
  callerId: string,
  callId: string,
  duration?: number
): Promise<void> => {
  try {
    const pushTokens = await getPushTokensForUsers([callerId]);

    if (pushTokens.length === 0) return;

    const durationText = duration ? ` (${Math.floor(duration / 60)}:${String(Math.round(duration % 60)).padStart(2, '0')})` : '';

    const notificationPayload: NotificationPayload = {
      title: '📞 Call Ended',
      body: `Your emergency call has ended${durationText}`,
      data: {
        callId,
        type: 'call_ended'
      }
    };

    await sendPushNotifications(pushTokens, notificationPayload);
  } catch (error) {
    console.error('Error sending call ended notification:', error);
  }
};

// Generic function to send push notifications via Supabase Edge Function
const sendPushNotifications = async (
  pushTokens: PushToken[],
  payload: NotificationPayload
): Promise<void> => {
  try {
    // Group tokens by platform
    const tokensByPlatform = pushTokens.reduce((acc, token) => {
      if (!acc[token.platform]) {
        acc[token.platform] = [];
      }
      acc[token.platform].push(token.token);
      return acc;
    }, {} as Record<string, string[]>);

    // Send to Supabase Edge Function for processing
    // You'll need to create this Edge Function in your Supabase project
    const { error } = await supabase.functions.invoke('send-push-notification', {
      body: {
        tokensByPlatform,
        payload
      }
    });

    if (error) {
      console.error('Error sending push notifications:', error);
    }
  } catch (error) {
    console.error('Error in sendPushNotifications:', error);
  }
};

// System notification for admins
export const sendSystemNotification = async (
  adminIds: string[],
  title: string,
  message: string,
  data?: any
): Promise<void> => {
  try {
    const pushTokens = await getPushTokensForUsers(adminIds);

    if (pushTokens.length === 0) return;

    const notificationPayload: NotificationPayload = {
      title: `🔔 ${title}`,
      body: message,
      data: {
        type: 'system_alert',
        ...data
      }
    };

    await sendPushNotifications(pushTokens, notificationPayload);
  } catch (error) {
    console.error('Error sending system notification:', error);
  }
};
