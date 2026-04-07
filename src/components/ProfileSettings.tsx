import { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { doc, getDoc, updateDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { handleFirestoreError, OperationType } from '../firebase';
import { ChevronLeft, Save, User as UserIcon, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

interface ProfileSettingsProps {
  user: User;
  onBack: () => void;
}

export default function ProfileSettings({ user, onBack }: ProfileSettingsProps) {
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const docRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setDisplayName(data.displayName || '');
          setUsername(data.username || '');
          setPhotoURL(data.photoURL || '');
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, [user.uid]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);
    setSaving(true);

    try {
      // Validate username
      let finalUsername = username.trim().toLowerCase();
      if (finalUsername.startsWith('@')) {
        finalUsername = finalUsername.substring(1);
      }

      if (finalUsername) {
        if (!/^[a-zA-Z]{3,10}$/.test(finalUsername)) {
          throw new Error('Юзернейм должен быть от 3 до 10 символов и содержать только английские буквы.');
        }

        // Check uniqueness
        try {
          const q = query(collection(db, 'users'), where('username', '==', finalUsername));
          const querySnapshot = await getDocs(q);
          
          const isTaken = querySnapshot.docs.some(doc => doc.id !== user.uid);
          if (isTaken) {
            throw new Error('Этот юзернейм уже занят.');
          }
        } catch (error: any) {
          if (error.message === 'Этот юзернейм уже занят.') throw error;
          handleFirestoreError(error, OperationType.LIST, 'users');
        }
      }

      try {
        await updateDoc(doc(db, 'users', user.uid), {
          displayName: displayName.trim(),
          username: finalUsername,
          photoURL: photoURL.trim()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
      }

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message || 'Ошибка при сохранении профиля');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="h-full bg-black flex items-center justify-center"><div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="flex-1 flex flex-col bg-black relative w-full h-full overflow-hidden">
      <header className="px-4 pt-12 pb-4 border-b border-gray-900 flex items-center bg-black/80 backdrop-blur-xl z-20">
        <button onClick={onBack} className="p-2 -ml-2 text-gray-400 hover:text-white transition-colors">
          <ChevronLeft className="w-6 h-6" />
        </button>
        <h2 className="font-bold text-white ml-2">Настройки профиля</h2>
      </header>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="flex justify-center mb-8">
          <div className="w-24 h-24 rounded-full bg-gray-900 border-2 border-emerald-500/30 overflow-hidden flex items-center justify-center">
            {photoURL ? (
              <img src={photoURL} alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <UserIcon className="w-10 h-10 text-gray-500" />
            )}
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start space-x-2 text-red-500 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
          
          {success && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-500 text-sm text-center">
              Профиль успешно обновлен!
            </div>
          )}

          <div className="space-y-2">
            <label className="text-xs font-mono text-gray-500 uppercase">Отображаемое имя</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full bg-gray-900 border border-gray-800 rounded-xl py-3 px-4 text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500/50 transition-colors"
              placeholder="Ваше имя"
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-mono text-gray-500 uppercase">Уникальный юзернейм (@)</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-gray-900 border border-gray-800 rounded-xl py-3 px-4 text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500/50 transition-colors font-mono"
              placeholder="Например: kill"
            />
            <p className="text-[10px] text-gray-600 font-mono">От 3 до 10 символов, только английские буквы.</p>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-mono text-gray-500 uppercase">URL Аватарки</label>
            <input
              type="url"
              value={photoURL}
              onChange={(e) => setPhotoURL(e.target.value)}
              className="w-full bg-gray-900 border border-gray-800 rounded-xl py-3 px-4 text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500/50 transition-colors text-sm"
              placeholder="https://example.com/avatar.jpg"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-emerald-500 text-black font-medium py-3 rounded-xl flex items-center justify-center space-x-2 hover:bg-emerald-400 transition-colors disabled:opacity-50"
          >
            <Save className="w-5 h-5" />
            <span>{saving ? 'Сохранение...' : 'Сохранить изменения'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
