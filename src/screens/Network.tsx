import React, { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../components/FirebaseProvider';
import { UserProfile, Connection } from '../types';
import { Users, Linkedin, Mail, Search, MessageSquare, UserMinus } from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';

interface NetworkUser extends UserProfile {
  connectionContext?: string;
  connectionId: string;
}

export const Network: React.FC = () => {
  const { profile } = useAuth();
  const [connections, setConnections] = useState<NetworkUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (!profile) return;

    const q = query(
      collection(db, 'connections'),
      where('users', 'array-contains', profile.uid)
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const connData = snapshot.docs.map(doc => {
        const data = doc.data() as Connection;
        const otherUid = data.users.find(uid => uid !== profile.uid);
        return { otherUid, context: data.context, connectionId: doc.id };
      }).filter(c => c.otherUid) as { otherUid: string, context: string, connectionId: string }[];

      const uids = connData.map(c => c.otherUid);

      if (uids.length > 0) {
        // Firestore 'in' query limited to 10 elements, for MVP we'll just fetch all or batch
        const usersSnap = await getDocs(query(collection(db, 'users'), where('uid', 'in', uids.slice(0, 10))));
        const users = usersSnap.docs.map(doc => {
          const userData = doc.data() as UserProfile;
          const connMatch = connData.find(c => c.otherUid === userData.uid);
          return { ...userData, connectionContext: connMatch?.context, connectionId: connMatch?.connectionId as string };
        });
        setConnections(users);
      } else {
        setConnections([]);
      }
      setLoading(false);
    }, (error) => {
      console.error("Network connections listener error:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [profile]);

  const filteredConnections = connections.filter(c => 
    c.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.startupName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleRemoveConnection = async (connectionId: string, fullName: string) => {
    if (!confirm(`Are you sure you want to remove ${fullName} from your network?`)) return;
    try {
      await deleteDoc(doc(db, 'connections', connectionId));
      toast.success(`${fullName} has been removed.`);
    } catch (e: any) {
      console.error(e);
      toast.error(`Error: ${e.message}`);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-2xl font-bold mb-2">Your Network</h2>
        <p className="text-white/50 text-sm">Founders you've connected with in the real world.</p>
      </header>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
        <input 
          type="text" 
          placeholder="Search connections..." 
          className="input-field w-full pl-12"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="space-y-4">
        <AnimatePresence mode="popLayout">
          {filteredConnections.map((user) => (
            <motion.div 
              key={user.uid}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="card group"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl border border-white/10 overflow-hidden">
                    <img src={user.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} alt="" className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-lg group-hover:text-accent transition-colors">{user.fullName}</h4>
                      <div className={`w-2 h-2 rounded-full ${
                        user.status === 'open' ? 'bg-green-500' : user.status === 'busy' ? 'bg-yellow-500' : 'bg-blue-500'
                      }`} />
                    </div>
                    <p className="text-white/40 text-sm">{user.startupName} • {user.role}</p>
                    {user.connectionContext && (
                      <p className="text-[10px] text-accent font-medium mt-1 uppercase tracking-wider">{user.connectionContext}</p>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <a 
                    href={user.linkedinUrl || '#'} 
                    target="_blank" 
                    rel="noreferrer"
                    className="p-2 bg-white/5 hover:bg-accent/20 text-white/40 hover:text-accent rounded-lg transition-all"
                    title="LinkedIn"
                  >
                    <Linkedin className="w-5 h-5" />
                  </a>
                  {user.email && (
                     <a 
                       href={`mailto:${user.email}?subject=Intro via FounderLink`} 
                       className="p-2 bg-white/5 hover:bg-yellow-500/20 text-white/40 hover:text-yellow-500 rounded-lg transition-all"
                       title="Email Important Documents"
                     >
                       <Mail className="w-5 h-5" />
                     </a>
                  )}
                  <Link 
                    to={`/chat/${user.connectionId}`}
                    className="p-2 bg-white/5 hover:bg-green-500/20 text-white/40 hover:text-green-500 rounded-lg transition-all"
                    title="Secure Chat"
                  >
                    <MessageSquare className="w-5 h-5" />
                  </Link>
                  <button  
                    onClick={() => handleRemoveConnection(user.connectionId, user.fullName)}
                    className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-500/60 hover:text-red-500 rounded-lg transition-all"
                    title="Remove Connection"
                  >
                    <UserMinus className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 mb-6">
                {user.skills?.map(skill => (
                  <span key={skill} className="px-2 py-1 bg-white/5 border border-white/5 rounded-md text-[10px] font-bold uppercase tracking-wider text-white/40">
                    {skill}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button className="btn-outline py-2 text-xs flex items-center justify-center gap-2">
                  <Mail className="w-4 h-4" />
                  Email
                </button>
                <button className="btn-primary py-2 text-xs flex items-center justify-center gap-2">
                  <MessageSquare className="w-4 h-4" />
                  Chat
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {!loading && filteredConnections.length === 0 && (
          <div className="text-center py-20 text-white/20">
            <Users className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p>No connections found yet.</p>
          </div>
        )}
      </div>
    </div>
  );
};
