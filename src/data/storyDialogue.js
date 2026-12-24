export const OPENING_CINEMATIC = [
  { speaker: 'NOVA AI', en: 'Unidentified transmission detected beyond the mapped frontier.', ar: 'تم رصد إرسال مجهول خلف حدود المناطق المرسومة على الخريطة.', tr: 'Haritalanmış sınırların ötesinde tanımlanamayan bir sinyal algılandı.' },
  { speaker: 'Adrian', en: 'Commander, the signal is repeating. It is not coming from any registered station.', ar: 'أيها القائد، الإشارة تتكرر. مصدرها ليس أي محطة مسجلة لدينا.', tr: 'Komutanım, sinyal tekrarlanıyor. Kayıtlı hiçbir istasyondan gelmiyor.' },
  { speaker: 'Elena', en: 'The pattern is structured. Someone—or something—wanted it to be found.', ar: 'النمط منظم. هناك من أراد أن نعثر عليه، أو شيء ما.', tr: 'Bu örüntü düzenli. Birisi ya da bir şey bulunmasını istemiş.' },
  { speaker: 'Marcus', en: 'The engines are ready. I can hold the new course, but the route is uncharted.', ar: 'المحركات جاهزة. أستطيع تثبيت المسار الجديد، لكن الطريق غير مستكشف.', tr: 'Motorlar hazır. Yeni rotayı koruyabilirim ama bu bölge keşfedilmedi.' },
  { speaker: 'Sarah', en: 'I recommend keeping the away team together until we know what is waiting there.', ar: 'أوصي ببقاء فريق الاستكشاف معًا حتى نعرف ما الذي ينتظرنا هناك.', tr: 'Orada ne olduğunu öğrenene kadar keşif ekibinin birlikte kalmasını öneriyorum.' },
  { speaker: 'Abdullah', en: 'NOVA-01, set course for the signal. We find its source, and we bring our crew home.', ar: 'يا NOVA-01، حددي المسار نحو الإشارة. سنعرف مصدرها، وسنعيد طاقمنا سالمًا إلى الوطن.', tr: 'NOVA-01, sinyalin rotasını belirle. Kaynağını bulacağız ve mürettebatımızı sağ salim eve döndüreceğiz.' },
  { speaker: 'NOVA AI', en: 'Course confirmed, Commander. Mission Protocol is now active.', ar: 'تم تأكيد المسار أيها القائد. بروتوكول المهمة أصبح فعالًا الآن.', tr: 'Rota onaylandı Komutanım. Görev Protokolü artık etkin.' }
];

export function getDialogue(language = 'en') {
  return OPENING_CINEMATIC.map(line => ({ speaker: line.speaker, text: line[language] ?? line.en }));
}
