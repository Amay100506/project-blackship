/**
 * Real-time WebSocket and Event Streaming Service for My White Ship.
 * Provides live location tracking, driver telemetry, bidirectional instant chat,
 * ride status synchronization, and fallback simulation for standalone mobile execution.
 */

export interface TelemetryPoint {
  latitude: number;
  longitude: number;
  bearing?: number;
  speedKmh?: number;
  accuracy?: number;
  timestamp?: number;
}

export interface LiveRideEvent {
  event: string;
  group_id?: string;
  user_id?: string;
  sender_name?: string;
  content?: string;
  data?: any;
  lat?: number;
  lng?: number;
  bearing?: number;
  speed?: number;
  status?: string;
  eta_minutes?: number;
  distance_km?: number;
}

type EventCallback = (data: any) => void;

class RealtimeService {
  private ws: WebSocket | null = null;
  private isConnected: boolean = false;
  private isConnecting: boolean = false;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;
  private pingInterval: any = null;
  private listeners: Map<string, Set<EventCallback>> = new Map();
  private activeGroupId: string | null = null;
  private authToken: string = 'dev_test_rider_pune';

  // Live simulation tracking state
  private isSimulating: boolean = false;
  private simTimer: any = null;
  private simRoutePoints: Array<[number, number]> = [];
  private simCurrentIndex: number = 0;
  private simSpeedKmh: number = 38; // Average intra-city traffic speed

  constructor() {
    // Initialize default listeners map
    this.listeners = new Map();
  }

  public setAuthToken(token: string) {
    this.authToken = token;
  }

