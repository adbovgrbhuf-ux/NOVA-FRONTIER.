export const LANGUAGES = ['en', 'ar', 'tr'];

const TEXT = {
  en: { gameTitle: 'NOVA FRONTIER', protocol: 'MISSION PROTOCOL', start: 'ENTER THE FRONTIER', commander: 'COMMANDER', objective: 'ACTIVE OBJECTIVE', move: 'Move', interact: 'Interact', signalRecovered: 'Signal data recovered', outOfRange: 'SIGNAL BEACON OUT OF RANGE', saveReady: 'Local progress saved', chapter: 'CHAPTER', mission: 'MISSION' },
  ar: { gameTitle: 'NOVA FRONTIER', protocol: 'بروتوكول المهمة', start: 'ابدأ الرحلة', commander: 'القائد', objective: 'الهدف الحالي', move: 'تحرّك', interact: 'تفاعل', signalRecovered: 'تم استرداد بيانات الإشارة', outOfRange: 'منارة الإشارة خارج النطاق', saveReady: 'تم حفظ التقدم محليًا', chapter: 'الفصل', mission: 'المهمة' },
  tr: { gameTitle: 'NOVA FRONTIER', protocol: 'GÖREV PROTOKOLÜ', start: 'KEŞFE BAŞLA', commander: 'KOMUTAN', objective: 'AKTİF HEDEF', move: 'Hareket', interact: 'Etkileşim', signalRecovered: 'Sinyal verileri kurtarıldı', outOfRange: 'Sinyal işaretçisi menzil dışında', saveReady: 'İlerleme yerel olarak kaydedildi', chapter: 'BÖLÜM', mission: 'GÖREV' }
};

export function translate(key, language = 'en') {
  return TEXT[language]?.[key] ?? TEXT.en[key] ?? key;
}

export function applyLanguage(language = 'en') {
  const safeLanguage = LANGUAGES.includes(language) ? language : 'en';
  document.documentElement.lang = safeLanguage;
  document.documentElement.dir = safeLanguage === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach(element => {
    element.textContent = translate(element.dataset.i18n, safeLanguage);
  });
  return safeLanguage;
}
