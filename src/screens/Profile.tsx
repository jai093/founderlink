import React, { useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../components/FirebaseProvider';
import { UserProfile } from '../types';
import { User, Linkedin, Briefcase, Tag, Search, ShieldCheck, Clock, XCircle, Globe, Save, Zap, Users, MessageSquare, Award, Calendar, UserPlus, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { FounderStatus } from '../types';

export const Profile: React.FC = () => {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(false);
  
  // Form states
  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [linkedinUrl, setLinkedinUrl] = useState(profile?.linkedinUrl || '');
  const [startupName, setStartupName] = useState(profile?.startupName || '');
  const [websiteUrl, setWebsiteUrl] = useState(profile?.websiteUrl || '');
  const [role, setRole] = useState<'Founder' | 'Co-founder'>(profile?.role || 'Founder');
  const [skills, setSkills] = useState(profile?.skills?.join(', ') || '');
  const [lookingFor, setLookingFor] = useState(profile?.lookingFor || '');
  const [startupPitch, setStartupPitch] = useState(profile?.startupPitch || '');
  const [hiringNeeds, setHiringNeeds] = useState(profile?.hiringNeeds || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [status, setStatus] = useState<FounderStatus>(profile?.status || 'open');
  const [statusMessage, setStatusMessage] = useState(profile?.statusMessage || '');
  const [guestEmail, setGuestEmail] = useState('');
  const [inviting, setInviting] = useState(false);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setLoading(true);
    try {
      await updateDoc(doc(db, 'users', profile.uid), {
        fullName,
        linkedinUrl,
        startupName,
        websiteUrl,
        startupPitch,
        hiringNeeds,
        role,
        skills: skills.split(',').map(s => s.trim()).filter(s => s),
        lookingFor,
        bio,
        status,
        statusMessage
      });
      toast.success("Profile updated!");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleInviteGuest = async () => {
    if (!profile || profile.verificationStatus !== 'verified') {
      toast.error("Only verified founders can invite guests.");
      return;
    }
    if (!guestEmail) return;
    
    setInviting(true);
    try {
      // In a real app, this would send an email or generate a temporary access token
      // For now, we'll just simulate it
      toast.success(`Invite sent to ${guestEmail}! They will have 24h access.`);
      setGuestEmail('');
    } catch (error) {
      toast.error("Failed to send invite.");
    } finally {
      setInviting(false);
    }
  };

  const isAdmin = profile?.isAdmin || profile?.email === 'ssanjay67372@gmail.com';

  return (
    <div className="space-y-8">
      <header className="flex flex-col items-center text-center">
        <div className="relative mb-4">
          <div className="w-24 h-24 rounded-3xl border-2 border-accent/20 p-1 overflow-hidden">
            <img 
              src={profile?.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile?.uid}`} 
              alt="Profile" className="w-full h-full rounded-2xl object-cover"
            />
          </div>
          <div className="absolute -bottom-2 -right-2 bg-accent rounded-lg p-1.5 border-2 border-primary">
            <ShieldCheck className="w-4 h-4 text-white" />
          </div>
          
          {/* Status Indicator */}
          <div className={`absolute -top-1 -right-1 w-5 h-5 rounded-full border-2 border-primary ${
            status === 'open' ? 'bg-green-500' : status === 'busy' ? 'bg-yellow-500' : 'bg-blue-500'
          }`} />
        </div>
        <h2 className="text-2xl font-bold tracking-tight">{profile?.fullName}</h2>
        
        <div className="flex flex-wrap items-center justify-center gap-2 mt-3">
          {isAdmin ? (
            <span className="px-3 py-1 bg-accent/10 text-accent text-[10px] font-bold uppercase tracking-widest rounded-full border border-accent/20 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" /> System Admin
            </span>
          ) : profile?.verificationStatus === 'verified' ? (
            <span className="px-3 py-1 bg-green-500/10 text-green-500 text-[10px] font-bold uppercase tracking-widest rounded-full border border-green-500/20 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" /> Verified
            </span>
          ) : profile?.verificationStatus === 'pending' ? (
            <span className="px-3 py-1 bg-accent/10 text-accent text-[10px] font-bold uppercase tracking-widest rounded-full border border-accent/20 flex items-center gap-1">
              <Clock className="w-3 h-3" /> Pending
            </span>
          ) : (
            <span className="px-3 py-1 bg-red-500/10 text-red-500 text-[10px] font-bold uppercase tracking-widest rounded-full border border-red-500/20 flex items-center gap-1">
              <XCircle className="w-3 h-3" /> Rejected
            </span>
          )}

          {profile?.badges?.map(badge => (
            <span key={badge} className="px-3 py-1 bg-yellow-500/10 text-yellow-500 text-[10px] font-bold uppercase tracking-widest rounded-full border border-yellow-500/20 flex items-center gap-1">
              <Award className="w-3 h-3" /> {badge}
            </span>
          ))}
        </div>
      </header>

      <div className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-widest text-white/40 px-2">Founder Mood</h3>
        <div className="card grid grid-cols-3 gap-3">
          <button 
            type="button"
            onClick={() => setStatus('open')}
            className={`flex flex-col items-center gap-2 p-3 rounded-2xl border transition-all ${status === 'open' ? 'bg-green-500/10 border-green-500 text-green-500' : 'border-white/5 text-white/30'}`}
          >
            <div className="w-2 h-2 rounded-full bg-green-500" />
            <span className="text-[10px] font-bold uppercase">Open</span>
          </button>
          <button 
            type="button"
            onClick={() => setStatus('busy')}
            className={`flex flex-col items-center gap-2 p-3 rounded-2xl border transition-all ${status === 'busy' ? 'bg-yellow-500/10 border-yellow-500 text-yellow-500' : 'border-white/5 text-white/30'}`}
          >
            <div className="w-2 h-2 rounded-full bg-yellow-500" />
            <span className="text-[10px] font-bold uppercase">Busy</span>
          </button>
          <button 
            type="button"
            onClick={() => setStatus('looking')}
            className={`flex flex-col items-center gap-2 p-3 rounded-2xl border transition-all ${status === 'looking' ? 'bg-blue-500/10 border-blue-500 text-blue-500' : 'border-white/5 text-white/30'}`}
          >
            <div className="w-2 h-2 rounded-full bg-blue-500" />
            <span className="text-[10px] font-bold uppercase">Looking</span>
          </button>
        </div>
        <div className="card">
          <input 
            type="text" 
            placeholder="What's on your mind? (e.g. Looking for AI co-founder)"
            className="input-field w-full text-sm"
            value={statusMessage}
            onChange={e => setStatusMessage(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-widest text-white/40 px-2">Founder Journey</h3>
        <div className="card space-y-6 relative overflow-hidden">
          <div className="absolute left-6 top-8 bottom-8 w-px bg-white/10" />
          
          <div className="flex gap-4 relative z-10">
            <div className="w-4 h-4 rounded-full bg-accent mt-1 shrink-0 border-4 border-primary" />
            <div>
              <p className="text-xs font-bold text-white">Joined FounderLink</p>
              <p className="text-[10px] text-white/40 uppercase tracking-widest">{format(new Date(profile?.createdAt || Date.now()), 'MMMM yyyy')}</p>
            </div>
          </div>

          <div className="flex gap-4 relative z-10">
            <div className="w-4 h-4 rounded-full bg-green-500 mt-1 shrink-0 border-4 border-primary" />
            <div>
              <p className="text-xs font-bold text-white">First Event Attended</p>
              <p className="text-[10px] text-white/40 uppercase tracking-widest">Verified Member</p>
            </div>
          </div>

          <div className="flex gap-4 relative z-10">
            <div className="w-4 h-4 rounded-full bg-accent-purple mt-1 shrink-0 border-4 border-primary" />
            <div>
              <p className="text-xs font-bold text-white">Networking Milestone</p>
              <p className="text-[10px] text-white/40 uppercase tracking-widest">Connected with founders</p>
            </div>
          </div>
        </div>
      </div>

      {profile?.verificationStatus === 'verified' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-xs font-bold uppercase tracking-widest text-white/40">Bring a Plus One</h3>
            <span className="text-[10px] font-bold text-accent bg-accent/10 px-2 py-0.5 rounded">Verified Perk</span>
          </div>
          <div className="card space-y-4">
            <p className="text-xs text-white/50 leading-relaxed">
              Invite a fellow founder to join the platform with 24-hour temporary access.
            </p>
            <div className="flex gap-2">
              <input 
                type="email" 
                placeholder="Guest Email"
                className="input-field flex-1 text-sm"
                value={guestEmail}
                onChange={e => setGuestEmail(e.target.value)}
              />
              <button 
                onClick={handleInviteGuest}
                disabled={inviting || !guestEmail}
                className="p-3 bg-accent text-white rounded-xl hover:bg-blue-600 transition-colors disabled:opacity-50"
              >
                <UserPlus className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleUpdate} className="space-y-6">
        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-widest text-white/40 px-2">Basic Information</h3>
          <div className="card space-y-4">
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
              <input 
                type="text" placeholder="Full Name" required
                className="input-field w-full pl-12"
                value={fullName} onChange={e => setFullName(e.target.value)}
              />
            </div>
            <div className="relative">
              <Linkedin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
              <input 
                type="url" placeholder="LinkedIn URL" required
                className="input-field w-full pl-12"
                value={linkedinUrl} onChange={e => setLinkedinUrl(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-widest text-white/40 px-2">Startup Details</h3>
          <div className="card space-y-4">
            <div className="relative">
              <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
              <input 
                type="text" placeholder="Startup Name" required
                className="input-field w-full pl-12"
                value={startupName} onChange={e => setStartupName(e.target.value)}
              />
            </div>
            <div className="relative">
              <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
              <input 
                type="url" placeholder="Company Website URL"
                className="input-field w-full pl-12"
                value={websiteUrl} onChange={e => setWebsiteUrl(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <button 
                type="button"
                onClick={() => setRole('Founder')}
                className={`py-3 rounded-xl border transition-all text-sm font-medium ${role === 'Founder' ? 'bg-accent/10 border-accent text-accent' : 'border-white/10 text-white/40'}`}
              >
                Founder
              </button>
              <button 
                type="button"
                onClick={() => setRole('Co-founder')}
                className={`py-3 rounded-xl border transition-all text-sm font-medium ${role === 'Co-founder' ? 'bg-accent/10 border-accent text-accent' : 'border-white/10 text-white/40'}`}
              >
                Co-founder
              </button>
            </div>
            <div className="relative">
              <Tag className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
              <input 
                type="text" placeholder="Skills (comma separated)" required
                className="input-field w-full pl-12"
                value={skills} onChange={e => setSkills(e.target.value)}
              />
            </div>
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
              <input 
                type="text" placeholder="What are you looking for?" required
                className="input-field w-full pl-12"
                value={lookingFor} onChange={e => setLookingFor(e.target.value)}
              />
            </div>
            <div className="relative">
              <Zap className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
              <input 
                type="text" placeholder="Startup Pitch (1 line)" required
                className="input-field w-full pl-12"
                value={startupPitch} onChange={e => setStartupPitch(e.target.value)}
              />
            </div>
            <div className="relative">
              <Users className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
              <input 
                type="text" placeholder="Hiring Needs (e.g. CTO, Seed Funding)" required
                className="input-field w-full pl-12"
                value={hiringNeeds} onChange={e => setHiringNeeds(e.target.value)}
              />
            </div>
            <textarea 
              placeholder="Bio / About you" 
              className="input-field w-full min-h-[100px] py-4"
              value={bio} onChange={e => setBio(e.target.value)}
            />
          </div>
        </div>

        <button 
          type="submit" disabled={loading}
          className="btn-primary w-full flex items-center justify-center gap-2"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              <Save className="w-5 h-5" />
              Save Changes
            </>
          )}
        </button>
      </form>
    </div>
  );
};
