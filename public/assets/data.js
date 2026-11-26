export const palettes = {
  spring: { name: 'Весна', caption: 'Светлая · тёплая · свежая', symbol: '✳', description: 'Солнечные оттенки, свежая зелень и немного коралла. Попробуй соединить мягкую базу с одним сочным акцентом.', colors: ['#F4C989','#ED9784','#AFC4A0','#73B9B3','#D8B766','#F5EAD3'], names: ['Абрикос','Коралл','Фисташка','Бирюза','Мёд','Сливочный'], base: '#fff2dd' },
  summer: { name: 'Лето', caption: 'Мягкое · прохладное · воздушное', symbol: '☼', description: 'Припылённые оттенки розы, лаванды и голубого. Попробуй близкие по насыщенности цвета и мягкие переходы между ними.', colors: ['#B7A1CE','#A7BDCF','#CD9FAF','#91ABA1','#777E9C','#E7E3EB'], names: ['Лаванда','Голубой','Пыльная роза','Шалфей','Серо-синий','Жемчужный'], base: '#eee8f7' },
  autumn: { name: 'Осень', caption: 'Тёплая · глубокая · природная', symbol: '❋', description: 'Терракота, оливковый и оттенки пряностей. Собери уютное сочетание из природных цветов и разных фактур.', colors: ['#BA6B4D','#89936A','#C59D4C','#8D5848','#D4B79C','#5B6B58'], names: ['Терракота','Оливковый','Горчица','Корица','Песочный','Хвоя'], base: '#f3e7dc' },
  winter: { name: 'Зима', caption: 'Прохладная · яркая · контрастная', symbol: '✧', description: 'Глубокий синий, вишнёвый и выразительные акценты. Попробуй контрастную базу с одним ярким цветом.', colors: ['#534997','#B13969','#285871','#246C62','#742D46','#E6E7ED'], names: ['Ирис','Фуксия','Сапфир','Изумруд','Вишня','Ледяной'], base: '#e6e9f5' },
};
export const categories = { all: 'Все вещи', top: 'Верх', bottom: 'Низ', dress: 'Платья', outerwear: 'Верхняя одежда', shoes: 'Обувь', accessory: 'Аксессуары' };
export const weatherSeasons = { all: 'Любой сезон', spring: 'Весна', summer: 'Лето', autumn: 'Осень', winter: 'Зима' };
export const demoItems = [
  { id: 1, name: 'Лавандовый кардиган', category: 'outerwear', color: '#B7A1CE', season: 'spring', favorite: true },
  { id: 2, name: 'Базовая футболка', category: 'top', color: '#EEEAE4', season: 'all', favorite: false },
  { id: 3, name: 'Прямые джинсы', category: 'bottom', color: '#A7BDCF', season: 'all', favorite: true },
  { id: 4, name: 'Вишнёвая сумка', category: 'accessory', color: '#742D46', season: 'all', favorite: false },
  { id: 5, name: 'Светлые кеды', category: 'shoes', color: '#E7E3EB', season: 'spring', favorite: false },
  { id: 6, name: 'Платье цвета шалфея', category: 'dress', color: '#91ABA1', season: 'summer', favorite: false },
];
export const questions = [
  { title: 'С какой парой цветов хочется начать?', hint: 'Представь эти оттенки в шарфе или футболке у лица. Можно сравнить вещи при дневном свете.', options: [
    { label: 'Персик и сливочный', detail: 'Тёплые, солнечные оттенки', colors: ['#EDBBA6','#F5EAD3'], score: [2,0,1,0] },
    { label: 'Розовый и жемчужный', detail: 'Прохладные, нежные оттенки', colors: ['#CD9FAF','#E7E3EB'], score: [0,2,0,1] },
    { label: 'Мне нравятся обе пары', detail: 'Пока оставим варианты открытыми', colors: ['#EDBBA6','#CD9FAF'], score: [0,0,0,0] },
  ] },
  { title: 'Какие оттенки есть в натуральном цвете волос?', hint: 'Ориентируйся на дневной свет. Если волосы окрашены или ответ неочевиден — можно пропустить.', options: [
    { label: 'Золотистые или медные', detail: 'Тёплые отблески', colors: ['#B38B58','#935A3C'], score: [2,0,2,0] },
    { label: 'Пепельные или холодные', detail: 'Прохладные отблески', colors: ['#998E88','#544C52'], score: [0,2,0,2] },
    { label: 'Сложно сказать', detail: 'Это необязательная подсказка', colors: ['#B1A29A','#76655E'], score: [0,0,0,0] },
  ] },
  { title: 'Какие аксессуары тебе ближе?', hint: 'Выбирай то, что нравится именно тебе. У металлов тоже есть своя цветовая температура.', options: [
    { label: 'Золотистые', detail: 'Мягкое тёплое сияние', colors: ['#CFAC63','#E7D29A'], score: [1,0,1,0] },
    { label: 'Серебристые', detail: 'Прохладные светлые оттенки', colors: ['#A4ADBD','#DFE4ED'], score: [0,1,0,1] },
    { label: 'Смешиваю разные', detail: 'Не хочу ограничиваться одним металлом', colors: ['#CFAC63','#A4ADBD'], score: [0,0,0,0] },
  ] },
  { title: 'Какую палитру хочется примерить?', hint: 'Здесь нет правильного ответа. Выбери сочетание, которое тебе интересно попробовать.', options: [
    { label: 'Свежую и солнечную', detail: 'Коралл, мята, абрикос', colors: ['#ED9784','#AFC4A0','#F4C989'], score: [3,0,0,0] },
    { label: 'Спокойную и воздушную', detail: 'Лаванда, роза, голубой', colors: ['#B7A1CE','#CD9FAF','#A7BDCF'], score: [0,3,0,0] },
    { label: 'Тёплую и природную', detail: 'Терракота, олива, горчица', colors: ['#BA6B4D','#89936A','#C59D4C'], score: [0,0,3,0] },
    { label: 'Яркую и прохладную', detail: 'Сапфир, вишня, изумруд', colors: ['#285871','#742D46','#246C62'], score: [0,0,0,3] },
  ] },
  { title: 'Какие сочетания нравятся по настроению?', hint: 'Контраст — это разница между светлыми и тёмными оттенками в образе.', options: [
    { label: 'Мягкие переходы', detail: 'Близкие по светлоте цвета', colors: ['#A7BDCF','#B7A1CE'], score: [1,2,1,0] },
    { label: 'Выразительный контраст', detail: 'Светлый верх и тёмный низ', colors: ['#E6E7ED','#343047'], score: [1,0,1,2] },
    { label: 'Зависит от настроения', detail: 'Хочется пробовать разное', colors: ['#B7A1CE','#343047'], score: [0,0,0,0] },
  ] },
  { title: 'И последний штрих: какой акцент выберешь?', hint: 'Представь небольшую сумку, шарф или любимую рубашку.', options: [
    { label: 'Яркий коралл', detail: 'Свежесть и энергия', colors: ['#ED9784'], score: [2,0,0,0] },
    { label: 'Припылённую лаванду', detail: 'Мягкость и спокойствие', colors: ['#B7A1CE'], score: [0,2,0,0] },
    { label: 'Глубокую терракоту', detail: 'Тёплое настроение', colors: ['#BA6B4D'], score: [0,0,2,0] },
    { label: 'Насыщенную вишню', detail: 'Выразительный акцент', colors: ['#742D46'], score: [0,0,0,2] },
  ] },
];
export function calculateResult(answers) {
  const scores = [0,0,0,0];
  answers.forEach((answer, i) => questions[i].options[answer].score.forEach((point, j) => scores[j] += point));
  const ranked = Object.keys(palettes).map((key, i) => ({key, score: scores[i]})).sort((a,b) => b.score-a.score);
  return { type: ranked[0].key, alternative: ranked[1].key, close: ranked[0].score-ranked[1].score <= 2 };
}
export function matchesPalette(hex, type) {
  const p = palettes[type];
  if (!p) return false;
  const rgb = c => [1,3,5].map(i => parseInt(c.slice(i,i+2),16));
  const color = rgb(hex);
  // Neutral garments can support any palette. This is a color-distance hint, not a styling rule.
  if (Math.max(...color) - Math.min(...color) < 24) return true;
  return p.colors.some(c => Math.hypot(...rgb(c).map((v,i) => v-color[i])) < 65);
}
