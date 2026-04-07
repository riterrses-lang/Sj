import CryptoJS from 'crypto-js';

// Для демо-целей используем фиксированный ключ, но в реальном приложении
// ключ должен генерироваться и передаваться по защищенному каналу (например, Diffie-Hellman)
// или выводиться из пароля пользователя.
const SECRET_KEY = "nexus-super-secret-key-120hz";

export const encryptMessage = (text: string): string => {
  if (!text) return '';
  return CryptoJS.AES.encrypt(text, SECRET_KEY).toString();
};

export const decryptMessage = (ciphertext: string): string => {
  if (!ciphertext) return '';
  try {
    const bytes = CryptoJS.AES.decrypt(ciphertext, SECRET_KEY);
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch (e) {
    console.error("Decryption failed", e);
    return "🔒 [Ошибка расшифровки]";
  }
};
