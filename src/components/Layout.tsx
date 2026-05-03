import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, Calendar, Users, MapPin, User, LogOut, Shield, Briefcase, TrendingUp, MessageSquare } from 'lucide-react';
import { useAuth } from './FirebaseProvider';
import { auth } from '../firebase';
import { cn } from '../lib/utils';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { profile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isAdmin = profile?.isAdmin || profile?.email === 'ssanjay67372@gmail.com';

  const navItems = [
    { icon: Home, label: 'Home', path: '/' },
    { icon: TrendingUp, label: 'Feed', path: '/feed' },
    { icon: Calendar, label: 'Events', path: '/events' },
    { icon: MapPin, label: 'Zap', path: '/nearby' },
    { icon: Users, label: 'Network', path: '/network' },
    { icon: MessageSquare, label: 'Inbox', path: '/messages' },
    { icon: User, label: 'Me', path: '/profile' },
  ];

  if (isAdmin) {
    navItems.push({ icon: Shield, label: 'Admin', path: '/admin' });
  }

  const handleLogout = async () => {
    await auth.signOut();
    navigate('/auth');
  };

  return (
    <div className="min-h-[100dvh] bg-primary flex flex-col overflow-x-hidden">
      <header 
        className="fixed top-0 left-0 right-0 bg-primary/80 backdrop-blur-md border-b border-white/5 z-50 flex items-center justify-between px-6 pb-3"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 0.75rem)' }}
      >
        <Link to="/" className="text-xl font-bold tracking-tighter flex items-center gap-2">
          <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center">
            <Users className="w-5 h-5 text-white" />
          </div>
          FounderLink
        </Link>
        <button 
          onClick={handleLogout}
          className="p-2 hover:bg-white/5 rounded-full transition-colors text-white/60 hover:text-white"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </header>

      <main className="flex-1 pt-[calc(env(safe-area-inset-top)+5rem)] pb-[calc(env(safe-area-inset-bottom)+7rem)] px-6 max-w-2xl mx-auto w-full">
        {children}
      </main>

      <nav 
        className="fixed bottom-0 left-0 right-0 bg-primary/95 backdrop-blur-lg border-t border-white/5 z-50 flex items-center justify-around px-2 pb-[env(safe-area-inset-bottom)] pt-4"
      >
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex flex-col items-center gap-1 transition-all duration-300",
                isActive ? "text-accent" : "text-white/40 hover:text-white/60"
              )}
            >
              <item.icon className={cn("w-6 h-6", isActive && "scale-110")} />
              <span className="text-[10px] font-medium uppercase tracking-widest">{item.label}</span>
              {isActive && (
                <div className="w-1 h-1 bg-accent rounded-full absolute -bottom-1" />
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
};
