import React from 'react';
import { useAuth } from '../components/FirebaseProvider';
import { auth } from '../firebase';
import { ShieldCheck, Clock, XCircle, LogOut } from 'lucide-react';
import { motion } from 'framer-motion';

export const VerificationPending: React.FC = () => {
  const { profile } = useAuth();

  const handleLogout = () => auth.signOut();

  return (
    <div className="min-h-screen bg-primary flex flex-col items-center justify-center px-6 text-center">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="card max-w-sm w-full"
      >
        {profile?.verificationStatus === 'pending' ? (
          <>
            <div className="w-20 h-20 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <Clock className="w-10 h-10 text-accent animate-pulse" />
            </div>
            <h2 className="text-2xl font-bold mb-4">Verification Pending</h2>
            <p className="text-white/50 mb-8">
              Our team is manually reviewing your LinkedIn profile and startup details. This usually takes 24-48 hours.
            </p>
          </>
        ) : profile?.verificationStatus === 'rejected' ? (
          <>
            <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <XCircle className="w-10 h-10 text-red-500" />
            </div>
            <h2 className="text-2xl font-bold mb-4">Verification Rejected</h2>
            <p className="text-white/50 mb-8">
              Unfortunately, your profile doesn't meet our current criteria for the founder network.
            </p>
          </>
        ) : (
          <>
            <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <ShieldCheck className="w-10 h-10 text-green-500" />
            </div>
            <h2 className="text-2xl font-bold mb-4">You're Verified!</h2>
            <p className="text-white/50 mb-8">
              Welcome to the network. You can now access all features.
            </p>
            <button 
              onClick={() => window.location.href = '/'}
              className="btn-primary w-full mb-4"
            >
              Enter Dashboard
            </button>
          </>
        )}

        <button 
          onClick={handleLogout}
          className="btn-outline w-full flex items-center justify-center gap-2"
        >
          <LogOut className="w-5 h-5" />
          Sign Out
        </button>
      </motion.div>
    </div>
  );
};
