import React, { useState, useEffect, useRef } from 'react';
import { WebRTCHandler, SignalingMessage } from '../webrtc';
import { SignalingService } from '../signaling';
import { supabase } from '../supabase';
import { createSignalingService } from '../signaling';
import { sendCallAcceptedNotification, sendCallEndedNotification } from '../notifications';

interface VideoCallComponentProps {
  callId: string;
  callerId: string;
  callerInfo: any;
  onCallEnded: () => void;
}

const VideoCallComponent: React.FC<VideoCallComponentProps> = ({
  callId,
  callerId,
  callerInfo,
  onCallEnded
}) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isCallActive, setIsCallActive] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [callStatus, setCallStatus] = useState('Incoming call...');
  const [showAcceptReject, setShowAcceptReject] = useState(true);

  const webRTCHandlerRef = useRef<WebRTCHandler | null>(null);
  const signalingServiceRef = useRef<SignalingService | null>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const currentUserId = 'admin-user'; // This should come from auth context

  useEffect(() => {
    // Initialize signaling service for receiving calls
    signalingServiceRef.current = createSignalingService(
      supabase,
      currentUserId,
      handleIncomingSignalingMessage
    );

    return () => {
      cleanup();
    };
  }, []);

  const handleIncomingSignalingMessage = async (message: SignalingMessage) => {
    try {
      switch (message.type) {
        case 'call-request':
          // This is handled by the parent component to show incoming call UI
          break;

        case 'offer':
          setCallStatus('Receiving call...');
          setShowAcceptReject(false);
          await initializeWebRTC();
          await webRTCHandlerRef.current?.handleOffer(message.data, message.from, message.callId!);
          break;

        case 'answer':
          setCallStatus('Connecting...');
          await webRTCHandlerRef.current?.handleAnswer(message.data);
          break;

        case 'candidate':
          await webRTCHandlerRef.current?.handleIceCandidate(message.data);
          break;

        case 'call-ended':
          setCallStatus('Call ended by caller');
          await endCall();
          break;
      }
    } catch (error) {
      console.error('Error handling signaling message:', error);
    }
  };

  const initializeWebRTC = async () => {
    if (webRTCHandlerRef.current) return;

    webRTCHandlerRef.current = new WebRTCHandler(
      handleSignalingMessage,
      handleRemoteStream,
      handleConnectionStateChange
    );

    try {
      const localStream = await webRTCHandlerRef.current.initializeLocalStream();

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = localStream;
      }
    } catch (error) {
      console.error('Error initializing WebRTC:', error);
    }
  };

  const handleSignalingMessage = (message: SignalingMessage) => {
    signalingServiceRef.current?.sendMessage(message);
  };

  const handleRemoteStream = (stream: MediaStream) => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = stream;
    }
    setIsConnected(true);
    setIsCallActive(true);
    setCallStatus('Connected');
  };

  const handleConnectionStateChange = (state: RTCPeerConnectionState) => {
    switch (state) {
      case 'connected':
        setIsConnected(true);
        setCallStatus('Connected');
        break;
      case 'disconnected':
      case 'failed':
        setCallStatus('Connection lost');
        break;
      case 'closed':
        setCallStatus('Call ended');
        break;
    }
  };

  const acceptCall = async () => {
    setShowAcceptReject(false);
    setCallStatus('Accepting call...');

    await initializeWebRTC();
    await signalingServiceRef.current?.acceptCall(callerId, callId);

    // Send notification to caller that call was accepted
    try {
      await sendCallAcceptedNotification(callerId, callId, {
        name: 'Emergency Team', // You might want to get the actual team name
        id: 'team-id' // You might want to get the actual team id
      });
    } catch (error) {
      console.error('Error sending call accepted notification:', error);
    }
  };

  const rejectCall = async () => {
    await signalingServiceRef.current?.rejectCall(callerId, callId);
    await updateCallLog('missed');
    onCallEnded();
  };

  const endCall = async () => {
    await signalingServiceRef.current?.endCall(callerId, callId);
    await updateCallLog('completed');

    // Send notification to caller that call has ended
    try {
      const callDuration = webRTCHandlerRef.current ? undefined : undefined; // You might want to calculate actual duration
      await sendCallEndedNotification(callerId, callId, callDuration);
    } catch (error) {
      console.error('Error sending call ended notification:', error);
    }

    cleanup();
    onCallEnded();
  };

  const updateCallLog = async (status: 'completed' | 'missed') => {
    try {
      const updateData: any = {
        status,
        end_time: new Date().toISOString()
      };

      if (status === 'completed' && webRTCHandlerRef.current) {
        // Calculate duration (simplified)
        const duration = Math.floor((Date.now() - new Date(callId.split('_')[1]).getTime()) / 1000);
        updateData.duration = duration;
      }

      await supabase
        .from('call_logs')
        .update(updateData)
        .eq('id', callId);
    } catch (error) {
      console.error('Error updating call log:', error);
    }
  };

  const cleanup = () => {
    if (webRTCHandlerRef.current) {
      webRTCHandlerRef.current.endCall();
      webRTCHandlerRef.current = null;
    }
    if (signalingServiceRef.current) {
      signalingServiceRef.current.disconnect();
      signalingServiceRef.current = null;
    }
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
  };

  const toggleVideo = () => {
    const enabled = webRTCHandlerRef.current?.toggleVideo();
    if (enabled !== undefined) {
      setIsVideoEnabled(enabled);
    }
  };

  const toggleAudio = () => {
    const enabled = webRTCHandlerRef.current?.toggleAudio();
    if (enabled !== undefined) {
      setIsAudioEnabled(enabled);
    }
  };

  return (
    <div className="video-call-container">
      <div className="video-call-header">
        <h3>Emergency Call from {callerInfo?.teamName || 'Citizen'}</h3>
        <div className="call-status">{callStatus}</div>
      </div>

      <div className="video-area">
        {/* Remote Video */}
        <div className="remote-video-container">
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="remote-video"
            style={{ display: isConnected ? 'block' : 'none' }}
          />
          {!isConnected && (
            <div className="video-placeholder">
              <div className="placeholder-content">
                <div className="emergency-icon">🚨</div>
                <h4>{callerInfo?.teamName || 'Emergency Call'}</h4>
                <p>{callerInfo?.emergencyType || 'Emergency'} Service</p>
              </div>
            </div>
          )}
        </div>

        {/* Local Video */}
        {webRTCHandlerRef.current && (
          <div className="local-video-container">
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="local-video"
            />
            {!isVideoEnabled && (
              <div className="video-disabled-overlay">
                <span>Video Off</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Call Controls */}
      <div className="call-controls">
        {showAcceptReject ? (
          <div className="accept-reject-controls">
            <button className="accept-call-btn" onClick={acceptCall}>
              📞 Accept Call
            </button>
            <button className="reject-call-btn" onClick={rejectCall}>
              ❌ Reject Call
            </button>
          </div>
        ) : (
          <div className="active-call-controls">
            <button
              className={`control-btn ${isVideoEnabled ? 'active' : 'inactive'}`}
              onClick={toggleVideo}
            >
              {isVideoEnabled ? '📹' : '📷'}
            </button>
            <button
              className={`control-btn ${isAudioEnabled ? 'active' : 'inactive'}`}
              onClick={toggleAudio}
            >
              {isAudioEnabled ? '🎤' : '🔇'}
            </button>
            <button className="end-call-btn" onClick={endCall}>
              📞 End Call
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default VideoCallComponent;
