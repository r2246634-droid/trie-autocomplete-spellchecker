const generalWords = [
  ['algoritma', 96, 'Teknoloji'], ['analiz', 88, 'Akademik'], ['araştırma', 84, 'Akademik'],
  ['ağaç', 71, 'Bilim'], ['bilgi', 99, 'Günlük'], ['bilgisayar', 95, 'Teknoloji'],
  ['bilim', 91, 'Akademik'], ['çalışma', 89, 'Günlük'], ['çözüm', 86, 'Akademik'],
  ['deney', 69, 'Bilim'], ['doğa', 78, 'Bilim'], ['dünya', 93, 'Günlük'],
  ['eğitim', 91, 'Akademik'], ['evren', 76, 'Bilim'], ['fikir', 83, 'Günlük'],
  ['gelecek', 85, 'Günlük'], ['gelişim', 81, 'Akademik'], ['günlük', 82, 'Günlük'],
  ['hayat', 99, 'Günlük'], ['insan', 100, 'Günlük'], ['iletişim', 85, 'Günlük'],
  ['istatistik', 71, 'Akademik'], ['kitap', 95, 'Günlük'], ['kültür', 86, 'Akademik'],
  ['mantık', 78, 'Akademik'], ['matematik', 84, 'Bilim'], ['mekanizma', 63, 'Bilim'],
  ['metin', 88, 'Günlük'], ['model', 82, 'Akademik'], ['müzik', 87, 'Günlük'],
  ['nesne', 75, 'Bilim'], ['öğrenme', 92, 'Akademik'], ['öğrenci', 89, 'Akademik'],
  ['örnek', 91, 'Günlük'], ['program', 86, 'Teknoloji'], ['proje', 90, 'Günlük'],
  ['problem', 88, 'Akademik'], ['sonuç', 95, 'Akademik'], ['sistem', 94, 'Teknoloji'],
  ['sözlük', 72, 'Günlük'], ['tarih', 92, 'Akademik'], ['teknoloji', 97, 'Teknoloji'],
  ['toplum', 89, 'Akademik'], ['uygulama', 90, 'Teknoloji'], ['veri', 99, 'Teknoloji'],
  ['yapay', 89, 'Teknoloji'], ['yazı', 94, 'Günlük'], ['yöntem', 87, 'Akademik'],
  ['zaman', 100, 'Günlük'], ['zeka', 81, 'Bilim']
];

const softwareWords = [
  ['algoritma', 98, 'Programlama'], ['arayüz', 92, 'Programlama'], ['ağaç', 81, 'Veri Yapıları'],
  ['bağlantı', 85, 'Programlama'], ['big-o', 76, 'Veri Yapıları'], ['binary', 77, 'Veri Yapıları'],
  ['bellek', 89, 'Bilgisayar'], ['class', 81, 'Programlama'], ['css', 84, 'Web'],
  ['debug', 79, 'Programlama'], ['dizi', 88, 'Veri Yapıları'], ['düğüm', 83, 'Veri Yapıları'],
  ['fonksiyon', 90, 'Programlama'], ['framework', 79, 'Web'], ['frontend', 82, 'Web'],
  ['git', 91, 'Araçlar'], ['hash', 77, 'Veri Yapıları'], ['html', 89, 'Web'],
  ['javascript', 97, 'Programlama'], ['json', 86, 'Programlama'], ['karmaşıklık', 74, 'Veri Yapıları'],
  ['kuyruk', 81, 'Veri Yapıları'], ['makine öğrenmesi', 87, 'Yapay Zeka'],
  ['metot', 84, 'Programlama'], ['modül', 85, 'Programlama'], ['nesne', 88, 'Programlama'],
  ['node.js', 93, 'Programlama'], ['performans', 90, 'Bilgisayar'], ['pointer', 72, 'Programlama'],
  ['programlama', 100, 'Programlama'], ['python', 95, 'Programlama'], ['recursion', 75, 'Programlama'],
  ['sınıf', 87, 'Programlama'], ['stack', 83, 'Veri Yapıları'], ['string', 84, 'Programlama'],
  ['tablo', 79, 'Veri Yapıları'], ['test', 92, 'Araçlar'], ['typescript', 89, 'Programlama'],
  ['veri', 99, 'Veri Yapıları'], ['veritabanı', 94, 'Veri Yapıları'], ['web', 96, 'Web'],
  ['yapay zeka', 94, 'Yapay Zeka'], ['yığın', 80, 'Veri Yapıları']
];

const generalRoots = ['bilgi', 'doğa', 'insan', 'kitap', 'zaman', 'öğren', 'araştır', 'yaşam', 'bilim', 'toplum'];
const softwareRoots = ['algoritma', 'veri', 'kod', 'yazılım', 'program', 'sistem', 'düğüm', 'fonksiyon', 'model', 'makine'];
const endings = ['cı', 'sal', 'lık', 'leme', 'sel', 'li', 'siz', 'daş', 'lama', 'matik'];

/**
 * Builds an exact-size deterministic data set with unique benchmark entries.
 * @param {'general'|'software'} mode
 * @param {number} count
 * @returns {Array<[string, number, string]>}
 */
export function createDataset(mode = 'general', count = 100) {
  const base = mode === 'software' ? softwareWords : generalWords;
  const roots = mode === 'software' ? softwareRoots : generalRoots;
  const categories = mode === 'software'
    ? ['Programlama', 'Veri Yapıları', 'Web', 'Yapay Zeka']
    : ['Günlük', 'Akademik', 'Bilim', 'Teknoloji'];
  const words = base.slice(0, count);
  const seen = new Set(words.map(([word]) => word));
  let index = 0;
  while (words.length < count) {
    const root = roots[index % roots.length];
    const ending = endings[Math.floor(index / roots.length) % endings.length];
    const round = Math.floor(index / (roots.length * endings.length));
    const generated = `${root}${ending}${round ? round + 1 : ''}`;
    if (!seen.has(generated)) {
      seen.add(generated);
      words.push([
        generated,
        15 + ((index * 37) % 80),
        categories[index % categories.length]
      ]);
    }
    index += 1;
  }
  return words;
}

export const datasetOptions = {
  general: generalWords,
  software: softwareWords
};
