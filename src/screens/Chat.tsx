import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { collection, query, orderBy, onSnapshot, addDoc, getDoc, doc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../components/FirebaseProvider';
import { Message, UserProfile, Connection } from '../types';
import { Send, ArrowLeft, Mail, FileText, Lock } from 'lucide-react';
import { toast } from 'sonner';

export const Chat: React.FC = () => {
  const { chatId } = useParams<{ chatId: string }>();
  const navigate = useNavigate();
  const { profile } = useAuth();
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [partner, setPartner] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!profile || !chatId) return;

    // Load connection to verify participants and load the intended chat
    const establishChat = async () => {
       try {
          const connSnap = await getDoc(doc(db, 'connections', chatId));
          if (!connSnap.exists()) {
             toast.error("Chat disconnected.");
             navigate('/messages');
             return;
          }
          const connData = connSnap.data() as Connection & { users: string[] };
          if (!connData.users.includes(profile.uid)) {
             toast.error("Unauthorized");
             navigate('/messages');
             return;
          }

          const partnerUid = connData.users.find(u => u !== profile.uid);
          if (partnerUid) {
             const userSnap = await getDoc(doc(db, 'users', partnerUid));
             if (userSnap.exists()) {
                setPartner(userSnap.data() as UserProfile);
             }
          }

          // Ensure Chat Root exists for security rule
          await setDoc(doc(db, 'chats', chatId), { participants: connData.users }, { merge: true });
          
          setLoading(false);
       } catch (e: any) {
         console.error(e);
         toast.error(`Could not load chat: ${e.message}`);
         navigate('/messages');
       }
    };

    establishChat();

    const q = query(collection(db, `chats/${chatId}/messages`), orderBy('createdAt', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message));
      setMessages(msgs);
      setTimeout(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
      }, 100);
    });

    return () => unsubscribe();
  }, [chatId, profile, navigate]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !profile || !chatId) return;
    
    const text = newMessage;
    setNewMessage('');
    
    try {
      await addDoc(collection(db, `chats/${chatId}/messages`), {
        chatId: chatId,
        senderId: profile.uid,
        text,
        read: false,
        createdAt: new Date().toISOString()
      });
    } catch (e) {
      toast.error("Message failed to send. Try again.");
    }
  };

  const handleEmailImportantDocument = () => {
     if (!partner?.email) {
        toast.error("Partner does not have a verified email.");
        return;
     }
     window.location.href = `mailto:${partner.email}?subject=FounderLink Document Transfer: ${profile?.startupName}&body=Hi ${partner.fullName},%0A%0AAttached is the requested document as discussed.%0A%0A Best,%0A${profile?.fullName}`;
  };

  if (loading) {
     return <div className="flex justify-center items-center h-screen"><div className="w-8 h-8 animate-spin border-4 border-accent border-t-transparent rounded-full" /></div>;
  }

  return (
    <div className="flex flex-col h-[100dvh] bg-surface -m-4 sm:-m-8 pb-10">
      {/* Header */}
      <header 
        className="flex items-center gap-4 px-4 pb-3 border-b border-white/5 bg-surface-light sticky top-0 z-10 shrink-0"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 0.75rem)' }}
      >
        <button onClick={() => navigate(-1)} className="p-2 text-white/50 hover:text-white transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-full overflow-hidden shrink-0">
            <img src={partner?.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${partner?.uid}`} alt="" className="w-full h-full object-cover" />
          </div>
          <div className="truncate">
            <h3 className="font-bold text-white leading-tight truncate">{partner?.fullName}</h3>
            <p className="text-[10px] text-accent uppercase tracking-widest truncate">{partner?.startupName}</p>
          </div>
        </div>
        <button onClick={handleEmailImportantDocument} title="Email Important Documents" className="p-2 bg-white/5 rounded-full text-white/50 hover:bg-white/10 hover:text-white transition-colors shrink-0">
           <Mail className="w-5 h-5" />
        </button>
      </header>

      {/* Security Banner */}
      <div className="bg-green-500/10 py-1.5 flex justify-center items-center gap-2 shrink-0">
         <Lock className="w-3 h-3 text-green-500" />
         <span className="text-[10px] text-green-500 font-bold uppercase tracking-widest">Messages are Cloud Secure & Encrypted</span>
      </div>

      {/* Messages View */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={scrollRef}>
        {messages.map((msg, index) => {
          const isMe = msg.senderId === profile?.uid;
          const prevMsg = index > 0 ? messages[index - 1] : null;
          const showAvatar = !prevMsg || prevMsg.senderId !== msg.senderId;

          return (
            <div key={msg.id} className={`flex gap-3 ${isMe ? 'flex-row-reverse' : 'flex-row'} max-w-[85%] ${isMe ? 'ml-auto' : 'mr-auto'}`}>
              <div className="w-8 shrink-0">
                 {!isMe && showAvatar && (
                    <div className="w-8 h-8 rounded-full overflow-hidden">
                       <img src={partner?.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${partner?.uid}`} className="w-full h-full object-cover" alt="" />
                    </div>
                 )}
              </div>
              <div className={`px-4 py-2.5 rounded-2xl break-words ${isMe ? 'bg-accent text-white rounded-tr-sm' : 'bg-white/10 text-white rounded-tl-sm'}`}>
                 <p className="text-sm">{msg.text}</p>
              </div>
            </div>
          );
        })}
        {messages.length === 0 && (
           <div className="h-full flex flex-col items-center justify-center text-white/20 opacity-50 py-20">
              <FileText className="w-12 h-12 mb-4" />
              <p className="font-bold">No messages yet.</p>
              <p className="text-xs max-w-xs text-center mt-2">Send a message to securely negotiate terms, hire, or follow up with {partner?.fullName}.</p>
           </div>
        )}
      </div>

      <form 
         onSubmit={handleSend} 
         className="p-4 border-t border-white/5 bg-surface shrink-0"
         style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 1rem)' }}
      >
         <div className="relative flex items-center bg-white/5 rounded-full border border-white/10 pr-2 pl-4">
            <input 
              type="text"
              placeholder="Secure message..."
              className="bg-transparent border-none text-sm w-full py-3 pr-4 focus:ring-0 placeholder:text-white/30"
              value={newMessage}
              onChange={e => setNewMessage(e.target.value)}
            />
            <button 
              type="submit" 
              disabled={!newMessage.trim() || loading}
              className="p-2 bg-accent rounded-full text-white disabled:opacity-50 transition-opacity hover:bg-blue-600"
            >
               <Send className="w-4 h-4 -ml-0.5" />
            </button>
         </div>
      </form>
    </div>
  );
};
