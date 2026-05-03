import React, { useEffect, useState, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { collection, query, where, getDocs, addDoc, doc, setDoc, deleteDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../components/FirebaseProvider';
import { UserProfile } from '../types';
import { startScanning, stopBle } from '../lib/ble';
import { triggerHeartbeat, triggerSnap } from '../lib/haptics';
import { Radar, Zap, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

export const Nearby: React.FC = () => {
  const { profile } = useAuth();
  
  const [isScanning, setIsScanning] = useState(true);
  const [connectionState, setConnectionState] = useState<'idle' | 'snapped' | 'connected'>('idle');
  
  // Tracking the closest device via BLE RSSI
  const [targetUid, setTargetUid] = useState<string | null>(null);
  const [targetRssi, setTargetRssi] = useState<number>(-100);
  const [targetProfile, setTargetProfile] = useState<UserProfile | null>(null);
  
  // Debug tracking to see what raw data the scanner is receiving
  const [debugLog, setDebugLog] = useState<string[]>([]);

  // Stop scanning cleanup
  useEffect(() => {
    return () => {
      stopBle().catch(() => {});
    };
  }, []);

  // When scanning changes
  useEffect(() => {
    if (!isScanning || !profile) return;


    let hasSnapped = false;
    
    const currentSessionId = Math.random().toString(36).substring(2, 10);
    
    // Register active scanner presence uniquely for this physical device
    const sessionRef = doc(db, 'nearby_sessions', currentSessionId);
    setDoc(sessionRef, {
      sessionId: currentSessionId,
      uid: profile.uid,
      collisionAt: null,
      timestamp: Date.now()
    }).catch(console.error);

    // Smart Scanner Checker
    let deadScannerCheck: any = setTimeout(() => {
       toast.error("Ensure 'Location Services' is turned ON in your phone settings. Android blocks BLE scanning without it.");
    }, 5000);

    const handleDiscovery = async (discoveredMac: string, rssi: number) => {
      // Clear the warning if we successfully find ANY bluetooth device
      if (deadScannerCheck) {
         clearTimeout(deadScannerCheck);
         deadScannerCheck = null;
      }
      
      if (hasSnapped) return;

      // Update state for radar visuals
      setTargetUid(discoveredMac);
      setTargetRssi(rssi);
      
      setDebugLog(prev => [`Saw: ${discoveredMac} (${rssi}dBm)`, ...prev].slice(0, 5));
      triggerHeartbeat(rssi);

      // The "Snap" Threshold (Physical Contact or very close proximity)
      // Expanded to -50dBm to account for asymmetric antenna strengths across hardware manufacturers
      if (rssi > -50) {
        hasSnapped = true;
        setConnectionState('snapped');
        triggerSnap();
        
        try {
          const myCollisionTime = Date.now();
          
          // 1. Log exactly when my phone felt the touch
          await setDoc(sessionRef, {
             sessionId: currentSessionId,
             uid: profile.uid,
             collisionAt: myCollisionTime,
             timestamp: Date.now()
          });

          // Wait up to 10 seconds for the opposing phone to publish its collision to Firebase
          let matchFound = false;
          
          const unsubscribe = onSnapshot(collection(db, 'nearby_sessions'), async (sessionsSnap) => {
             if (matchFound) return;
             
             let matchedUid: string | null = null;
             
             sessionsSnap.docs.forEach((docSnap) => {
                const data = docSnap.data();
                if (data.sessionId !== currentSessionId && data.collisionAt) {
                   // Extremely wide 30-second window to completely absorb significant System Clock drift on unconnected test devices
                   const timeDiff = Math.abs(data.collisionAt - myCollisionTime);
                   if (timeDiff <= 30000) {
                      matchedUid = data.uid;
                   }
                }
             });

             if (matchedUid) {
                matchFound = true;
                unsubscribe();
                
                try {
                  const usersSnap = await getDocs(query(collection(db, 'users'), where('uid', '==', matchedUid)));
                  if (!usersSnap.empty) {
                    const tProfile = usersSnap.docs[0].data() as UserProfile;
                    setTargetProfile(tProfile);
                    await handleMutualConnection(tProfile);
                  } else {
                    toast.error("Matched user profile missing.");
                    resetScanner();
                  }
                } catch(e) {
                   resetScanner();
                }
             }
          });

          // Timeout if no one matches within 10 seconds
          setTimeout(() => {
             if (!matchFound) {
                unsubscribe();
                toast.error("No synchronized collision found.");
                resetScanner();
             }
          }, 10000);

        } catch (e) {
          toast.error("Failed to Sync Collision");
          resetScanner();
        }
      }
    };

    // Enter Central Mode (Scan blindly for raw signal spikes)
    startScanning(handleDiscovery).catch(console.error);

    return () => {
      hasSnapped = true;
      if (deadScannerCheck) clearTimeout(deadScannerCheck);
      deleteDoc(sessionRef).catch(() => {});
      stopBle();
    };
  }, [isScanning, profile]);

  const resetScanner = () => {
    setIsScanning(false);
    setConnectionState('idle');
    setTargetUid(null);
    setTargetRssi(-100);
    setTargetProfile(null);
    stopBle();
  };

  const handleMutualConnection = async (peer: UserProfile) => {
    if (!profile) return;
    try {
      let eventName = 'General Networking';
      if (profile.checkedInEventId) {
        const eventsSnap = await getDocs(query(collection(db, 'events'), where('id', '==', profile.checkedInEventId)));
        if (!eventsSnap.empty) {
          eventName = eventsSnap.docs[0].data().title;
        }
      }

      // Avoid duplicates
      const existingConnQuery = query(
        collection(db, 'connections'),
        where('users', '==', [profile.uid, peer.uid].sort())
      );
      const existingSnap = await getDocs(existingConnQuery);

      if (!existingSnap.empty) {
        toast.info(`${peer.fullName} is already in your network.`);
      } else if (peer.uid !== "Dev-User-123") {
        await addDoc(collection(db, 'connections'), {
          users: [profile.uid, peer.uid].sort(),
          connectedAt: new Date().toISOString(),
          eventId: profile.checkedInEventId || null,
          eventName: eventName,
          context: `Met via Targeted Zap`
        });

        // Trigger Notification for Follow-Ups
        await addDoc(collection(db, 'notifications'), {
          uid: peer.uid,
          title: `New Connection: ${profile.fullName}`,
          message: `${profile.fullName} just Zapped with you! Tap here to send a follow-up secure chat.`,
          type: 'connection',
          read: false,
          link: '/messages',
          createdAt: new Date().toISOString()
        });
      }

      setTimeout(() => {
         setConnectionState('connected');
      }, 1000); // Small delay to admire the snap animation

      // Reset after success
      setTimeout(() => {
        resetScanner();
      }, 4000);

    } catch (error) {
       toast.error("Failed to finalize connection");
       resetScanner();
    }
  };

  // Calculate radar scale based on RSSI for visual heartbeat
  // RSSI -100 is tiny, RSSI -45 is big
  const radarScale = Math.max(0, Math.min(1.5, (targetRssi + 100) / 55));
  const isNear = targetRssi > -70 && targetRssi <= -45;

  return (
    <div className="relative space-y-8 flex flex-col justify-center min-h-[60vh]">
      {/* iOS NameDrop Ambient Light Animation */}
      <AnimatePresence>
        {connectionState !== 'idle' && (
           <motion.div
             initial={{ opacity: 0 }}
             animate={{ opacity: 1 }}
             exit={{ opacity: 0 }}
             className="absolute inset-0 pointer-events-none -z-10 overflow-hidden"
           >
              <div className="absolute top-1/4 -translate-x-1/2 w-[350px] h-[350px] bg-blue-500/40 rounded-full blur-[100px] animate-pulse [animation-duration:3s]" />
              <div className="absolute top-1/3 right-0 w-[400px] h-[400px] bg-indigo-500/30 rounded-full blur-[100px] animate-pulse [animation-duration:5s]" />
              <div className="absolute bottom-1/4 left-1/4 w-[400px] h-[400px] bg-accent/40 rounded-full blur-[120px] animate-pulse [animation-duration:4s]" />
           </motion.div>
        )}
      </AnimatePresence>

      <header className="text-center z-10 block">
        <h2 className="text-3xl font-bold tracking-tighter mb-2 hidden">Targeted Drop</h2>
      </header>

      <div className="relative flex flex-col items-center justify-center py-20 min-h-[400px]">
        {/* Radar Rings UI */}
        <AnimatePresence>
          {isScanning && connectionState === 'idle' && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
            >
              <div className="w-80 h-80 border-2 border-accent/20 rounded-full animate-ping [animation-duration:2s]" />
              <div className="absolute w-56 h-56 border-2 border-accent/30 rounded-full animate-ping [animation-delay:0.5s] [animation-duration:2s]" />
              
              {/* Dynamic Signal Indicator */}
              {isNear && (
                 <motion.div 
                   animate={{ scale: radarScale }}
                   className="absolute w-24 h-24 bg-accent/20 border-2 border-accent/50 rounded-full flex items-center justify-center"
                 >
                    <div className="w-12 h-12 bg-accent/40 rounded-full animate-pulse" />
                 </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* The Auto-Snapped Profile Overview */}
        <AnimatePresence>
          {connectionState !== 'idle' && targetProfile && (
            <motion.div
              initial={{ opacity: 0, scale: 0.2, y: 100 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, filter: "blur(10px)" }}
              transition={{ type: 'spring', damping: 15, stiffness: 300 }}
              className="absolute z-20 flex flex-col items-center w-full max-w-sm px-4"
            >
              <div className={`w-full bg-surface-light border ${connectionState === 'connected' ? 'border-green-500 shadow-green-500/20' : 'border-accent shadow-accent/40'} border-opacity-50 p-6 rounded-[2rem] shadow-2xl relative overflow-hidden text-center`}>
                
                {/* Background Glow */}
                <div className={`absolute top-0 left-1/2 -translate-x-1/2 w-32 h-32 ${connectionState === 'connected' ? 'bg-green-500/20' : 'bg-accent/20'} rounded-full blur-3xl`} />
                
                <div className="w-24 h-24 mx-auto rounded-full border-4 border-surface overflow-hidden relative shadow-xl mb-4">
                  <img src={targetProfile.photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${targetProfile.uid}`} alt="Profile" className="w-full h-full object-cover" />
                </div>
                
                <h3 className="text-2xl font-bold mb-1">{targetProfile.fullName}</h3>
                <p className="text-accent text-sm font-bold tracking-widest uppercase mb-4">
                  {targetProfile.startupName} • {targetProfile.role}
                </p>

                {connectionState !== 'connected' ? (
                  <div className="py-3 bg-surface rounded-xl font-bold flex items-center justify-center gap-2 animate-pulse">
                     <span className="w-2 h-2 bg-accent rounded-full animate-ping" />
                     Negotiating Connection...
                  </div>
                ) : (
                  <motion.div 
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="py-3 bg-green-500/10 text-green-500 rounded-xl font-bold flex items-center justify-center gap-2 border border-green-500/20"
                  >
                    <CheckCircle2 className="w-5 h-5" /> Connected!
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Central Scan Status Indicator */}
        <motion.div 
          animate={{ opacity: connectionState !== 'idle' ? 0 : 1 }}
          className={`relative z-10 w-32 h-32 rounded-full flex flex-col items-center justify-center gap-2 shadow-2xl bg-accent text-white shadow-accent/40`}
        >
          <Zap className="w-10 h-10 fill-white animate-pulse" />
          <span className="text-[10px] font-bold uppercase tracking-widest text-center px-2">
            Searching...
          </span>
        </motion.div>
      </div>

    </div>
  );
};
