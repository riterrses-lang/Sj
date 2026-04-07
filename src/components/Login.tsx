import { motion } from 'framer-motion';
import { loginWithGoogle } from '../firebase';
import { Fingerprint, ShieldCheck, Zap } from 'lucide-react';

export default function Login() {
  const handleLogin = async () => {
    try {
      await loginWithGoogle();
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="h-[100dvh] bg-black flex flex-col items-center justify-center p-6 relative overflow-hidden w-full">
      {/* Background grid effect */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f2937_1px,transparent_1px),linear-gradient(to_bottom,#1f2937_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-20" />
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="z-10 w-full max-w-sm flex flex-col items-center text-center space-y-8"
      >
        <div className="relative">
          <motion.div
            animate={{ 
              boxShadow: ["0px 0px 0px 0px rgba(16,185,129,0)", "0px 0px 40px 10px rgba(16,185,129,0.3)", "0px 0px 0px 0px rgba(16,185,129,0)"]
            }}
            transition={{ duration: 3, repeat: Infinity }}
            className="w-24 h-24 rounded-full bg-gray-900 border border-gray-800 flex items-center justify-center"
          >
            <Fingerprint className="w-12 h-12 text-emerald-500" />
          </motion.div>
        </div>

        <div className="space-y-2">
          <h1 className="text-4xl font-bold tracking-tighter text-white">NEXUS</h1>
          <p className="text-gray-400 font-mono text-sm uppercase tracking-widest">Secure Comms Protocol</p>
        </div>

        <div className="w-full space-y-4 pt-8">
          <div className="flex items-center justify-center space-x-2 text-xs text-emerald-500/80 font-mono">
            <ShieldCheck className="w-4 h-4" />
            <span>E2E Шифрование</span>
            <span className="px-2 text-gray-700">|</span>
            <Zap className="w-4 h-4" />
            <span>120Hz Оптимизация</span>
          </div>

          <button
            onClick={handleLogin}
            className="w-full group relative flex items-center justify-center space-x-3 bg-white text-black px-6 py-4 rounded-2xl font-medium overflow-hidden transition-transform active:scale-95"
          >
            <div className="absolute inset-0 bg-emerald-500 translate-y-[100%] group-hover:translate-y-[0%] transition-transform duration-300 ease-out" />
            <svg className="w-5 h-5 relative z-10 group-hover:text-white transition-colors" viewBox="0 0 24 24">
              <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            <span className="relative z-10 group-hover:text-white transition-colors">Войти через Google</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
