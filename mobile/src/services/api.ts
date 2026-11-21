import {
  User,
  Journey,
  MatchResult,
  RideGroup,
  GroupMember,
  FareSummary,
  ChatMessage,
  SavingsData,
  Community,
} from '../types';

const API_BASE = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

class ApiService {
  private token: string = 'dev_test_rider_pune';

  setToken(token: string) {
    this.token = token;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${this.token}`,
      ...(options.headers || {}),
    };

    try {
      const response = await fetch(url, { ...options, headers });
      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`API Error ${response.status}: ${errorBody}`);
      }
      if (response.status === 204) {
        return {} as T;
      }
      return await response.json();
    } catch (err: any) {
      console.warn(`[API] ${options.method || 'GET'} ${endpoint} failed:`, err.message);
      throw err;
    }
  }

  // Auth & Profile
  async sendOtp(phone: string) {
    return this.request('/auth/otp/send', {
      method: 'POST',
      body: JSON.stringify({ phone }),
    });
  }

  async verifyOtp(firebaseIdToken: string, name: string) {
    return this.request<{ user: User; token: string }>('/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify({ firebase_id_token: firebaseIdToken, name }),
    });
  }

  async getProfile(): Promise<User> {
    return this.request<User>('/users/me');
  }

  async updateProfile(data: Partial<User>): Promise<User> {
    return this.request<User>('/users/me', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // Journeys
  async createJourney(data: {
    pickup_address: string;
    pickup_lat: number;
    pickup_lng: number;
    destination_address: string;
    destination_lat: number;
    destination_lng: number;
    vehicle_category: string;
    departure_time: string;
    flexible_minutes?: number;
    notes?: string;
  }): Promise<Journey> {
    return this.request<Journey>('/journeys', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async listMyJourneys(): Promise<Journey[]> {
    return this.request<Journey[]>('/journeys/my');
  }

  async getJourney(id: string): Promise<Journey> {
    return this.request<Journey>(`/journeys/${id}`);
  }

  async cancelJourney(id: string): Promise<void> {
    return this.request<void>(`/journeys/${id}`, { method: 'DELETE' });
  }

  // Matches
  async discoverMatches(journeyId: string, rankBy: 'savings' | 'score' | 'detour' = 'savings'): Promise<MatchResult[]> {
    return this.request<MatchResult[]>(`/matches/discover?rank_by=${rankBy}`, {
      method: 'POST',
      body: JSON.stringify({ journey_id: journeyId }),
    });
  }

  async getMatch(id: string): Promise<MatchResult> {
    return this.request<MatchResult>(`/matches/${id}`);
  }

  async getMatchExplainability(id: string): Promise<any> {
    return this.request<any>(`/matches/${id}/explain`);
  }

  async getReverseMatches(journeyId: string): Promise<any[]> {
    return this.request<any[]>(`/matches/reverse/${journeyId}`);
  }

  async getCorridorClusters(): Promise<any> {
    return this.request<any>(`/matches/corridors/clusters`);
  }

  // Groups
  async createGroup(data: { match_id?: string; name?: string; max_members?: number }): Promise<RideGroup> {
    return this.request<RideGroup>('/groups', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async requestJoinGroup(groupId: string, journeyId?: string): Promise<GroupMember> {
    return this.request<GroupMember>(`/groups/${groupId}/join`, {
      method: 'POST',
      body: JSON.stringify({ journey_id: journeyId }),
    });
  }

  async acceptMember(groupId: string, memberId: string): Promise<GroupMember> {
    return this.request<GroupMember>(`/groups/${groupId}/members/${memberId}/accept`, {
      method: 'PUT',
    });
  }

  async getGroupMembers(groupId: string): Promise<GroupMember[]> {
    return this.request<GroupMember[]>(`/groups/${groupId}/members`);
  }

  async updateGroupStatus(groupId: string, status: string): Promise<RideGroup> {
    return this.request<RideGroup>(`/groups/${groupId}/status?status=${status}`, {
      method: 'PUT',
    });
  }

  // Fare
  async getFareEstimate(groupId: string): Promise<FareSummary> {
    return this.request<FareSummary>(`/fare/${groupId}/estimate`);
  }

  async settleFare(groupId: string, data: { payment_method?: string }): Promise<any> {
    return this.request(`/fare/${groupId}/settle`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Chat
  async getChatMessages(groupId: string): Promise<ChatMessage[]> {
    return this.request<ChatMessage[]>(`/chat/${groupId}/messages`);
  }

  async sendChatMessage(groupId: string, content: string): Promise<ChatMessage> {
    return this.request<ChatMessage>(`/chat/${groupId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content, message_type: 'text' }),
    });
  }

  // Savings
  async getSavingsSummary(): Promise<SavingsData> {
    return this.request<SavingsData>('/savings/summary');
  }

  // Safety
  async triggerSos(data: { group_id?: string; lat?: number; lng?: number; message?: string }) {
    return this.request('/safety/sos', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async reportUser(data: { reported_id: string; group_id?: string; reason: string; description?: string }) {
    return this.request('/safety/report', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Communities
  async listCommunities(): Promise<Community[]> {
    return this.request<Community[]>('/communities');
  }

  async joinCommunity(communityId: string, inviteCode?: string) {
    return this.request(`/communities/${communityId}/join`, {
      method: 'POST',
      body: JSON.stringify({ invite_code: inviteCode }),
    });
  }
}

export const api = new ApiService();
