import React, { useEffect, useState } from 'react';
import { collection, query, onSnapshot, orderBy, addDoc, doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../components/FirebaseProvider';
import { CollaborationPost } from '../types';
import { Briefcase, Plus, Search, Filter, MessageSquare, User, Clock, Send, Tag } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';

export const CollaborationBoard: React.FC = () => {
  const { profile } = useAuth();
  const [posts, setPosts] = useState<CollaborationPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showCreateForm, setShowCreateForm] = useState(false);

  // New Post Form
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<'hiring' | 'cofounder' | 'advice' | 'other'>('hiring');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'collaboration_posts'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setPosts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CollaborationPost)));
      setLoading(false);
    }, (error) => {
      console.error("Collaboration posts listener error:", error);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || profile.verificationStatus !== 'verified') {
      toast.error("Only verified founders can post opportunities.");
      return;
    }
    
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'collaboration_posts'), {
        authorUid: profile.uid,
        authorName: profile.fullName,
        title,
        description,
        category,
        createdAt: new Date().toISOString(),
        applications: []
      });
      toast.success("Opportunity posted!");
      setShowCreateForm(false);
      setTitle('');
      setDescription('');
    } catch (error) {
      toast.error("Failed to post opportunity.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApply = async (postId: string) => {
    if (!profile) return;
    try {
      await updateDoc(doc(db, 'collaboration_posts', postId), {
        applications: arrayUnion(profile.uid)
      });
      toast.success("Application sent!");
    } catch (error) {
      toast.error("Failed to apply.");
    }
  };

  const filteredPosts = posts.filter(post => {
    const matchesSearch = post.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         post.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || post.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-2xl font-bold mb-2">Collaboration Board</h2>
        <p className="text-white/50 text-sm">Discover micro-opportunities and co-founder matches.</p>
      </header>

      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
          <input 
            type="text" 
            placeholder="Search opportunities..." 
            className="input-field w-full pl-12"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button 
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="w-12 h-12 bg-accent text-white rounded-xl flex items-center justify-center shadow-lg shadow-accent/20 transition-transform active:scale-90"
        >
          <Plus className="w-6 h-6" />
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
        {['all', 'hiring', 'cofounder', 'advice', 'other'].map(cat => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest border transition-all whitespace-nowrap ${
              categoryFilter === cat ? 'bg-accent border-accent text-white' : 'bg-white/5 border-white/5 text-white/40'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <AnimatePresence>
        {showCreateForm && (
          <motion.form 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleCreatePost}
            className="card space-y-4 border-accent/40 overflow-hidden"
          >
            <h3 className="font-bold text-sm">Post an Opportunity</h3>
            <input 
              type="text" placeholder="Title (e.g. Need UI designer for MVP)" required
              className="input-field w-full"
              value={title} onChange={e => setTitle(e.target.value)}
            />
            <select 
              className="input-field w-full"
              value={category} onChange={e => setCategory(e.target.value as any)}
            >
              <option value="hiring">Hiring</option>
              <option value="cofounder">Co-founder Match</option>
              <option value="advice">Advice / Mentorship</option>
              <option value="other">Other</option>
            </select>
            <textarea 
              placeholder="Detailed description..." required
              className="input-field w-full min-h-[100px] py-4"
              value={description} onChange={e => setDescription(e.target.value)}
            />
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowCreateForm(false)} className="btn-outline flex-1">Cancel</button>
              <button type="submit" disabled={isSubmitting} className="btn-primary flex-1 flex items-center justify-center gap-2">
                {isSubmitting ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Send className="w-4 h-4" />}
                Post Now
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="space-y-4">
        {filteredPosts.map((post) => (
          <motion.div 
            key={post.id}
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card group"
          >
            <div className="flex justify-between items-start mb-3">
              <span className={`text-[9px] font-bold uppercase tracking-widest px-2 py-1 rounded-md ${
                post.category === 'hiring' ? 'bg-blue-500/10 text-blue-500' :
                post.category === 'cofounder' ? 'bg-accent-purple/10 text-accent-purple' :
                post.category === 'advice' ? 'bg-green-500/10 text-green-500' : 'bg-white/10 text-white/40'
              }`}>
                {post.category}
              </span>
              <div className="flex items-center gap-1 text-[10px] text-white/30">
                <Clock className="w-3 h-3" />
                {format(new Date(post.createdAt), 'MMM d')}
              </div>
            </div>
            
            <h4 className="font-bold text-lg mb-2 group-hover:text-accent transition-colors">{post.title}</h4>
            <p className="text-sm text-white/60 leading-relaxed mb-6">{post.description}</p>
            
            <div className="flex items-center justify-between pt-4 border-t border-white/5">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center">
                  <User className="w-3 h-3 text-white/40" />
                </div>
                <span className="text-xs text-white/40">{post.authorName}</span>
              </div>
              
              <button 
                onClick={() => handleApply(post.id)}
                disabled={post.applications.includes(profile?.uid || '')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  post.applications.includes(profile?.uid || '')
                    ? 'bg-green-500/10 text-green-500 border border-green-500/20'
                    : 'bg-accent text-white hover:bg-blue-600'
                }`}
              >
                {post.applications.includes(profile?.uid || '') ? 'Applied' : 'Connect / Apply'}
              </button>
            </div>
          </motion.div>
        ))}

        {!loading && filteredPosts.length === 0 && (
          <div className="text-center py-20 text-white/20">
            <Briefcase className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p>No opportunities found.</p>
          </div>
        )}
      </div>
    </div>
  );
};
