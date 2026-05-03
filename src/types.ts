export type VerificationStatus = 'pending' | 'verified' | 'rejected';
export type FounderStatus = 'open' | 'busy' | 'looking';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  linkedinUrl?: string;
  startupName?: string;
  startupPitch?: string; // One-liner pitch
  websiteUrl?: string; // Official company website
  hiringNeeds?: string; // What they are looking for (e.g., CTO, Seed Funding)
  role?: 'Founder' | 'Co-founder';
  skills?: string[];
  lookingFor?: string;
  bio?: string;
  photoUrl?: string;
  verificationStatus: VerificationStatus;
  status?: FounderStatus; // 🟢 Open to talk, 🟡 Busy, 🔵 Looking for specific roles
  statusMessage?: string;
  badges?: string[]; // "Early Member", "Top Networker", etc.
  isAdmin?: boolean;
  createdAt: string;
  checkedInEventId?: string; // ID of the event the user is currently checked into
}

export interface StartupEvent {
  id: string;
  title: string;
  description: string;
  dateTime: string;
  location: string;
  attendeeLimit: number;
  attendees: string[]; // List of UIDs
  checkedInUsers: string[]; // List of UIDs who checked in
  createdBy: string;
  plusOneInvites?: string[]; // List of guest emails invited by verified users
}

export interface CollaborationPost {
  id: string;
  authorUid: string;
  authorName: string;
  title: string;
  description: string;
  category: 'hiring' | 'cofounder' | 'advice' | 'other';
  createdAt: string;
  applications: string[]; // List of UIDs who applied
}

export interface EventFeedback {
  id: string;
  eventId: string;
  uid: string;
  valuableConnections: boolean; // "Did you meet valuable people?"
  rating: number; // 1-5
  comment?: string;
  createdAt: string;
}

export interface Connection {
  id: string;
  users: [string, string];
  connectedAt: string;
  eventId?: string;
  eventName?: string; // Context: Where they met
  context?: string; // e.g., "Bangalore Founder Meetup"
}

export interface Notification {
  id: string;
  uid: string;
  title: string;
  message: string;
  type: 'event_update' | 'connection' | 'system' | 'collaboration';
  read: boolean;
  createdAt: string;
  link?: string;
}

export type NearbyIntent = 'scanning' | 'requesting' | 'accepted' | 'declined';

export interface NearbySession {
  id: string;
  uid: string;
  fullName: string;
  photoUrl?: string;
  startupName?: string;
  startupPitch?: string;
  role?: string;
  lat: number;
  lng: number;
  intent: NearbyIntent;
  targetUid?: string;       // Who this user is trying to connect with
  requestedByUid?: string;  // Who has sent a request TO this user
  requestedByName?: string; // Display name of the requester
  expiresAt: string;
  eventId?: string;
}
export interface ChatRoom {
  id: string;
  participants: string[]; // Two UIDs
  lastMessage?: string;
  lastMessageAt?: string;
  unreadCount?: Record<string, number>;
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  createdAt: string;
  read: boolean;
}

export interface SocialPost {
  id: string;
  authorUid: string;
  authorName: string;
  authorRole: string;
  authorPhotoUrl?: string;
  content: string;
  mediaUrl?: string; // Image or Video
  likes: string[]; // Array of UIDs who liked
  commentsCount: number;
  createdAt: string;
}

export interface Comment {
  id: string;
  postId: string;
  authorUid: string;
  authorName: string;
  content: string;
  createdAt: string;
}
