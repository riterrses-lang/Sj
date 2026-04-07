import { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import Login from './components/Login';
import ChatList from './components/ChatList';
import ChatRoom from './components/ChatRoom';
import ProfileSettings from './components/ProfileSettings';
import { motion, AnimatePresence } from 'framer-motion';

export type ViewState = 'list' | 'chat' | 'profile';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<ViewState>('list');
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [activeChatName, setActiveChatName] = useState<string>('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        // Update user profile in Firestore
        try {
          await setDoc(doc(db, 'users', currentUser.uid), {
            uid: currentUser.uid,
            displayName: currentUser.displayName || 'Аноним',
            email: currentUser.email,
            photoURL: currentUser.photoURL,
            lastSeen: serverTimestamp()
          }, { merge: true });
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `users/${currentUser.uid}`);
        }
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  const openChat = (chatId: string, name: string) => {
    setActiveChatId(chatId);
    setActiveChatName(name);
    setView('chat');
  };

  return (
    <div className="h-[100dvh] bg-black text-gray-100 font-sans overflow-hidden flex flex-col w-full">
      <AnimatePresence mode="wait">
        {view === 'list' && (
          <motion.div 
            key="list"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1 flex flex-col h-full w-full"
          >
            <ChatList user={user} onOpenChat={openChat} onOpenProfile={() => setView('profile')} />
          </motion.div>
        )}
        {view === 'chat' && activeChatId && (
          <motion.div 
            key="chat"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="flex-1 flex flex-col h-full w-full"
          >
            <ChatRoom 
              chatId={activeChatId} 
              chatName={activeChatName} 
              user={user} 
              onBack={() => setView('list')} 
            />
          </motion.div>
        )}
        {view === 'profile' && (
          <motion.div 
            key="profile"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="flex-1 flex flex-col h-full w-full"
          >
            <ProfileSettings user={user} onBack={() => setView('list')} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
