import React, { useEffect, useState } from 'react';
import { collection, query, where, limit, onSnapshot, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../components/FirebaseProvider';
import { StartupEvent, Connection, EventFeedback } from '../types';
import { Calendar, Users, MapPin, ArrowRight, ShieldCheck, Zap, Bell, TrendingUp, MessageSquare, Star, Award, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { format, subMonths, isAfter, isPast } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { addDoc } from 'firebase/firestore';

export const Dashboard: React.FC = () => {
  const { profile } = useAuth();
  const [upcomingEvents, setUpcomingEvents] = useState<StartupEvent[]>([]);
  const [connectionCount, setConnectionCount] = useState(0);
  const [recentMonthConnections, setRecentMonthConnections] = useState(0);
  const [eventsAttendedCount, setEventsAttendedCount] = useState(0);
  const [lastEventConnections, setLastEventConnections] = useState(0);
  const [lastEvent, setLastEvent] = useState<StartupEvent | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [rating, setRating] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.uid) return;

    // Upcoming Events
    const eventsQuery = query(
      collection(db, 'events'),
      where('dateTime', '>=', new Date().toISOString()),
      orderBy('dateTime', 'asc'),
      limit(2)
    );

    const unsubscribeEvents = onSnapshot(eventsQuery, (snapshot) => {
      setUpcomingEvents(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as StartupEvent)));
      setLoading(false);
    }, (error) => {
      console.error("Dashboard events listener error:", error);
      setLoading(false);
    });

    // Connection Count & Insights
    const connectionsQuery = query(
      collection(db, 'connections'),
      where('users', 'array-contains', profile.uid)
    );

    const unsubscribeConnections = onSnapshot(connectionsQuery, (snapshot) => {
      const connections = snapshot.docs.map(doc => doc.data() as Connection);
      setConnectionCount(connections.length);
      
      const oneMonthAgo = subMonths(new Date(), 1);
      const recent = connections.filter(c => isAfter(new Date(c.connectedAt), oneMonthAgo));
      setRecentMonthConnections(recent.length);

      if (profile.checkedInEventId) {
        const lastEventConns = connections.filter(c => c.eventId === profile.checkedInEventId);
        setLastEventConnections(lastEventConns.length);
      }
    }, (error) => {
      console.error("Dashboard connections listener error:", error);
    });

    // Events Attended Count & Last Event for Feedback
    const eventsAttendedQuery = query(
      collection(db, 'events'),
      where('attendees', 'array-contains', profile.uid),
      orderBy('dateTime', 'desc')
    );

    const unsubscribeEventsAttended = onSnapshot(eventsAttendedQuery, (snapshot) => {
      setEventsAttendedCount(snapshot.size);
      const attended = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as StartupEvent));
      
      // Check for last event that is past and doesn't have feedback yet
      const pastEvent = attended.find(e => isPast(new Date(e.dateTime)));
      if (pastEvent) {
        setLastEvent(pastEvent);
        // In a real app, we'd check if feedback already exists in Firestore
        // For now, we'll just show it if they were checked in
        if (profile.checkedInEventId === pastEvent.id) {
          setShowFeedback(true);
        }
      }
    }, (error) => {
      console.error("Dashboard events attended listener error:", error);
    });

    return () => {
      unsubscribeEvents();
      unsubscribeConnections();
      unsubscribeEventsAttended();
    };
  }, [profile?.uid, profile?.checkedInEventId]);

  const handleFeedback = async (valuable: boolean) => {
    if (!profile || !lastEvent) return;
    try {
      await addDoc(collection(db, 'event_feedback'), {
        eventId: lastEvent.id,
        uid: profile.uid,
        valuableConnections: valuable,
        rating,
        createdAt: new Date().toISOString()
      });
      toast.success("Thank you for your feedback!");
      setShowFeedback(false);
    } catch (error) {
      toast.error("Failed to save feedback.");
    }
  };

  const isAdmin = profile?.isAdmin || profile?.email === 'ssanjay67372@gmail.com';

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Hello, {profile?.fullName.split(' ')[0]}</h2>
          <div className="flex items-center gap-1.5 mt-1 text-accent text-sm font-medium">
            <ShieldCheck className="w-4 h-4" />
            {isAdmin ? 'System Administrator' : 'Verified Founder'}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/notifications" className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center relative hover:bg-white/10 transition-colors">
            <Bell className="w-5 h-5 text-white/60" />
            <div className="absolute top-2.5 right-2.5 w-2 h-2 bg-accent rounded-full border-2 border-primary" />
          </Link>
          <Link to="/profile" className="w-12 h-12 rounded-full border-2 border-accent/20 p-0.5 overflow-hidden">
            <img 
              src={profile?.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile?.uid}`} 
              alt="Profile" className="w-full h-full rounded-full object-cover"
            />
          </Link>
        </div>
      </header>

      {!isAdmin && (
        <>
          <Link 
            to="/nearby"
            className="block w-full bg-accent hover:bg-blue-600 p-6 rounded-3xl shadow-xl shadow-accent/20 transition-all active:scale-[0.98] group relative overflow-hidden"
          >
            <div className="relative z-10 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold mb-1">Nearby Mode</h3>
                <p className="text-white/80 text-sm">Discover founders around you instantly.</p>
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Zap className="w-6 h-6 text-white fill-white" />
              </div>
            </div>
            <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-white/10 rounded-full blur-3xl" />
          </Link>

          <AnimatePresence>
            {showFeedback && lastEvent && (
              <motion.section 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-accent-purple/10 border border-accent-purple/20 rounded-3xl p-6"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-accent-purple rounded-2xl flex items-center justify-center">
                    <Star className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm">Event Feedback</h4>
                    <p className="text-xs text-white/60">How was {lastEvent.title}?</p>
                  </div>
                </div>
                
                <p className="text-xs text-white/80 mb-4">Did you meet valuable people at this event?</p>
                
                <div className="flex gap-2 mb-4">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button 
                      key={s}
                      onClick={() => setRating(s)}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${rating >= s ? 'bg-yellow-500 text-white' : 'bg-white/5 text-white/20'}`}
                    >
                      <Star className="w-4 h-4 fill-current" />
                    </button>
                  ))}
                </div>

                <div className="flex gap-3">
                  <button 
                    onClick={() => handleFeedback(true)}
                    className="flex-1 py-2.5 bg-accent-purple text-white rounded-xl text-xs font-bold"
                  >
                    Yes, valuable!
                  </button>
                  <button 
                    onClick={() => handleFeedback(false)}
                    className="flex-1 py-2.5 bg-white/10 text-white rounded-xl text-xs font-bold"
                  >
                    Not really
                  </button>
                </div>
              </motion.section>
            )}
          </AnimatePresence>

          <section>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <Calendar className="w-5 h-5 text-accent" />
                Upcoming Events
              </h3>
              <Link to="/events" className="text-accent text-sm font-medium flex items-center gap-1">
                View all <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            
            <div className="space-y-4">
              {upcomingEvents.length > 0 ? upcomingEvents.map((event) => (
                <div key={event.id} className="card group hover:border-accent/40 transition-colors">
                  <div className="flex justify-between items-start mb-3">
                    <span className="text-xs font-bold uppercase tracking-widest text-accent bg-accent/10 px-2 py-1 rounded-md">
                      {format(new Date(event.dateTime), 'MMM d, h:mm a')}
                    </span>
                    <div className="flex items-center gap-1 text-white/40 text-xs">
                      <Users className="w-3 h-3" />
                      {event.attendees.length}/{event.attendeeLimit}
                    </div>
                  </div>
                  <h4 className="font-bold text-lg mb-1 group-hover:text-accent transition-colors">{event.title}</h4>
                  <p className="text-white/50 text-sm flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {event.location}
                  </p>
                </div>
              )) : (
                <div className="card text-center py-12 text-white/30 italic">
                  No upcoming events found.
                </div>
              )}
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-green-500" />
                Network Insights
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="card p-4">
                <p className="text-[10px] uppercase tracking-widest text-white/40 mb-1">Growth</p>
                <div className="flex items-end gap-2">
                  <span className="text-2xl font-bold">+{recentMonthConnections}</span>
                  <span className="text-[10px] text-green-500 mb-1">this month</span>
                </div>
              </div>
              <div className="card p-4">
                <p className="text-[10px] uppercase tracking-widest text-white/40 mb-1">Potential</p>
                <div className="flex items-end gap-2">
                  <span className="text-2xl font-bold">3</span>
                  <span className="text-[10px] text-accent mb-1">matches</span>
                </div>
              </div>
            </div>
          </section>

          {profile?.checkedInEventId && lastEventConnections > 0 && (
            <section className="bg-accent/10 border border-accent/20 rounded-3xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-accent rounded-2xl flex items-center justify-center">
                  <MessageSquare className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h4 className="font-bold text-sm">Post-Event Follow-up</h4>
                  <p className="text-xs text-white/60">You connected with {lastEventConnections} founders!</p>
                </div>
              </div>
              <div className="flex gap-3">
                <Link to="/network" className="flex-1 py-2.5 bg-accent text-white rounded-xl text-xs font-bold text-center">
                  Message Them
                </Link>
                <Link to="/network" className="flex-1 py-2.5 bg-white/10 text-white rounded-xl text-xs font-bold text-center">
                  Schedule Meet
                </Link>
              </div>
            </section>
          )}

          <section>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <Users className="w-5 h-5 text-accent-purple" />
                Your Network
              </h3>
              <Link to="/network" className="text-accent text-sm font-medium flex items-center gap-1">
                Manage <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="card flex flex-col items-center justify-center py-8 text-center">
                <span className="text-3xl font-bold mb-1">{connectionCount}</span>
                <span className="text-xs uppercase tracking-widest text-white/40">Connections</span>
              </div>
              <div className="card flex flex-col items-center justify-center py-8 text-center">
                <span className="text-3xl font-bold mb-1">{eventsAttendedCount}</span>
                <span className="text-xs uppercase tracking-widest text-white/40">Events Attended</span>
              </div>
            </div>
          </section>
        </>
      )}

      {isAdmin && (
        <section className="py-12 text-center">
          <div className="w-20 h-20 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <ShieldCheck className="w-10 h-10 text-accent" />
          </div>
          <h3 className="text-xl font-bold mb-2">Admin Dashboard</h3>
          <p className="text-white/50 mb-8 max-w-xs mx-auto">
            Use the navigation bar to manage users and events.
          </p>
          <Link to="/admin" className="btn-primary inline-flex items-center gap-2">
            Go to Admin Panel <ArrowRight className="w-4 h-4" />
          </Link>
        </section>
      )}
    </div>
  );
};
