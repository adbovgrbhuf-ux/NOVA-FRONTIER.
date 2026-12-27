export const LANGUAGES = ['en', 'ar', 'tr'];

const TEXT = {
  en: { gameTitle: 'NOVA FRONTIER', protocol: 'MISSION PROTOCOL', start: 'ENTER THE FRONTIER', commander: 'COMMANDER', objective: 'ACTIVE OBJECTIVE', move: 'Move', interact: 'Interact', signalRecovered: 'Signal data recovered', outOfRange: 'SIGNAL BEACON OUT OF RANGE', saveReady: 'Local progress saved', chapter: 'CHAPTER', mission: 'MISSION' },
  ar: { gameTitle: 'NOVA FRONTIER', protocol: 'بروتوكول المهمة', start: 'ابدأ الرحلة', commander: 'القائد', objective: 'الهدف الحالي', move: 'تحرّك', interact: 'تفاعل', signalRecovered: 'تم استرداد بيانات الإشارة', outOfRange: 'منارة الإشارة خارج النطاق', saveReady: 'تم حفظ التقدم محليًا', chapter: 'الفصل', mission: 'المهمة' },
  tr: { gameTitle: 'NOVA FRONTIER', protocol: 'GÖREV PROTOKOLÜ', start: 'KEŞFE BAŞLA', commander: 'KOMUTAN', objective: 'AKTİF HEDEF', move: 'Hareket', interact: 'Etkileşim', signalRecovered: 'Sinyal verileri kurtarıldı', outOfRange: 'Sinyal işaretçisi menzil dışında', saveReady: 'İlerleme yerel olarak kaydedildi', chapter: 'BÖLÜM', mission: 'GÖREV' }
};

export function translate(key, language = 'en') {
  const safeLanguage = LANGUAGES.includes(language) ? language : 'en';
  if (typeof key !== 'string') return '';
  return TEXT[safeLanguage]?.[key] ?? TEXT.en[key] ?? key;
}

export function applyLanguage(language = 'en') {
  const safeLanguage = LANGUAGES.includes(language) ? language : 'en';
  if (typeof document === 'undefined' || !document) return safeLanguage;

  const root = document.documentElement;
  if (root) {
    root.lang = safeLanguage;
    root.dir = safeLanguage === 'ar' ? 'rtl' : 'ltr';
  }

  if (typeof document.querySelectorAll === 'function') {
    try {
      document.querySelectorAll('[data-i18n]').forEach(element => {
        if (!element || !element.dataset || typeof element.dataset.i18n !== 'string') return;
        element.textContent = translate(element.dataset.i18n, safeLanguage);
      });
    } catch {
      // Keep the selected language even when the current document is not ready.
    }
  }
  return safeLanguage;
}
