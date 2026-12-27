export const OPENING_CINEMATIC = [
  { speaker: 'NOVA AI', en: 'Unidentified transmission detected beyond the mapped frontier.', ar: 'تم رصد إرسال مجهول خلف حدود المناطق المرسومة على الخريطة.', tr: 'Haritalanmış sınırların ötesinde tanımlanamayan bir sinyal algılandı.' },
  { speaker: 'Adrian', en: 'Commander, the signal is repeating. It is not coming from any registered station.', ar: 'أيها القائد، الإشارة تتكرر. مصدرها ليس أي محطة مسجلة لدينا.', tr: 'Komutanım, sinyal tekrarlanıyor. Kayıtlı hiçbir istasyondan gelmiyor.' },
  { speaker: 'Elena', en: 'The pattern is structured. Someone—or something—wanted it to be found.', ar: 'النمط منظم. هناك من أراد أن نعثر عليه، أو شيء ما.', tr: 'Bu örüntü düzenli. Birisi ya da bir şey bulunmasını istemiş.' },
  { speaker: 'Marcus', en: 'The engines are ready. I can hold the new course, but the route is uncharted.', ar: 'المحركات جاهزة. أستطيع تثبيت المسار الجديد، لكن الطريق غير مستكشف.', tr: 'Motorlar hazır. Yeni rotayı koruyabilirim ama bu bölge keşfedilmedi.' },
  { speaker: 'Sarah', en: 'I recommend keeping the away team together until we know what is waiting there.', ar: 'أوصي ببقاء فريق الاستكشاف معًا حتى نعرف ما الذي ينتظرنا هناك.', tr: 'Orada ne olduğunu öğrenene kadar keşif ekibinin birlikte kalmasını öneriyorum.' },
  { speaker: 'Abdullah', en: 'NOVA-01, set course for the signal. We find its source, and we bring our crew home.', ar: 'يا NOVA-01، حددي المسار نحو الإشارة. سنعرف مصدرها، وسنعيد طاقمنا سالمًا إلى الوطن.', tr: 'NOVA-01, sinyalin rotasını belirle. Kaynağını bulacağız ve mürettebatımızı sağ salim eve döndüreceğiz.' },
  { speaker: 'NOVA AI', en: 'Course confirmed, Commander. Mission Protocol is now active.', ar: 'تم تأكيد المسار أيها القائد. بروتوكول المهمة أصبح فعالًا الآن.', tr: 'Rota onaylandı Komutanım. Görev Protokolü artık etkin.' }
];

function normalizeDialogueLanguage(language) {
  return language === 'ar' || language === 'tr' || language === 'en' ? language : 'en';
}

export function getDialogue(language = 'en') {
  const safeLanguage = normalizeDialogueLanguage(language);
  return OPENING_CINEMATIC.map(line => ({ speaker: line.speaker, text: line[safeLanguage] }));
}

export const FINAL_EPILOGUE = [
  { speaker: 'NOVA AI', en: 'Return vector confirmed. All primary systems are stable.', ar: 'تم تأكيد مسار العودة. جميع الأنظمة الأساسية مستقرة.', tr: 'Dönüş rotası onaylandı. Tüm ana sistemler kararlı.' },
  { speaker: 'Adrian', en: 'Stars ahead, Commander. NOVA-01 is on the way home.', ar: 'النجوم أمامنا أيها القائد. سفينة NOVA-01 في طريق العودة إلى الوطن.', tr: 'Önümüzde yıldızlar var Komutanım. NOVA-01 eve dönüyor.' },
  { speaker: 'Elena', en: 'The archive is secure. What we found here will change our understanding of the frontier.', ar: 'الأرشيف محفوظ. ما اكتشفناه هنا سيغير فهمنا للحدود المجهولة.', tr: 'Arşiv güvende. Burada bulduklarımız sınır hakkındaki anlayışımızı değiştirecek.' },
  { speaker: 'Kareem', en: 'The ancient network is quiet now. Its records will remain with us.', ar: 'أصبحت الشبكة القديمة هادئة الآن. وستبقى سجلاتها محفوظة لدينا.', tr: 'Kadim ağ artık sessiz. Kayıtları bizimle kalacak.' },
  { speaker: 'Marcus', en: 'Engines steady. Power core stable. The ship is ready for the journey.', ar: 'المحركات مستقرة. ونواة الطاقة تعمل بثبات. السفينة جاهزة للرحلة.', tr: 'Motorlar dengeli. Güç çekirdeği kararlı. Gemi yolculuğa hazır.' },
  { speaker: 'Sarah', en: 'Crew accounted for. Everyone is aboard and safe.', ar: 'تم التأكد من سلامة الطاقم. الجميع على متن السفينة وبخير.', tr: 'Mürettebat kontrol edildi. Herkes gemide ve güvende.' },
  { speaker: 'Abdullah', en: 'We came looking for a signal. We are returning with a future worth protecting. NOVA-01, take us home.', ar: 'انطلقنا بحثًا عن إشارة، ونعود ومعنا مستقبل يستحق الحماية. يا NOVA-01، أعيدينا إلى الوطن.', tr: 'Bir sinyali aramak için yola çıktık. Korunmaya değer bir gelecekle dönüyoruz. NOVA-01, bizi eve götür.' },
  { speaker: 'NOVA AI', en: 'Mission Protocol complete, Commander. A new horizon awaits.', ar: 'اكتمل بروتوكول المهمة أيها القائد. أفق جديد ينتظرنا.', tr: 'Görev Protokolü tamamlandı Komutanım. Yeni bir ufuk bizi bekliyor.' }
];

export function getFinalEpilogue(language = 'en') {
  const safeLanguage = normalizeDialogueLanguage(language);
  return FINAL_EPILOGUE.map(line => ({ speaker: line.speaker, text: line[safeLanguage] }));
}
