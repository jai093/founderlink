import React, { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, orderBy, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../components/FirebaseProvider';
import { Notification } from '../types';
import { Bell, Calendar, Users, Info, CheckCircle2, ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';

export const Notifications: React.FC = () => {
  const { profile } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (!profile) return;

    const q = query(
      collection(db, 'notifications'),
      where('uid', '==', profile.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setNotifications(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Notification)));
      setLoading(false);
    }, (error) => {
      console.error("Notifications listener error:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [profile]);

  const markAsRead = async (id: string) => {
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true });
    } catch (error) {
      console.error("Failed to mark as read", error);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'event_update': return <Calendar className="w-5 h-5 text-accent" />;
      case 'connection': return <Users className="w-5 h-5 text-green-500" />;
      default: return <Info className="w-5 h-5 text-white/40" />;
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="p-2 bg-white/5 rounded-xl">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-2xl font-bold">Notifications</h2>
          <p className="text-white/40 text-sm">Stay updated with your network.</p>
        </div>
      </header>

      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {notifications.map((notif) => (
            <motion.div
              key={notif.id}
              layout
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={() => markAsRead(notif.id)}
              className={`card p-4 flex gap-4 cursor-pointer transition-all ${!notif.read ? 'border-accent/40 bg-accent/5' : 'opacity-60'}`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${!notif.read ? 'bg-accent/20' : 'bg-white/5'}`}>
                {getIcon(notif.type)}
              </div>
              <div className="space-y-1 flex-1">
                <div className="flex justify-between items-start">
                  <h4 className="font-bold text-sm">{notif.title}</h4>
                  <span className="text-[10px] text-white/30">{format(new Date(notif.createdAt), 'MMM d, h:mm a')}</span>
                </div>
                <p className="text-xs text-white/60 leading-relaxed">{notif.message}</p>
                {notif.link && (
                  <Link to={notif.link} className="inline-block mt-2 text-[10px] font-bold text-accent uppercase tracking-widest">
                    View Details
                  </Link>
                )}
              </div>
              {!notif.read && (
                <div className="w-2 h-2 bg-accent rounded-full mt-2" />
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {!loading && notifications.length === 0 && (
          <div className="text-center py-20 text-white/20">
            <Bell className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p>No notifications yet.</p>
          </div>
        )}
      </div>
    </div>
  );
};
