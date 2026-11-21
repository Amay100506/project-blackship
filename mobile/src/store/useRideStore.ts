import { create } from 'zustand';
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
import { api } from '../services/api';

interface RideState {
  currentUser: User | null;
  activeJourney: Journey | null;
  myJourneys: Journey[];
  discoveredMatches: MatchResult[];
  selectedMatch: MatchResult | null;
  activeGroup: RideGroup | null;
  groupMembers: GroupMember[];
  chatMessages: ChatMessage[];
  fareSummary: FareSummary | null;
  savingsData: SavingsData | null;
  communities: Community[];
  isLoading: boolean;
  error: string | null;

  // Actions
  loginDemoUser: (name?: string) => Promise<void>;
  fetchProfile: () => Promise<void>;
  createJourney: (data: any) => Promise<Journey>;
  fetchMyJourneys: () => Promise<void>;
  searchMatches: (journeyId: string) => Promise<void>;
  selectMatch: (match: MatchResult | null) => void;
  formGroupFromMatch: (match: MatchResult) => Promise<RideGroup>;
  loadGroupDetails: (groupId: string) => Promise<void>;
  sendChatMessage: (content: string) => Promise<void>;
  triggerSos: (message?: string) => Promise<void>;
  fetchSavings: () => Promise<void>;
  fetchCommunities: () => Promise<void>;
}

