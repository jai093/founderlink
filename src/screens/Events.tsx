import React, { useEffect, useState } from 'react';
import { collection, query, onSnapshot, orderBy, doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../components/FirebaseProvider';
import { StartupEvent } from '../types';
import { Calendar, MapPin, Users, CheckCircle2, Plus, QrCode, ShieldCheck, Clock } from 'lucide-react';
import { format, isPast, isFuture, addHours } from 'date-fns';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';

export const Events: React.FC = () => {
  const { profile } = useAuth();
  const [events, setEvents] = useState<StartupEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'registered'>('all');

  useEffect(() => {
    const q = query(collection(db, 'events'), orderBy('dateTime', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setEvents(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as StartupEvent)));
      setLoading(false);
    }, (error) => {
      console.error("Events listener error:", error);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleRegister = async (eventId: string, isRegistered: boolean) => {
    if (!profile) return;
    try {
      const eventRef = doc(db, 'events', eventId);
      if (isRegistered) {
        await updateDoc(eventRef, {
          attendees: arrayRemove(profile.uid),
          checkedInUsers: arrayRemove(profile.uid)
        });
        await updateDoc(doc(db, 'users', profile.uid), {
          checkedInEventId: null
        });
        toast.success("Unregistered from event");
      } else {
        await updateDoc(eventRef, {
          attendees: arrayUnion(profile.uid)
        });
        toast.success("Registered for event!");
      }
    } catch (error: any) {
      toast.error("Failed to update registration");
    }
  };

  const handleCheckIn = async (eventId: string) => {
    if (!profile) return;
    try {
      await updateDoc(doc(db, 'events', eventId), {
        checkedInUsers: arrayUnion(profile.uid)
      });
      await updateDoc(doc(db, 'users', profile.uid), {
        checkedInEventId: eventId
      });
      toast.success("Checked in successfully!");
    } catch (error: any) {
      toast.error("Failed to check in");
    }
  };

  const filteredEvents = filter === 'all' 
    ? events 
    : events.filter(e => e.attendees.includes(profile?.uid || ''));

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-2xl font-bold mb-2">Startup Events</h2>
        <p className="text-white/50 text-sm">Curated networking sessions for founders.</p>
      </header>

      <div className="flex p-1 bg-white/5 rounded-xl">
        <button 
          onClick={() => setFilter('all')}
          className={`flex-1 py-2 text-xs font-bold uppercase tracking-widest rounded-lg transition-all ${filter === 'all' ? 'bg-white/10 text-white' : 'text-white/30'}`}
        >
          All Events
        </button>
        <button 
          onClick={() => setFilter('registered')}
          className={`flex-1 py-2 text-xs font-bold uppercase tracking-widest rounded-lg transition-all ${filter === 'registered' ? 'bg-white/10 text-white' : 'text-white/30'}`}
        >
          Events Attended
        </button>
      </div>

      <div className="space-y-4">
        <AnimatePresence mode="popLayout">
          {filteredEvents.map((event) => {
            const isRegistered = event.attendees.includes(profile?.uid || '');
            const isFull = event.attendees.length >= event.attendeeLimit && !isRegistered;

            return (
              <motion.div 
                key={event.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="card group"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-bold text-accent uppercase tracking-widest">
                      {format(new Date(event.dateTime), 'EEEE, MMM d')}
                    </span>
                    <span className="text-white/40 text-xs">
                      {format(new Date(event.dateTime), 'h:mm a')}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-white/40 text-xs bg-white/5 px-2 py-1 rounded-full">
                    <Users className="w-3 h-3" />
                    {event.attendees.length}/{event.attendeeLimit}
                  </div>
                </div>

                <h3 className="text-xl font-bold mb-2 group-hover:text-accent transition-colors">{event.title}</h3>
                <p className="text-white/60 text-sm mb-4 line-clamp-2">{event.description}</p>
                
                <div className="flex items-center gap-4 text-white/40 text-sm mb-6">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4" />
                    {event.location}
                  </div>
                </div>

                <button 
                  onClick={() => handleRegister(event.id, isRegistered)}
                  disabled={isFull}
                  className={`w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all active:scale-95 ${
                    isRegistered 
                      ? 'bg-green-500/10 text-green-500 border border-green-500/20' 
                      : isFull 
                        ? 'bg-white/5 text-white/20 cursor-not-allowed'
                        : 'bg-accent text-white'
                  }`}
                >
                  {isRegistered ? (
                    <>
                      <CheckCircle2 className="w-5 h-5" />
                      Registered
                    </>
                  ) : isFull ? (
                    'Event Full'
                  ) : (
                    <>
                      <Plus className="w-5 h-5" />
                      Register Now
                    </>
                  )}
                </button>

                {isRegistered && (
                  <div className="mt-4 pt-4 border-t border-white/5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-widest text-white/40">Check-in Status</span>
                      {event.checkedInUsers?.includes(profile?.uid || '') ? (
                        <span className="text-xs font-bold text-green-500 flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3" /> Checked In
                        </span>
                      ) : (
                        <span className="text-xs font-bold text-accent flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Pending Check-in
                        </span>
                      )}
                    </div>
                    
                    {!event.checkedInUsers?.includes(profile?.uid || '') && (
                      <button 
                        onClick={() => handleCheckIn(event.id)}
                        className="w-full py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all"
                      >
                        <QrCode className="w-5 h-5" />
                        Check-in via QR
                      </button>
                    )}
                    
                    {event.checkedInUsers?.includes(profile?.uid || '') && (
                      <div className="p-3 bg-green-500/5 rounded-xl border border-green-500/10">
                        <p className="text-[10px] text-green-500/60 leading-relaxed">
                          You are checked in! Proximity features are now active for this event venue.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>

        {!loading && filteredEvents.length === 0 && (
          <div className="text-center py-20 text-white/20">
            <Calendar className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p>No events found in this category.</p>
          </div>
        )}
      </div>
    </div>
  );
};
