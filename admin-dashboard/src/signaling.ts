// Signaling service using Supabase Realtime
import { SignalingMessage } from './webrtc';

// This will be passed as a parameter to avoid import issues
interface SupabaseClient {
  channel: (name: string, config?: any) => any;
  removeChannel: (channel: any) => void;
}

export class SignalingService {
  private channel: any = null;
  private supabaseClient: SupabaseClient;
  private currentUserId: string;
  private onMessageReceived: (message: SignalingMessage) => void;

  constructor(
    supabaseClient: SupabaseClient,
    currentUserId: string,
    onMessageReceived: (message: SignalingMessage) => void
  ) {
    this.supabaseClient = supabaseClient;
    this.currentUserId = currentUserId;
    this.onMessageReceived = onMessageReceived;
    this.initializeChannel();
  }

  private initializeChannel() {
    // Create a unique channel for signaling
    this.channel = this.supabaseClient.channel(`webrtc-signaling-${this.currentUserId}`, {
      config: {
        broadcast: { self: true },
        presence: { key: this.currentUserId }
      }
    });

    this.channel
      .on('broadcast', { event: 'signaling' }, ({ payload }: { payload: SignalingMessage }) => {
        // Only process messages intended for this user
        if (payload.to === this.currentUserId || payload.to === 'all') {
          this.onMessageReceived(payload);
        }
      })
      .subscribe();
  }

  async sendMessage(message: SignalingMessage): Promise<void> {
    try {
      await this.channel.send({
        type: 'broadcast',
        event: 'signaling',
        payload: message
      });
    } catch (error) {
      console.error('Error sending signaling message:', error);
      throw error;
    }
  }

  // Specific methods for call management
  async initiateCall(toUserId: string, callId: string, callerInfo: any): Promise<void> {
    await this.sendMessage({
      type: 'call-request',
      from: this.currentUserId,
      to: toUserId,
      data: callerInfo,
      callId
    });
  }

  async acceptCall(fromUserId: string, callId: string): Promise<void> {
    await this.sendMessage({
      type: 'call-accepted',
      from: this.currentUserId,
      to: fromUserId,
      callId
    });
  }

  async rejectCall(fromUserId: string, callId: string): Promise<void> {
    await this.sendMessage({
      type: 'call-rejected',
      from: this.currentUserId,
      to: fromUserId,
      callId
    });
  }

  async endCall(remoteUserId: string, callId: string): Promise<void> {
    await this.sendMessage({
      type: 'call-ended',
      from: this.currentUserId,
      to: remoteUserId,
      callId
    });
  }

  // Cleanup
  disconnect(): void {
    if (this.channel) {
      this.supabaseClient.removeChannel(this.channel);
      this.channel = null;
    }
  }
}

// Factory function to create signaling service
export const createSignalingService = (
  supabaseClient: SupabaseClient,
  currentUserId: string,
  onMessageReceived: (message: SignalingMessage) => void
): SignalingService => {
  return new SignalingService(supabaseClient, currentUserId, onMessageReceived);
};
