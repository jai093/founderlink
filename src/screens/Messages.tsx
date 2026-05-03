import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../components/FirebaseProvider';
import { ChatRoom, UserProfile } from '../types';
import { MessageSquare, Search, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';

export const Messages: React.FC = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [chats, setChats] = useState<(ChatRoom & { otherUser?: UserProfile })[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (!profile) return;
    
    // First query: Get all my chat rooms or active connections
    const q = query(
      collection(db, 'connections'),
      where('users', 'array-contains', profile.uid) // Wait, we made them connections! We can just build chats dynamically from mutual connections!
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      // Instead of maintaining a separate "chats" array, we just use their Mutual Connections as the Chat Inbox
      // This immediately connects with their Zap architecture perfectly!
      
      const connectionData = snapshot.docs.map(doc => {
         const data = doc.data();
         const otherUid = data.users.find((u: string) => u !== profile.uid);
         return { id: doc.id, participants: data.users, otherUid };
      }).filter(c => c.otherUid);

      if (connectionData.length === 0) {
        setChats([]);
        setLoading(false);
        return;
      }

      // Fetch user details for these connections
      const uids = connectionData.map(c => c.otherUid as string);
      
      const usersUnsub = onSnapshot(query(collection(db, 'users'), where('uid', 'in', uids.slice(0, 10))), (usersSnap) => {
         const usersMap: Record<string, UserProfile> = {};
         usersSnap.docs.forEach(doc => {
            usersMap[doc.data().uid] = doc.data() as UserProfile;
         });

         const finalChats = connectionData.map(c => ({
            id: c.id,
            participants: c.participants,
            otherUser: usersMap[c.otherUid!]
         })).filter(c => c.otherUser);

         setChats(finalChats);
         setLoading(false);
      });
      return () => usersUnsub();
    });

    return () => unsubscribe();
  }, [profile]);

  const filteredChats = chats.filter(c => 
    c.otherUser?.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.otherUser?.startupName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
     return <div className="flex justify-center items-center py-20"><div className="w-8 h-8 animate-spin border-4 border-accent border-t-transparent rounded-full" /></div>;
  }

  return (
    <div className="space-y-6 pb-20">
      <header>
        <h2 className="text-2xl font-bold mb-2">Messages</h2>
        <p className="text-white/50 text-sm">End-to-End Secure Cloud Chat with your network.</p>
      </header>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
        <input 
          type="text" 
          placeholder="Search conversations..." 
          className="input-field w-full pl-12 bg-white/5 border-white/10"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="space-y-3">
        <AnimatePresence>
           {filteredChats.map(chat => (
              <motion.div 
                key={chat.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={() => navigate(`/chat/${chat.id}`)}
                className="card p-4 flex items-center gap-4 cursor-pointer hover:bg-white/5 transition-colors border border-white/5"
              >
                 <div className="w-14 h-14 rounded-full overflow-hidden shrink-0">
                    <img src={chat.otherUser?.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${chat.otherUser?.uid}`} alt="" className="w-full h-full object-cover" />
                 </div>
                 <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-white truncate">{chat.otherUser?.fullName}</h4>
                    <p className="text-xs text-accent uppercase tracking-widest truncate">{chat.otherUser?.startupName}</p>
                 </div>
                 <ChevronRight className="w-5 h-5 text-white/20" />
              </motion.div>
           ))}
           {filteredChats.length === 0 && (
             <div className="text-center py-20 px-8 text-white/30">
               <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-20" />
               <p>No active conversations found.</p>
               <p className="text-xs mt-2">Zap with founders in the real world to unlock secure chat.</p>
             </div>
           )}
        </AnimatePresence>
      </div>
    </div>
  );
};
