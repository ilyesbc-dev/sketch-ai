import type { ChallengeItem } from '../types';

export const CHALLENGES: ChallengeItem[] = [
  // Animals
  { id: 'cat', category: 'animals', emoji: '🐱', labels: { en: 'Cat', fr: 'Chat', ar: 'قطة' } },
  { id: 'dog', category: 'animals', emoji: '🐶', labels: { en: 'Dog', fr: 'Chien', ar: 'كلب' } },
  { id: 'fish', category: 'animals', emoji: '🐟', labels: { en: 'Fish', fr: 'Poisson', ar: 'سمكة' } },
  { id: 'bird', category: 'animals', emoji: '🐦', labels: { en: 'Bird', fr: 'Oiseau', ar: 'طائر' } },
  { id: 'butterfly', category: 'animals', emoji: '🦋', labels: { en: 'Butterfly', fr: 'Papillon', ar: 'فراشة' } },
  { id: 'rabbit', category: 'animals', emoji: '🐰', labels: { en: 'Rabbit', fr: 'Lapin', ar: 'أرنب' } },
  { id: 'duck', category: 'animals', emoji: '🦆', labels: { en: 'Duck', fr: 'Canard', ar: 'بطة' } },
  { id: 'snake', category: 'animals', emoji: '🐍', labels: { en: 'Snake', fr: 'Serpent', ar: 'ثعبان' } },

  // Food
  { id: 'apple', category: 'food', emoji: '🍎', labels: { en: 'Apple', fr: 'Pomme', ar: 'تفاحة' } },
  { id: 'banana', category: 'food', emoji: '🍌', labels: { en: 'Banana', fr: 'Banane', ar: 'موزة' } },
  { id: 'pizza', category: 'food', emoji: '🍕', labels: { en: 'Pizza', fr: 'Pizza', ar: 'بيتزا' } },
  { id: 'ice_cream', category: 'food', emoji: '🍦', labels: { en: 'Ice Cream', fr: 'Glace', ar: 'مثلجات' } },
  { id: 'cake', category: 'food', emoji: '🎂', labels: { en: 'Cake', fr: 'Gâteau', ar: 'كعكة' } },
  { id: 'donut', category: 'food', emoji: '🍩', labels: { en: 'Donut', fr: 'Beignet', ar: 'دونات' } },
  { id: 'strawberry', category: 'food', emoji: '🍓', labels: { en: 'Strawberry', fr: 'Fraise', ar: 'فراولة' } },
  { id: 'watermelon', category: 'food', emoji: '🍉', labels: { en: 'Watermelon', fr: 'Pastèque', ar: 'بطيخ' } },

  // Vehicles
  { id: 'car', category: 'vehicles', emoji: '🚗', labels: { en: 'Car', fr: 'Voiture', ar: 'سيارة' } },
  { id: 'airplane', category: 'vehicles', emoji: '✈️', labels: { en: 'Airplane', fr: 'Avion', ar: 'طائرة' } },
  { id: 'bicycle', category: 'vehicles', emoji: '🚲', labels: { en: 'Bicycle', fr: 'Vélo', ar: 'دراجة' } },
  { id: 'bus', category: 'vehicles', emoji: '🚌', labels: { en: 'Bus', fr: 'Bus', ar: 'حافلة' } },
  { id: 'sailboat', category: 'vehicles', emoji: '⛵', labels: { en: 'Sailboat', fr: 'Voilier', ar: 'قارب شراعي' } },
  { id: 'train', category: 'vehicles', emoji: '🚂', labels: { en: 'Train', fr: 'Train', ar: 'قطار' } },
  { id: 'helicopter', category: 'vehicles', emoji: '🚁', labels: { en: 'Helicopter', fr: 'Hélicoptère', ar: 'مروحية' } },

  // Technology
  { id: 'laptop', category: 'technology', emoji: '💻', labels: { en: 'Laptop', fr: 'Ordinateur', ar: 'حاسوب محمول' } },
  { id: 'cell_phone', category: 'technology', emoji: '📱', labels: { en: 'Phone', fr: 'Téléphone', ar: 'هاتف' } },
  { id: 'camera', category: 'technology', emoji: '📷', labels: { en: 'Camera', fr: 'Caméra', ar: 'كاميرا' } },
  { id: 'television', category: 'technology', emoji: '📺', labels: { en: 'Television', fr: 'Télévision', ar: 'تلفاز' } },
  { id: 'keyboard', category: 'technology', emoji: '⌨️', labels: { en: 'Keyboard', fr: 'Clavier', ar: 'لوحة مفاتيح' } },
  { id: 'headphones', category: 'technology', emoji: '🎧', labels: { en: 'Headphones', fr: 'Casque', ar: 'سماعات' } },
  { id: 'light_bulb', category: 'technology', emoji: '💡', labels: { en: 'Light Bulb', fr: 'Ampoule', ar: 'مصباح' } },

  // Everyday Objects
  { id: 'house', category: 'objects', emoji: '🏠', labels: { en: 'House', fr: 'Maison', ar: 'منزل' } },
  { id: 'clock', category: 'objects', emoji: '🕒', labels: { en: 'Clock', fr: 'Horloge', ar: 'ساعة' } },
  { id: 'umbrella', category: 'objects', emoji: '☂️', labels: { en: 'Umbrella', fr: 'Parapluie', ar: 'مظلة' } },
  { id: 'key', category: 'objects', emoji: '🔑', labels: { en: 'Key', fr: 'Clé', ar: 'مفتاح' } },
  { id: 'chair', category: 'objects', emoji: '🪑', labels: { en: 'Chair', fr: 'Chaise', ar: 'كرسي' } },
  { id: 'book', category: 'objects', emoji: '📖', labels: { en: 'Book', fr: 'Livre', ar: 'كتاب' } },
  { id: 'guitar', category: 'objects', emoji: '🎸', labels: { en: 'Guitar', fr: 'Guitare', ar: 'غيتار' } },
  { id: 'cup', category: 'objects', emoji: '☕', labels: { en: 'Cup', fr: 'Tasse', ar: 'كوب' } },

  // Nature
  { id: 'sun', category: 'nature', emoji: '☀️', labels: { en: 'Sun', fr: 'Soleil', ar: 'شمس' } },
  { id: 'tree', category: 'nature', emoji: '🌳', labels: { en: 'Tree', fr: 'Arbre', ar: 'شجرة' } },
  { id: 'flower', category: 'nature', emoji: '🌸', labels: { en: 'Flower', fr: 'Fleur', ar: 'زهرة' } },
  { id: 'cloud', category: 'nature', emoji: '☁️', labels: { en: 'Cloud', fr: 'Nuage', ar: 'سحابة' } },
  { id: 'star', category: 'nature', emoji: '⭐', labels: { en: 'Star', fr: 'Étoile', ar: 'نجمة' } },
  { id: 'lightning', category: 'nature', emoji: '⚡', labels: { en: 'Lightning', fr: 'Éclair', ar: 'برق' } },
  { id: 'moon', category: 'nature', emoji: '🌙', labels: { en: 'Moon', fr: 'Lune', ar: 'قمر' } },
  { id: 'mountain', category: 'nature', emoji: '⛰️', labels: { en: 'Mountain', fr: 'Montagne', ar: 'جبل' } },
  { id: 'rainbow', category: 'nature', emoji: '🌈', labels: { en: 'Rainbow', fr: 'Arc-en-ciel', ar: 'قوس قزح' } },
];

export function pickRandomChallenge(
  excludeId?: string,
  category?: string,
  availableClasses?: string[]
): ChallengeItem {
  let pool = CHALLENGES;
  if (availableClasses && availableClasses.length > 0) {
    const set = new Set(availableClasses.map((c) => c.toLowerCase()));
    const filtered = pool.filter((c) => set.has(c.id.toLowerCase()));
    if (filtered.length > 0) pool = filtered;
  }
  if (category && category !== 'all') {
    const catPool = pool.filter((c) => c.category === category);
    if (catPool.length > 0) pool = catPool;
  }
  if (excludeId && pool.length > 1) {
    pool = pool.filter((c) => c.id !== excludeId);
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

export function calculateScore(
  matched: boolean,
  confidence: number,
  timeUsedSec: number,
  maxTimeSec: number,
  rank: number // 0 = top1, 1 = top2, 2 = top3
): number {
  if (!matched) return 0;
  const base = rank === 0 ? 500 : rank === 1 ? 350 : 250;
  const confBonus = Math.round(confidence * 300);
  const timeRatio = Math.max(0, (maxTimeSec - timeUsedSec) / maxTimeSec);
  const speedBonus = Math.round(timeRatio * 200);
  return base + confBonus + speedBonus;
}
