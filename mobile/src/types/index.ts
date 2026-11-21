export type VehicleCategory = 'auto' | 'bike' | 'scooter' | 'car' | 'cab' | 'mini' | 'sedan' | 'suv';

export type JourneyStatus = 'pending' | 'matched' | 'active' | 'completed' | 'cancelled';

export interface User {
  id: string;
  phone: string;
  name: string;
  email?: string;
  gender?: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  profile_photo_url?: string;
  home_address?: string;
  work_address?: string;
  preferred_vehicle?: VehicleCategory;
  avg_rating: number;
  total_rides: number;
  is_verified: boolean;
}

export interface Journey {
  id: string;
  user_id: string;
  pickup_address?: string;
  pickup_lat: number;
  pickup_lng: number;
  destination_address?: string;
  destination_lat: number;
  destination_lng: number;
  vehicle_category: VehicleCategory;
  seats_available: number;
  departure_time: string;
  flexible_minutes: number;
  status: JourneyStatus;
  solo_fare_estimate_inr?: number;
  notes?: string;
  created_at: string;
}

export interface MatchResult {
  id: string;
  journey_a_id: string;
  journey_b_id: string;
  score_pickup: number;
  score_destination: number;
  score_route: number;
  score_time: number;
  score_savings: number;
  match_score: number;
  pickup_distance_km: number;
  destination_distance_km: number;
  shared_distance_km?: number;
  time_gap_minutes: number;
  estimated_detour_minutes?: number;
  shared_fare_per_person_inr?: number;
  status: 'suggested' | 'requested' | 'accepted' | 'declined' | 'expired';
  created_at: string;
  counterpart_name?: string;
  counterpart_rating?: number;
  counterpart_verified?: boolean;
}

export interface RideGroup {
  id: string;
  name?: string;
  match_id?: string;
  status: 'forming' | 'locked' | 'departed' | 'completed' | 'cancelled';
  max_members: number;
  created_at: string;
}

export interface GroupMember {
  id: string;
  group_id: string;
  user_id: string;
  role: 'creator' | 'member';
  status: 'pending' | 'accepted' | 'declined' | 'left';
  joined_at: string;
  user_name?: string;
  user_phone?: string;
  rating?: number;
}

export interface FareSummary {
  group_id: string;
  total_distance_km: number;
  solo_fare_inr: number;
  shared_fare_per_person_inr: number;
  num_members: number;
  savings_per_person_inr: number;
  savings_pct: number;
}

export interface ChatMessage {
  id: string;
  group_id: string;
  sender_id: string;
  sender_name?: string;
  message_type: 'text' | 'location' | 'status_update' | 'system';
  content: string;
  sent_at: string;
}

export interface SavingsData {
  user_id: string;
  total_rides: number;
  total_savings_inr: number;
  avg_savings_per_ride_inr: number;
  total_distance_shared_km: number;
  co2_saved_kg: number;
}

export interface Community {
  id: string;
  name: string;
  description?: string;
  community_type: string;
  invite_code?: string;
  is_public: boolean;
  member_count: number;
  created_at: string;
}