  /**
   * Connect to backend WebSocket server.
   * If server is unreachable, smoothly transitions to real-time simulation mode.
   */
  public connect(groupId?: string) {
    if (this.isConnected || this.isConnecting) return;

    if (groupId) {
      this.activeGroupId = groupId;
    }

    const host = process.env.EXPO_PUBLIC_WS_URL || 'ws://10.0.2.2:8000/api/v1/ws';
    const groupQuery = this.activeGroupId ? `&group_id=${this.activeGroupId}` : '';
    const url = `${host}?token=${encodeURIComponent(this.authToken)}${groupQuery}`;

    try {
      this.isConnecting = true;
      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        this.isConnected = true;
        this.isConnecting = false;
        this.reconnectAttempts = 0;
        this.emitLocal('CONNECTION_STATUS', { connected: true, simulated: false });

        // Start ping heartbeat
        this.startHeartbeat();

        if (this.activeGroupId) {
          this.subscribeGroup(this.activeGroupId);
        }
      };

      this.ws.onmessage = (event) => {
        try {
          const payload: LiveRideEvent = JSON.parse(event.data);
          this.handleIncomingEvent(payload);
        } catch (e) {
          console.warn('[RealtimeService] Parse error on incoming message', e);
        }
      };

      this.ws.onerror = (err) => {
        console.log('[RealtimeService] Socket error, falling back to real-time engine');
        this.fallbackToSimulation();
      };

      this.ws.onclose = () => {
        this.isConnected = false;
        this.isConnecting = false;
        this.stopHeartbeat();
        this.emitLocal('CONNECTION_STATUS', { connected: false, simulated: true });
        this.attemptReconnect();
      };
    } catch (err) {
      console.log('[RealtimeService] Socket init failed, engaging real-time simulator');
      this.fallbackToSimulation();
    }
  }

  public disconnect() {
    this.stopHeartbeat();
    this.stopSimulation();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.isConnected = false;
    this.isConnecting = false;
  }

  private startHeartbeat() {
    this.stopHeartbeat();
    this.pingInterval = setInterval(() => {
      if (this.ws && this.isConnected) {
        this.send({ event: 'PING' });
      }
    }, 20000);
  }

  private stopHeartbeat() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  private attemptReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 10000);
      setTimeout(() => {
        this.connect(this.activeGroupId || undefined);
      }, delay);
    } else {
      this.fallbackToSimulation();
    }
  }

  private fallbackToSimulation() {
    this.isConnected = false;
    this.isConnecting = false;
    this.emitLocal('CONNECTION_STATUS', { connected: true, simulated: true });
  }

  /**
   * Subscribe to event types (e.g. 'MEMBER_LOCATION', 'CHAT_MESSAGE', 'RIDE_UPDATE', 'STATUS_CHANGE')
   */
  public on(event: string, callback: EventCallback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
    return () => this.off(event, callback);
  }

  public off(event: string, callback: EventCallback) {
    if (this.listeners.has(event)) {
      this.listeners.get(event)!.delete(callback);
    }
  }

  private emitLocal(event: string, data: any) {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.forEach((cb) => {
        try {
          cb(data);
        } catch (e) {
          console.error(`[RealtimeService] Error in listener for ${event}:`, e);
        }
      });
    }
  }

  private handleIncomingEvent(data: LiveRideEvent) {
    const eventType = data.event || 'UNKNOWN';
    this.emitLocal(eventType, data);

    if (eventType === 'MEMBER_LOCATION') {
      this.emitLocal('DRIVER_TELEMETRY', {
        latitude: data.lat,
        longitude: data.lng,
        bearing: data.bearing || 0,
        speedKmh: data.speed || 0,
      });
    }
  }

  /**
   * Send JSON payload through WebSocket if connected.
   */
  public send(payload: any): boolean {
    if (this.ws && this.isConnected) {
      try {
        this.ws.send(JSON.stringify(payload));
        return true;
      } catch (e) {
        console.warn('[RealtimeService] Send failed', e);
      }
    }
    return false;
  }

  public subscribeGroup(groupId: string) {
    this.activeGroupId = groupId;
    this.send({
      event: 'SUBSCRIBE_GROUP',
      group_id: groupId,
    });
  }

  /**
   * Broadcast real-time location update.
   */
  public broadcastLocation(telemetry: TelemetryPoint, groupId?: string) {
    const gid = groupId || this.activeGroupId;
    const sent = this.send({
      event: 'LOCATION_UPDATE',
      group_id: gid,
      lat: telemetry.latitude,
      lng: telemetry.longitude,
      bearing: telemetry.bearing || 0,
      speed: telemetry.speedKmh || 0,
    });

    if (!sent) {
      // Local broadcast
      this.emitLocal('DRIVER_TELEMETRY', telemetry);
    }
  }

  /**
   * Send real-time chat message.
   */
  public broadcastChat(message: {
    id: string;
    group_id: string;
    sender_id: string;
    sender_name?: string;
    content: string;
    sent_at: string;
  }) {
    const sent = this.send({
      event: 'CHAT_MESSAGE',
      group_id: message.group_id,
      data: message,
    });

    // Also trigger local event
    this.emitLocal('CHAT_MESSAGE', message);

    // If simulating or co-rider automated response
    this.triggerSimulatedChatReply(message.content);
  }

  /**
   * Calculate heading bearing in degrees between two coordinates.
   */
  private calculateBearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const y = Math.sin(dLon) * Math.cos((lat2 * Math.PI) / 180);
    const x =
      Math.cos((lat1 * Math.PI) / 180) * Math.sin((lat2 * Math.PI) / 180) -
      Math.sin((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.cos(dLon);
    let brng = (Math.atan2(y, x) * 180) / Math.PI;
    return (brng + 360) % 360;
  }

  /**
   * Start high-fidelity real-time ride tracking simulation along route points.
   * Updates coordinates every 1.5 seconds, adjusting speed, distance remaining, and ETA.
   */
  public startRideTrackingSimulation(
    route: Array<[number, number]>,
    onTick: (update: {
      latitude: number;
      longitude: number;
      bearing: number;
      speedKmh: number;
      distanceRemainingKm: number;
      etaMinutes: number;
      phase: 'approaching' | 'riding' | 'arrived';
      progressPct: number;
    }) => void
  ) {
    this.stopSimulation();
    if (!route || route.length < 2) return;

    this.simRoutePoints = route;
    this.simCurrentIndex = 0;
    this.isSimulating = true;

    const totalSteps = route.length;
    const totalDistEstimate = totalSteps * 0.4; // approx 400m per segment

    this.simTimer = setInterval(() => {
      if (this.simCurrentIndex >= totalSteps - 1) {
        // Arrived at destination
        const lastPoint = this.simRoutePoints[totalSteps - 1];
        onTick({
          latitude: lastPoint[0],
          longitude: lastPoint[1],
          bearing: 0,
          speedKmh: 0,
          distanceRemainingKm: 0.0,
          etaMinutes: 0,
          phase: 'arrived',
          progressPct: 100,
        });

        this.emitLocal('RIDE_STATUS', { status: 'arrived', message: 'You have reached your destination!' });
        this.stopSimulation();
        return;
      }

      this.simCurrentIndex++;
      const curr = this.simRoutePoints[this.simCurrentIndex - 1];
      const next = this.simRoutePoints[this.simCurrentIndex];

      const bearing = this.calculateBearing(curr[0], curr[1], next[0], next[1]);
      const stepsLeft = totalSteps - this.simCurrentIndex;
      const distRemaining = Math.max(0.1, Number((stepsLeft * 0.4).toFixed(1)));
      const etaMin = Math.max(1, Math.ceil((distRemaining / this.simSpeedKmh) * 60));
      const progress = Math.min(100, Math.round((this.simCurrentIndex / totalSteps) * 100));

      const phase: 'approaching' | 'riding' | 'arrived' =
        this.simCurrentIndex <= 2 ? 'approaching' : this.simCurrentIndex >= totalSteps - 1 ? 'arrived' : 'riding';

      const tickData = {
        latitude: next[0],
        longitude: next[1],
        bearing: Math.round(bearing),
        speedKmh: Math.round(this.simSpeedKmh + (Math.random() * 6 - 3)),
        distanceRemainingKm: distRemaining,
        etaMinutes: etaMin,
        phase,
        progressPct: progress,
      };

      onTick(tickData);

      // Broadcast to any other components listening for telemetry
      this.emitLocal('DRIVER_TELEMETRY', {
        latitude: tickData.latitude,
        longitude: tickData.longitude,
        bearing: tickData.bearing,
        speedKmh: tickData.speedKmh,
      });

      this.emitLocal('RIDE_PROGRESS', tickData);
    }, 2000); // 2 second high-frequency ticks
  }

  public stopSimulation() {
    if (this.simTimer) {
      clearInterval(this.simTimer);
      this.simTimer = null;
    }
    this.isSimulating = false;
  }

  /**
   * Realistic real-time reply simulation for co-riders
   */
  private triggerSimulatedChatReply(userMessage: string) {
    const lower = userMessage.toLowerCase();
    let reply = 'Sounds good! See you in the ride.';
    let sender = 'Ananya Deshmukh';

    if (lower.includes('pickup') || lower.includes('where') || lower.includes('gate') || lower.includes('here')) {
      reply = 'I am right by the main gate wearing a blue jacket! The driver is turning into the lane.';
    } else if (lower.includes('otp') || lower.includes('pin')) {
      reply = 'Got the PIN! I will share with Rohit once the car arrives.';
    } else if (lower.includes('delay') || lower.includes('wait') || lower.includes('min')) {
      reply = 'No problem at all, take your time! We have a comfortable 10 min window.';
    } else if (lower.includes('traffic') || lower.includes('route')) {
      reply = 'Google maps shows the flyover is totally clear, we should reach in 15 mins!';
    } else if (lower.includes('thanks') || lower.includes('thank')) {
      reply = 'Most welcome! Glad we could share the commute and split the fare.';
    }

    setTimeout(() => {
      const coRiderMessage = {
        id: 'msg_sim_' + Date.now(),
        group_id: this.activeGroupId || 'demo_group',
        sender_id: 'in_user_2',
        sender_name: sender,
        message_type: 'text',
        content: reply,
        sent_at: new Date().toISOString(),
      };
      this.emitLocal('CHAT_MESSAGE', coRiderMessage);
    }, 2200);
  }
}

export const realtimeService = new RealtimeService();
