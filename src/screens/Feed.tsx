import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, updateDoc, doc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../components/FirebaseProvider';
import { SocialPost } from '../types';
import { Image, Video, Send, Heart, MessageCircle, Share2, MoreVertical } from 'lucide-react';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';

export const Feed: React.FC = () => {
  const { profile } = useAuth();
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [newPostContent, setNewPostContent] = useState('');
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const p = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SocialPost));
      setPosts(p);
    });
    return () => unsubscribe();
  }, []);

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || profile.role !== 'Founder') {
      toast.error("Only Founders can publish trends and updates.");
      return;
    }
    if (!newPostContent.trim()) return;
    
    setPosting(true);
    try {
      await addDoc(collection(db, 'posts'), {
        authorUid: profile.uid,
        authorName: profile.fullName,
        authorRole: profile.startupName ? `${profile.startupName} • ${profile.role}` : profile.role,
        authorPhotoUrl: profile.photoUrl || '',
        content: newPostContent,
        likes: [],
        commentsCount: 0,
        createdAt: new Date().toISOString()
      });
      setNewPostContent('');
      toast.success("Post published!");
    } catch (e) {
      toast.error("Failed to post update.");
    } finally {
      setPosting(false);
    }
  };

  const handleLike = async (postId: string, currentLikes: string[]) => {
    if (!profile) return;
    const isLiked = currentLikes.includes(profile.uid);
    try {
      await updateDoc(doc(db, 'posts', postId), {
        likes: isLiked ? arrayRemove(profile.uid) : arrayUnion(profile.uid)
      });
    } catch (error) {
       toast.error("Could not process like.");
    }
  };

  const sharePost = async (text: string) => {
    if (navigator.share) {
      await navigator.share({
        title: 'FounderLink Trend',
        text: text,
        url: window.location.href,
      }).catch(console.error);
    } else {
      toast.info("Sharing not supported on this device.");
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <header className="px-2">
        <h2 className="text-2xl font-bold mb-1">Founder Trends</h2>
        <p className="text-white/50 text-sm">Real-time updates from verified founders.</p>
      </header>

      {/* Post Creation (Founders Only) */}
      {profile?.role === 'Founder' && (
        <form onSubmit={handlePost} className="card p-5 space-y-4 shadow-xl border-accent/20 border z-10 sticky top-0 bg-surface/95 backdrop-blur">
           <div className="flex gap-3">
              <div className="w-10 h-10 rounded-full border border-white/10 overflow-hidden shrink-0">
                 <img src={profile.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.uid}`} alt="" className="w-full h-full object-cover" />
              </div>
              <textarea 
                className="input-field flex-1 min-h-[60px] py-3 text-sm placeholder:text-white/30 resize-none bg-transparent border-none p-0 focus:ring-0"
                placeholder="Share a recent trend, milestone, or product update..."
                value={newPostContent}
                onChange={e => setNewPostContent(e.target.value)}
              />
           </div>
           <div className="flex items-center justify-between pt-2 border-t border-white/5">
              <div className="flex gap-4 px-2">
                 <button type="button" onClick={() => toast.info("Firebase Storage billing upgrade required for Media Uploads")} className="text-white/40 hover:text-accent transition-colors">
                    <Image className="w-5 h-5" />
                 </button>
                 <button type="button" onClick={() => toast.info("Firebase Storage billing upgrade required for Media Uploads")} className="text-white/40 hover:text-accent transition-colors">
                    <Video className="w-5 h-5" />
                 </button>
              </div>
              <button 
                type="submit" disabled={posting || !newPostContent.trim()}
                className="bg-accent hover:bg-blue-600 text-white px-5 py-2 rounded-full text-sm font-bold flex items-center gap-2 disabled:opacity-50 transition-all"
              >
                 <Send className="w-4 h-4" /> Post
              </button>
           </div>
        </form>
      )}

      {/* Feed List */}
      <div className="space-y-4 pt-2">
        <AnimatePresence>
          {posts.map((post) => (
             <motion.div 
               key={post.id}
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               className="card p-0 overflow-hidden group border-white/5"
             >
                {/* Author Header */}
                <div className="p-4 flex gap-3 items-center">
                   <div className="w-12 h-12 rounded-full border border-white/10 overflow-hidden shrink-0 bg-surface">
                     <img src={post.authorPhotoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${post.authorUid}`} alt="" className="w-full h-full object-cover" />
                   </div>
                   <div className="flex-1">
                      <h4 className="font-bold text-sm text-white group-hover:text-accent transition-colors">{post.authorName}</h4>
                      <p className="text-[10px] text-white/40 uppercase tracking-widest">{post.authorRole}</p>
                   </div>
                   <div className="text-right">
                      <p className="text-[10px] text-white/30">{formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}</p>
                      <button className="text-white/20 hover:text-white mt-1"><MoreVertical className="w-4 h-4" /></button>
                   </div>
                </div>

                {/* Content */}
                <div className="px-4 pb-4">
                   <p className="text-white/80 text-sm whitespace-pre-wrap leading-relaxed">{post.content}</p>
                </div>

                {/* Media Placeholder if URL exists */}
                {post.mediaUrl && (
                   <div className="w-full h-48 bg-white/5">
                      <img src={post.mediaUrl} alt="Post Media" className="w-full h-full object-cover" />
                   </div>
                )}

                {/* Action Bar */}
                <div className="px-4 py-3 flex gap-6 border-t border-white/5 bg-white/[0.02]">
                   <button 
                     onClick={() => handleLike(post.id, post.likes)} 
                     className={`flex items-center gap-2 text-xs font-bold transition-all ${post.likes.includes(profile?.uid || '') ? 'text-red-500' : 'text-white/50 hover:text-white'}`}
                   >
                     <Heart className={`w-5 h-5 ${post.likes.includes(profile?.uid || '') ? 'fill-red-500' : ''}`} /> 
                     {post.likes.length > 0 && post.likes.length}
                   </button>
                   <button className="flex items-center gap-2 text-white/50 hover:text-white text-xs font-bold transition-colors">
                     <MessageCircle className="w-5 h-5" /> 
                     {post.commentsCount > 0 && post.commentsCount}
                   </button>
                   <button onClick={() => sharePost(post.content)} className="flex items-center gap-2 text-white/50 hover:text-white text-xs font-bold transition-colors ml-auto">
                     <Share2 className="w-5 h-5" />
                   </button>
                </div>
             </motion.div>
          ))}
          {posts.length === 0 && (
            <div className="text-center py-20 text-white/30">
              <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p>No trends published yet.</p>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
