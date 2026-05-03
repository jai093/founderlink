import React, { useEffect, useState } from 'react';
import { collection, query, onSnapshot, doc, updateDoc, addDoc, deleteDoc, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { UserProfile, StartupEvent, VerificationStatus } from '../types';
import { Shield, Users, Calendar, Check, X, Plus, Trash2, ExternalLink, Linkedin } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';

export const Admin: React.FC = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [events, setEvents] = useState<StartupEvent[]>([]);
  const [activeTab, setActiveTab] = useState<'users' | 'events'>('users');
  const [loading, setLoading] = useState(true);

  // New Event Form
  const [showEventForm, setShowEventForm] = useState(false);
  const [eventTitle, setEventTitle] = useState('');
  const [eventDesc, setEventDesc] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [eventLimit, setEventLimit] = useState(50);

  useEffect(() => {
    const unsubscribeUsers = onSnapshot(query(collection(db, 'users'), orderBy('createdAt', 'desc')), (snapshot) => {
      setUsers(snapshot.docs.map(doc => doc.data() as UserProfile));
    }, (error) => {
      console.error("Admin users listener error:", error);
    });

    const unsubscribeEvents = onSnapshot(query(collection(db, 'events'), orderBy('dateTime', 'desc')), (snapshot) => {
      setEvents(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as StartupEvent)));
      setLoading(false);
    }, (error) => {
      console.error("Admin events listener error:", error);
      setLoading(false);
    });

    return () => {
      unsubscribeUsers();
      unsubscribeEvents();
    };
  }, []);

  const handleVerify = async (uid: string, status: VerificationStatus) => {
    try {
      await updateDoc(doc(db, 'users', uid), { verificationStatus: status });
      toast.success(`User ${status}`);
    } catch (error: any) {
      toast.error("Failed to update status");
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'events'), {
        title: eventTitle,
        description: eventDesc,
        dateTime: new Date(eventDate).toISOString(),
        location: eventLocation,
        attendeeLimit: eventLimit,
        attendees: [],
        checkedInUsers: [],
        createdAt: new Date().toISOString()
      });
      toast.success("Event created!");
      setShowEventForm(false);
      setEventTitle('');
      setEventDesc('');
      setEventDate('');
      setEventLocation('');
    } catch (error: any) {
      toast.error("Failed to create event");
    }
  };

  const handleDeleteEvent = async (id: string) => {
    if (!confirm("Are you sure?")) return;
    try {
      await deleteDoc(doc(db, 'events', id));
      toast.success("Event deleted");
    } catch (error: any) {
      toast.error("Failed to delete event");
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Shield className="w-6 h-6 text-accent" />
          Admin Panel
        </h2>
      </header>

      <div className="flex p-1 bg-white/5 rounded-xl">
        <button 
          onClick={() => setActiveTab('users')}
          className={`flex-1 py-2 text-xs font-bold uppercase tracking-widest rounded-lg transition-all ${activeTab === 'users' ? 'bg-white/10 text-white' : 'text-white/30'}`}
        >
          Users ({users.length})
        </button>
        <button 
          onClick={() => setActiveTab('events')}
          className={`flex-1 py-2 text-xs font-bold uppercase tracking-widest rounded-lg transition-all ${activeTab === 'events' ? 'bg-white/10 text-white' : 'text-white/30'}`}
        >
          Events ({events.length})
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'users' ? (
          <motion.div 
            key="users"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-4"
          >
            {users.map((user) => (
              <div key={user.uid} className="card">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl border border-white/10 overflow-hidden">
                      <img src={user.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <h4 className="font-bold">{user.fullName}</h4>
                      <p className="text-white/40 text-xs">{user.startupName} • {user.role}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <a href={user.linkedinUrl} target="_blank" rel="noreferrer" className="p-2 bg-white/5 rounded-lg text-white/40 hover:text-accent transition-colors">
                      <Linkedin className="w-4 h-4" />
                    </a>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-white/5">
                  <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-md ${
                    user.verificationStatus === 'verified' ? 'bg-green-500/10 text-green-500' :
                    user.verificationStatus === 'pending' ? 'bg-accent/10 text-accent' : 'bg-red-500/10 text-red-500'
                  }`}>
                    {user.verificationStatus}
                  </span>
                  
                  <div className="flex gap-2">
                    {user.verificationStatus !== 'rejected' && (
                      <button 
                        onClick={() => handleVerify(user.uid, 'rejected')}
                        className="p-2 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-lg transition-all"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                    {user.verificationStatus !== 'verified' && (
                      <button 
                        onClick={() => handleVerify(user.uid, 'verified')}
                        className="p-2 bg-green-500/10 text-green-500 hover:bg-green-500 hover:text-white rounded-lg transition-all"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </motion.div>
        ) : (
          <motion.div 
            key="events"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-4"
          >
            <button 
              onClick={() => setShowEventForm(!showEventForm)}
              className="btn-outline w-full flex items-center justify-center gap-2 border-dashed"
            >
              <Plus className="w-5 h-5" />
              Create New Event
            </button>

            {showEventForm && (
              <form onSubmit={handleCreateEvent} className="card space-y-4 border-accent/40">
                <input 
                  type="text" placeholder="Event Title" required
                  className="input-field w-full"
                  value={eventTitle} onChange={e => setEventTitle(e.target.value)}
                />
                <textarea 
                  placeholder="Description" required
                  className="input-field w-full min-h-[100px]"
                  value={eventDesc} onChange={e => setEventDesc(e.target.value)}
                />
                <div className="grid grid-cols-2 gap-4">
                  <input 
                    type="datetime-local" required
                    className="input-field w-full"
                    value={eventDate} onChange={e => setEventDate(e.target.value)}
                  />
                  <input 
                    type="number" placeholder="Attendee Limit" required
                    className="input-field w-full"
                    value={eventLimit} onChange={e => setEventLimit(parseInt(e.target.value))}
                  />
                </div>
                <input 
                  type="text" placeholder="Location" required
                  className="input-field w-full"
                  value={eventLocation} onChange={e => setEventLocation(e.target.value)}
                />
                <div className="flex gap-4">
                  <button type="button" onClick={() => setShowEventForm(false)} className="btn-outline flex-1">Cancel</button>
                  <button type="submit" className="btn-primary flex-1">Create Event</button>
                </div>
              </form>
            )}

            {events.map((event) => (
              <div key={event.id} className="card">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-bold text-lg">{event.title}</h4>
                  <button 
                    onClick={() => handleDeleteEvent(event.id)}
                    className="p-2 text-white/20 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-white/40 text-xs mb-4">
                  {format(new Date(event.dateTime), 'PPP p')} • {event.location}
                </p>
                <div className="flex items-center gap-2 text-xs font-bold text-accent">
                  <Users className="w-4 h-4" />
                  {event.attendees.length} / {event.attendeeLimit} Attendees
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
