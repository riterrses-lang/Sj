import { useState, useEffect, useRef } from 'react';
import { User } from 'firebase/auth';
import { collection, query, onSnapshot, orderBy, addDoc, serverTimestamp, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { handleFirestoreError, OperationType } from '../firebase';
import { encryptMessage, decryptMessage } from '../lib/encryption';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, Send, ShieldCheck } from 'lucide-react';
import { format } from 'date-fns';

interface ChatRoomProps {
  chatId: string;
  chatName: string;
  user: User;
  onBack: () => void;
}

export default function ChatRoom({ chatId, chatName, user, onBack }: ChatRoomProps) {
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = query(
      collection(db, `chats/${chatId}/messages`),
      orderBy('createdAt', 'asc')
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        decryptedText: decryptMessage(doc.data().text)
      }));
      setMessages(msgs);
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `chats/${chatId}/messages`);
    });

    return () => unsubscribe();
  }, [chatId]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const textToSend = input;
    setInput('');

    const encrypted = encryptMessage(textToSend);
    
    try {
      // Add new message
      await addDoc(collection(db, `chats/${chatId}/messages`), {
        text: encrypted,
        senderId: user.uid,
        createdAt: serverTimestamp()
      });

      // Update chat last message
      await updateDoc(doc(db, 'chats', chatId), {
        lastMessage: encrypted,
        updatedAt: serverTimestamp()
      });

      // Enforce 10 messages limit
      if (messages.length >= 10) {
        const messagesToDelete = messages.slice(0, messages.length - 9);
        for (const msg of messagesToDelete) {
          await deleteDoc(doc(db, `chats/${chatId}/messages`, msg.id));
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `chats/${chatId}/messages`);
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-black relative w-full h-full overflow-hidden">
      {/* Header */}
      <header className="px-4 pt-12 pb-4 border-b border-gray-900 flex items-center justify-between bg-black/80 backdrop-blur-xl z-20">
        <div className="flex items-center space-x-3">
          <button onClick={onBack} className="p-2 -ml-2 text-gray-400 hover:text-white transition-colors">
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div>
            <h2 className="font-bold text-white leading-tight">{chatName}</h2>
            <div className="flex items-center space-x-1 text-xs text-emerald-500 font-mono">
              <ShieldCheck className="w-3 h-3" />
              <span>E2E Защита</span>
            </div>
          </div>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div className="text-center py-4">
          <p className="text-xs font-mono text-gray-600 uppercase tracking-widest">
            История ограничена 10 сообщениями
          </p>
        </div>
        
        <AnimatePresence initial={false}>
          {messages.map((msg, idx) => {
            const isMe = msg.senderId === user.uid;
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div 
                  className={`max-w-[80%] px-4 py-3 rounded-2xl ${
                    isMe 
                      ? 'bg-emerald-500 text-black rounded-tr-sm' 
                      : 'bg-gray-900 text-white border border-gray-800 rounded-tl-sm'
                  }`}
                >
                  <p className="text-sm leading-relaxed break-words">{msg.decryptedText}</p>
                </div>
                <span className="text-[10px] text-gray-600 mt-1 px-1 font-mono">
                  {msg.createdAt?.toDate ? format(msg.createdAt.toDate(), 'HH:mm') : '...'}
                </span>
              </motion.div>
            );
          })}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-3 bg-black border-t border-gray-900 mt-auto">
        <form onSubmit={sendMessage} className="relative flex items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Сообщение..."
            className="w-full bg-gray-900 border border-gray-800 rounded-full py-3 pl-5 pr-12 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 transition-colors"
          />
          <button 
            type="submit"
            disabled={!input.trim()}
            className="absolute right-2 p-2 bg-emerald-500 text-black rounded-full disabled:opacity-50 disabled:bg-gray-800 disabled:text-gray-500 transition-all"
          >
            <Send className="w-4 h-4 ml-0.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
