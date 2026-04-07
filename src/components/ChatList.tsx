import { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { collection, query, onSnapshot, orderBy, setDoc, doc, serverTimestamp, getDocs, where } from 'firebase/firestore';
import { db, logout, handleFirestoreError, OperationType } from '../firebase';
import { motion } from 'framer-motion';
import { LogOut, Search, Plus, User as UserIcon, Settings } from 'lucide-react';

interface ChatListProps {
  user: User;
  onOpenChat: (chatId: string, name: string) => void;
  onOpenProfile: () => void;
}

export default function ChatList({ user, onOpenChat, onOpenProfile }: ChatListProps) {
  const [chats, setChats] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [currentUserData, setCurrentUserData] = useState<any>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    // Listen to current user data
    const userUnsub = onSnapshot(doc(db, 'users', user.uid), (doc) => {
      if (doc.exists()) {
        setCurrentUserData(doc.data());
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
    });

    // Listen to chats where user is participant
    const q = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', user.uid),
      orderBy('updatedAt', 'desc')
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const chatData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setChats(chatData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'chats');
    });

    // Fetch all users for starting new chats
    const fetchUsers = async () => {
      try {
        const usersSnap = await getDocs(collection(db, 'users'));
        setUsers(usersSnap.docs.map(d => d.data()).filter(u => u.uid !== user.uid));
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'users');
      }
    };
    fetchUsers();

    return () => {
      unsubscribe();
      userUnsub();
    };
  }, [user.uid]);

  const startChat = async (otherUser: any) => {
    // Check if chat already exists
    const existingChat = chats.find(c => c.participants.includes(otherUser.uid));
    if (existingChat) {
      onOpenChat(existingChat.id, otherUser.displayName);
      return;
    }

    // Create new chat
    try {
      const chatId = [user.uid, otherUser.uid].sort().join('_');
      await setDoc(doc(db, 'chats', chatId), {
        participants: [user.uid, otherUser.uid],
        updatedAt: serverTimestamp(),
        lastMessage: '',
      });
      onOpenChat(chatId, otherUser.displayName);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'chats');
    }
  };

  const filteredUsers = users.filter(u => {
    const searchTerm = search.toLowerCase().replace('@', '');
    return u.displayName?.toLowerCase().includes(searchTerm) || 
           u.username?.toLowerCase().includes(searchTerm);
  });

  return (
    <div className="flex-1 flex flex-col bg-black w-full h-full overflow-hidden">
      {/* Header */}
      <header className="px-4 pt-12 pb-4 border-b border-gray-900 flex items-center justify-between sticky top-0 bg-black/80 backdrop-blur-xl z-10">
        <button onClick={onOpenProfile} className="flex items-center space-x-3 text-left group">
          <div className="w-10 h-10 rounded-full bg-gray-900 border border-gray-800 overflow-hidden relative">
            {currentUserData?.photoURL || user.photoURL ? (
              <img src={currentUserData?.photoURL || user.photoURL} alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <UserIcon className="w-6 h-6 m-2 text-gray-500" />
            )}
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <Settings className="w-4 h-4 text-white" />
            </div>
          </div>
          <div>
            <h2 className="font-bold text-white leading-tight">{currentUserData?.displayName || user.displayName}</h2>
            <p className="text-xs text-emerald-500 font-mono">
              {currentUserData?.username ? `@${currentUserData.username}` : 'NEXUS_ONLINE'}
            </p>
          </div>
        </button>
        <button onClick={logout} className="p-2 text-gray-500 hover:text-white transition-colors">
          <LogOut className="w-5 h-5" />
        </button>
      </header>

      {/* Search */}
      <div className="px-4 py-4">
        <div className="relative">
          <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input 
            type="text"
            placeholder="Поиск по имени или @username..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-gray-900 border border-gray-800 rounded-xl py-3 pl-10 pr-4 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 transition-colors font-mono text-sm"
          />
        </div>
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto px-2 pb-20">
        {search ? (
          <div className="space-y-1 mt-2">
            <p className="px-2 text-xs font-mono text-gray-500 uppercase mb-2">Глобальный поиск</p>
            {filteredUsers.length === 0 && (
              <div className="text-center py-10 text-gray-500 text-sm">
                Пользователь не найден
              </div>
            )}
            {filteredUsers.map(u => (
              <motion.button
                key={u.uid}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                onClick={() => startChat(u)}
                className="w-full flex items-center space-x-3 p-3 rounded-xl hover:bg-gray-900 transition-colors text-left"
              >
                <div className="w-10 h-10 rounded-full bg-gray-800 overflow-hidden flex-shrink-0">
                  {u.photoURL ? <img src={u.photoURL} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : <UserIcon className="w-5 h-5 m-2.5 text-gray-500" />}
                </div>
                <div className="flex-1 overflow-hidden">
                  <h4 className="font-medium text-white truncate">{u.displayName}</h4>
                  {u.username && <p className="text-xs text-emerald-500 font-mono truncate">@{u.username}</p>}
                </div>
                <Plus className="w-5 h-5 text-emerald-500 flex-shrink-0" />
              </motion.button>
            ))}
          </div>
        ) : (
          <div className="space-y-1 mt-2">
            <p className="px-2 text-xs font-mono text-gray-500 uppercase mb-2">Активные диалоги</p>
            {chats.length === 0 && (
              <div className="text-center py-10 text-gray-500 text-sm">
                Нет активных диалогов.<br/>Воспользуйтесь поиском.
              </div>
            )}
            {chats.map(chat => {
              const otherUserId = chat.participants.find((p: string) => p !== user.uid);
              const otherUser = users.find(u => u.uid === otherUserId);
              
              return (
                <motion.button
                  key={chat.id}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onOpenChat(chat.id, otherUser?.displayName || 'Неизвестный')}
                  className="w-full flex items-center space-x-3 p-3 rounded-xl hover:bg-gray-900 transition-colors text-left"
                >
                  <div className="w-12 h-12 rounded-full bg-gray-800 overflow-hidden flex-shrink-0">
                    {otherUser?.photoURL ? 
                      <img src={otherUser.photoURL} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : 
                      <UserIcon className="w-6 h-6 m-3 text-gray-500" />
                    }
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <div className="flex items-center space-x-2">
                      <h4 className="font-medium text-white truncate">{otherUser?.displayName || 'Загрузка...'}</h4>
                      {otherUser?.username && <span className="text-[10px] text-emerald-500 font-mono px-1.5 py-0.5 bg-emerald-500/10 rounded-md">@{otherUser.username}</span>}
                    </div>
                    <p className="text-sm text-gray-500 truncate mt-0.5">
                      {chat.lastMessage ? 'Сообщение зашифровано' : 'Нет сообщений'}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