export const useRideStore = create<RideState>((set, get) => ({
  currentUser: {
    id: 'pune_demo_user_1',
    phone: '+919820011001',
    name: 'Rahul Sharma',
    email: 'rahul.sharma@tcs.com',
    gender: 'male',
    avg_rating: 4.9,
    total_rides: 42,
    is_verified: true,
    preferred_vehicle: 'cab',
  },
  activeJourney: null,
  myJourneys: [
    {
      id: 'seeded_j1',
      user_id: 'pune_demo_user_1',
      pickup_address: 'Wakad Chowk, Pune',
      pickup_lat: 18.5987,
      pickup_lng: 73.7634,
      destination_address: 'Hinjewadi Phase 1 (Wipro Circle)',
      destination_lat: 18.5913,
      destination_lng: 73.7389,
      vehicle_category: 'cab',
      seats_available: 2,
      departure_time: new Date(Date.now() + 15 * 60000).toISOString(),
      flexible_minutes: 15,
      status: 'pending',
      solo_fare_estimate_inr: 240,
      created_at: new Date().toISOString(),
    },
  ],
  discoveredMatches: [
    {
      id: 'match_pune_101',
      journey_a_id: 'seeded_j1',
      journey_b_id: 'seeded_j2',
      score_pickup: 88,
      score_destination: 92,
      score_route: 85,
      score_time: 90,
      score_savings: 78,
      match_score: 86,
      pickup_distance_km: 0.4,
      destination_distance_km: 0.3,
      shared_distance_km: 7.2,
      time_gap_minutes: 5,
      estimated_detour_minutes: 3.5,
      shared_fare_per_person_inr: 120,
      status: 'suggested',
      counterpart_name: 'Ananya Deshmukh',
      counterpart_rating: 4.95,
      counterpart_verified: true,
      created_at: new Date().toISOString(),
    },
  ],
  selectedMatch: null,
  activeGroup: null,
  groupMembers: [],
  chatMessages: [
    {
      id: 'msg_1',
      group_id: 'demo_group',
      sender_id: 'pune_user_2',
      sender_name: 'Ananya Deshmukh',
      message_type: 'text',
      content: 'Hey! I am leaving from Wakad Datta Mandir in 10 mins. Does the cab stop near Phase 1 gate?',
      sent_at: new Date(Date.now() - 5 * 60000).toISOString(),
    },
    {
      id: 'msg_2',
      group_id: 'demo_group',
      sender_id: 'pune_demo_user_1',
      sender_name: 'Rahul Sharma',
      message_type: 'text',
      content: 'Yes exactly at Wipro Circle gate 2! Let’s split the Prime cab.',
      sent_at: new Date(Date.now() - 2 * 60000).toISOString(),
    },
  ],
  fareSummary: {
    group_id: 'demo_group',
    total_distance_km: 7.5,
    solo_fare_inr: 260,
    shared_fare_per_person_inr: 130,
    num_members: 2,
    savings_per_person_inr: 130,
    savings_pct: 50.0,
  },
  savingsData: {
    user_id: 'pune_demo_user_1',
    total_rides: 42,
    total_savings_inr: 4620,
    avg_savings_per_ride_inr: 110,
    total_distance_shared_km: 320.5,
    co2_saved_kg: 51.2,
  },
  communities: [
    {
      id: 'c1',
      name: 'Rajiv Gandhi Infotech Park - Hinjewadi',
      description: 'Verified tech corridor community for IT employees across Phase 1, 2, and 3.',
      community_type: 'corporate',
      is_public: true,
      member_count: 1420,
      created_at: new Date().toISOString(),
    },
    {
      id: 'c2',
      name: 'EON Free Zone - Kharadi',
      description: 'East Pune corporate commute network connecting Viman Nagar, Kharadi & Magarpatta.',
      community_type: 'corporate',
      is_public: true,
      member_count: 890,
      created_at: new Date().toISOString(),
    },
  ],
  isLoading: false,
  error: null,

  loginDemoUser: async (name = 'Rahul Sharma') => {
    set({ isLoading: true });
    try {
      const profile = await api.getProfile();
      set({ currentUser: profile, isLoading: false });
    } catch {
      // Keep rich demo profile
      set({
        currentUser: {
          id: 'pune_demo_user_1',
          phone: '+919820011001',
          name,
          email: 'rahul.sharma@tcs.com',
          gender: 'male',
          avg_rating: 4.9,
          total_rides: 42,
          is_verified: true,
          preferred_vehicle: 'cab',
        },
        isLoading: false,
      });
    }
  },

  fetchProfile: async () => {
    try {
      const user = await api.getProfile();
      set({ currentUser: user });
    } catch (e: any) {
      console.log('Using local profile fallback:', e.message);
    }
  },

  createJourney: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const journey = await api.createJourney(data);
      set((state) => ({
        activeJourney: journey,
        myJourneys: [journey, ...state.myJourneys],
        isLoading: false,
      }));
      get().searchMatches(journey.id);
      return journey;
    } catch (e: any) {
      // Mock journey creation
      const mockJourney: Journey = {
        id: 'journey_' + Date.now(),
        user_id: get().currentUser?.id || 'demo_user',
        ...data,
        status: 'pending',
        solo_fare_estimate_inr: 220,
        created_at: new Date().toISOString(),
      };
      set((state) => ({
        activeJourney: mockJourney,
        myJourneys: [mockJourney, ...state.myJourneys],
        isLoading: false,
      }));
      return mockJourney;
    }
  },

  fetchMyJourneys: async () => {
    try {
      const list = await api.listMyJourneys();
      if (list && list.length > 0) {
        set({ myJourneys: list });
      }
    } catch (e: any) {
      console.log('Using fallback journeys:', e.message);
    }
  },

  searchMatches: async (journeyId: string) => {
    set({ isLoading: true });
    try {
      const matches = await api.discoverMatches(journeyId);
      set({ discoveredMatches: matches, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  selectMatch: (match) => {
    set({ selectedMatch: match });
  },

  formGroupFromMatch: async (match: MatchResult) => {
    set({ isLoading: true });
    try {
      const group = await api.createGroup({ match_id: match.id, name: 'Pune Hinjewadi Pool' });
      set({ activeGroup: group, isLoading: false });
      return group;
    } catch {
      const mockGroup: RideGroup = {
        id: 'group_' + Date.now(),
        name: 'Wakad-Hinjewadi Commute',
        match_id: match.id,
        status: 'forming',
        max_members: 4,
        created_at: new Date().toISOString(),
      };
      set({ activeGroup: mockGroup, isLoading: false });
      return mockGroup;
    }
  },

  loadGroupDetails: async (groupId: string) => {
    try {
      const [members, messages, fare] = await Promise.all([
        api.getGroupMembers(groupId).catch(() => []),
        api.getChatMessages(groupId).catch(() => []),
        api.getFareEstimate(groupId).catch(() => null),
      ]);
      set({
        groupMembers: members,
        chatMessages: messages.length ? messages : get().chatMessages,
        fareSummary: fare || get().fareSummary,
      });
    } catch (e: any) {
      console.log('Using cached group details:', e.message);
    }
  },

  sendChatMessage: async (content: string) => {
    const currentGroup = get().activeGroup;
    const user = get().currentUser;
    const newMsg: ChatMessage = {
      id: 'msg_' + Date.now(),
      group_id: currentGroup?.id || 'demo_group',
      sender_id: user?.id || 'self',
      sender_name: user?.name || 'You',
      message_type: 'text',
      content,
      sent_at: new Date().toISOString(),
    };
    set((state) => ({
      chatMessages: [...state.chatMessages, newMsg],
    }));
    if (currentGroup?.id) {
      try {
        await api.sendChatMessage(currentGroup.id, content);
      } catch (e) {
        // optimistically kept
      }
    }
  },

  triggerSos: async (message?: string) => {
    try {
      await api.triggerSos({
        group_id: get().activeGroup?.id,
        lat: 18.5987,
        lng: 73.7634,
        message: message || 'EMERGENCY SOS Triggered from Black Ship Mobile App',
      });
    } catch (e) {
      console.log('Local SOS triggered:', e);
    }
  },

  fetchSavings: async () => {
    try {
      const savings = await api.getSavingsSummary();
      set({ savingsData: savings });
    } catch (e) {
      // keep default
    }
  },

  fetchCommunities: async () => {
    try {
      const list = await api.listCommunities();
      if (list && list.length > 0) {
        set({ communities: list });
      }
    } catch (e) {
      // keep default
    }
  },
}));
