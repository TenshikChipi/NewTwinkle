import { palettes, categories, weatherSeasons, demoItems, questions, calculateResult, matchesPalette } from './data.js';
import { icon, garment } from './icons.js';

const $ = (s, root = document) => root.querySelector(s);
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const storage = {
  get(key) { try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; } },
  set(key, value) { try { sessionStorage.setItem(key, JSON.stringify(value)); } catch {} },
  remove(key) { try { sessionStorage.removeItem(key); } catch {} },
};
const page = document.body.dataset.page;
const params = new URLSearchParams(location.search);
const state = {
  user: null, csrf: '', online: false, items: [], outfits: [], demo: false,
  category: 'all', search: '', season: 'all', favorites: false, paletteOnly: false,
  tab: 'items', selected: [], quizStep: -1, answers: [], result: storage.get('twinkle-result'),
  authMode: params.get('mode') === 'register' ? 'register' : 'login',
};
const guestType = () => state.result?.type && palettes[state.result.type] ? state.result.type : null;
const activeType = () => state.user?.color_type || guestType();
const colorDots = colors => `<div class="color-dots">${colors.map(c => `<span style="--swatch:${c}"></span>`).join('')}</div>`;
const imageFor = item => item.has_image && !state.demo
  ? `<img class="item-photo" src="api.php?action=image&id=${item.id}&v=${state.imageVersion || 1}" alt="${escape(item.name)}" loading="lazy">`
  : garment(item.category, item.color, escape(item.name));
const authLink = (next = page === 'color' ? 'colortype.html' : 'wardrobe.html') => `avtorization.html?mode=register&next=${encodeURIComponent(next)}`;

async function api(action, data, multipart = false) {
  const response = await fetch(`api.php?action=${action}`, {
    method: data === undefined ? 'GET' : 'POST', credentials: 'same-origin',
    headers: data === undefined ? {} : { 'X-CSRF-Token': state.csrf, ...(multipart ? {} : {'Content-Type': 'application/json'}) },
    body: data === undefined ? undefined : multipart ? data : JSON.stringify(data),
  });
  let result;
  try { result = await response.json(); } catch { throw new Error('Сервер недоступен. Попробуй обновить страницу чуть позже.'); }
  if (!response.ok) {
    if (response.status === 401 && !['login', 'register'].includes(action)) {
      state.user = null;
      renderHeader();
    }
    throw new Error(result.error || 'Не удалось выполнить действие. Попробуй ещё раз.');
  }
  if (result.csrf) state.csrf = result.csrf;
  return result;
}
let toastTimer;
function toast(message) {
  const el = $('#toast');
  el.textContent = message; el.classList.add('visible');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('visible'), 4500);
}
function showDialog(content) {
  const d = $('#dialog'); d.innerHTML = `<button class="icon-button dialog-close" data-action="close-dialog" aria-label="Закрыть">${icon('close')}</button>${content}`;
  if (!d.open) d.showModal();
}
function closeDialog() { $('#dialog').close(); }
function renderHeader() {
  $('#header').innerHTML = `<div class="header-inner"><a class="brand" href="index.html" aria-label="Twinkle — главная">${icon('sparkle',29)}<span>twinkle<span class="brand-dot">.</span></span></a>
    <nav id="navigation" aria-label="Основная навигация"><a href="index.html" ${page === 'home' ? 'aria-current="page"' : ''}>Главная</a><a href="colortype.html" ${page === 'color' ? 'aria-current="page"' : ''}>Мой цветотип</a><a href="wardrobe.html" ${page === 'wardrobe' ? 'aria-current="page"' : ''}>Гардероб</a><a href="about.html" ${page === 'about' ? 'aria-current="page"' : ''}>О проекте</a></nav>
    <div class="header-actions">${state.user ? `<a class="account-chip" href="wardrobe.html">${icon('user',17)}<span>${escape(state.user.name)}</span></a><button class="text-button logout" data-action="logout">Выйти</button>` : `<a class="button button-small button-outline" href="avtorization.html">${icon('user',17)} Войти</a>`}<button class="icon-button mobile-menu" data-action="menu" aria-expanded="false" aria-controls="navigation" aria-label="Открыть меню">${icon('menu')}</button></div></div>`;
}
function renderFooter() {
  $('#footer').innerHTML = `<div><a class="brand" href="index.html">${icon('sparkle',25)}twinkle.</a><p>Меньше «нечего надеть». Больше тебя.</p></div><div class="footer-links"><a href="colortype.html">Найти свои цвета</a><a href="wardrobe.html">Открыть гардероб</a><a href="about.html">О проекте</a></div><div class="footer-note">Сделано с любовью к деталям<span>Twinkle · проект о личном стиле</span></div>`;
}
function renderHome() {
  $('#main').innerHTML = `<section class="editorial-hero page-width">
    <div class="editorial-meta"><span>ПРОСТРАНСТВО ЛИЧНОГО СТИЛЯ</span><span>ЦВЕТ · ФАКТУРА · ТЫ</span></div>
    <div class="editorial-masthead"><h1>Twinkle<span>.</span></h1><div class="masthead-note"><strong>Твой стиль</strong><span>начинается<br>с тебя.</span><i aria-hidden="true">✳</i></div></div>
    <div class="botanical-stage"><img src="assets/hero-botanical.png" alt="Перламутровый стеклянный цветок над лавандовым и фиолетовым мхом" fetchpriority="high"><div class="botanical-copy"><p>Открой свои цвета.<br>Посмотри по-новому<br>на любимые вещи.</p><a class="button button-primary" href="colortype.html#test">Найти свою палитру</a><a class="stage-link" href="wardrobe.html">Исследовать гардероб</a></div><div class="glass-caption"><span>Цвета, которые вдохновляют.</span><span>Вещи, которые любишь.</span><span>Образы, в которых ты — это ты.</span></div></div>
    <div class="hero-bottom-line"><span>МЕНЬШЕ «НЕЧЕГО НАДЕТЬ».</span><span>БОЛЬШЕ ВОЗМОЖНОСТЕЙ БЫТЬ СОБОЙ.</span></div>
    </section>
    <section class="concept-section page-width"><div class="vertical-heading"><h2>Идея</h2><span>ТВОЙ ГАРДЕРОБ,<br>НОВЫЙ ВЗГЛЯД</span></div><div class="concept-content"><div class="concept-lead"><h2>Стиль не нужно<br>искать. Его можно<br><em>вырастить.</em></h2><span class="concept-asterisk" aria-hidden="true">✳</span></div><div class="concept-columns"><p><strong>Начни с любопытства.</strong><br>Исследуй оттенки и найди палитру, которую хочется примерить.</p><p><strong>Присмотрись к знакомому.</strong><br>Собери вещи в одном месте и открой сочетания, которых раньше не замечала.</p><p><strong>Оставь место себе.</strong><br>Сохраняй образы по настроению. Твой вкус важнее любых правил.</p></div></div></section>
    <section class="editorial-tools page-width"><div class="tools-heading"><span class="eyebrow">ВСЁ НУЖНОЕ — В ОДНОМ МЕСТЕ</span><h2>Собирается<br><em>в тебя.</em></h2><p>От первого оттенка<br>до любимого сочетания.</p></div><div class="glass-features">
      <a class="glass-feature" href="colortype.html"><div class="glass-feature-title"><h3>Цветотип</h3>${icon('palette',27)}</div><p>Шесть вопросов, четыре сезона<br>и палитра для новых идей.</p>${colorDots(palettes.summer.colors)}<span>Найти свои цвета</span></a>
      <a class="glass-feature feature-solid" href="wardrobe.html"><div class="glass-feature-title"><h3>Гардероб</h3>${icon('hanger',27)}</div><p>Фотографии вещей, категории<br>и всё любимое под рукой.</p><div class="feature-garment-row">${garment('top','#ddd2ec')}${garment('bottom','#a7b7d1')}${garment('accessory','#75466e')}</div><span>Посмотреть вещи</span></a>
      <a class="glass-feature feature-solid" href="wardrobe.html?tab=outfits"><div class="glass-feature-title"><h3>Образы</h3>${icon('grid',27)}</div><p>Соединяй фактуры и оттенки.<br>Сохраняй то, что откликается.</p><div class="feature-outfit-line"><span>лаванда</span><b>+</b><span>деним</span><b>+</b><span>ты</span></div><span>Собрать сочетание</span></a>
    </div></section>
    <section class="editorial-manifesto page-width"><div class="manifesto-label">НАПОМИНАНИЕ<br>ОТ TWINKLE</div><div class="manifesto-statement"><h2>Никаких рамок.<br>Только <em>ты.</em></h2><p>Цветотип — подсказка, а не инструкция.<br>Носи то, в чём тебе хорошо.</p><a class="button button-white" href="about.html">Больше о проекте</a></div><span class="manifesto-orb" aria-hidden="true">✳</span></section>`;
}

function paletteSwatches(type, interactive = false) {
  const p = palettes[type];
  return `<div class="palette-swatches">${p.colors.map((c,i) => `<${interactive ? 'button' : 'div'} class="palette-swatch" ${interactive ? `data-action="copy-color" data-color="${c}" aria-label="Скопировать цвет ${p.names[i]} ${c}"` : ''}><span style="background:${c}"></span><strong>${p.names[i]}</strong><small>${c}</small></${interactive ? 'button' : 'div'}>`).join('')}</div>`;
}
function renderColor() {
  $('#main').innerHTML = `<div class="page-width color-page"><div class="page-intro"><span class="eyebrow">ЦВЕТ — ЭТО НАСТРОЕНИЕ</span><h1>Найди свою <em>палитру.</em></h1><p>Немного наблюдений, любимые оттенки и новые идеи для гардероба.</p></div>
    <section id="test" class="quiz-section"></section>
    <section class="seasons-section"><div class="section-heading"><div><span class="eyebrow">ЧЕТЫРЕ ИСТОЧНИКА ВДОХНОВЕНИЯ</span><h2>У каждого сезона<br><em>свой характер.</em></h2></div><p>Уже знаешь свой цветотип?<br>Выбери палитру и сохрани её.</p></div><div class="season-grid">${Object.entries(palettes).map(([key,p])=>`<button class="season-card" data-action="select-palette" data-type="${key}" style="--season-bg:${p.base}"><span class="season-symbol">${p.symbol}</span><h3>${p.name}</h3><p>${p.caption}</p>${colorDots(p.colors)}<span class="feature-link">Посмотреть палитру</span></button>`).join('')}</div></section><p class="gentle-note">${icon('heart',18)} Здесь нет «правильной» внешности. Этот тест предлагает цветовую палитру по твоим ответам и предпочтениям, а не определяет строгий тип.</p></div>`;
  renderQuiz();
  if (location.hash === '#test') setTimeout(()=>$('#test').scrollIntoView({block:'start'}),60);
}
function renderQuiz() {
  const root = $('#test');
  if (state.quizStep === -1 && state.result) return renderResult();
  if (state.quizStep === -1) {
    root.innerHTML = `<div class="quiz-start"><div><span class="pill">${icon('sparkle',15)} 6 вопросов · около 2 минут</span><h2>Какие цвета<br><em>расскажут о тебе?</em></h2><p>Сравни оттенки, прислушайся к себе —<br>и получи отправную точку для экспериментов.</p><button class="button button-primary" data-action="start-quiz">Начать тест</button><small>Без фото, регистрации и сложных терминов</small></div><div class="color-orbit" aria-hidden="true"><div class="orbit-center">your<br><em>colors</em><span>✦</span></div>${['#CD9FAF','#B7A1CE','#A7BDCF','#91ABA1','#E2B481','#BA6B4D'].map((c,i)=>`<span style="--orbit-i:${i};--swatch:${c}"></span>`).join('')}</div></div>`;
    return;
  }
  const q = questions[state.quizStep];
  root.innerHTML = `<div class="quiz-active"><div class="quiz-meta"><span>ВОПРОС ${state.quizStep+1} ИЗ ${questions.length}</span><button class="text-button" data-action="exit-quiz">Закрыть тест</button></div><div class="quiz-progress" role="progressbar" aria-label="Прогресс теста" aria-valuemin="0" aria-valuemax="6" aria-valuenow="${state.quizStep+1}"><span style="width:${(state.quizStep+1)/questions.length*100}%"></span></div><h2 tabindex="-1" id="question-title">${q.title}</h2><p class="question-hint">${q.hint}</p><div class="quiz-options" role="group" aria-labelledby="question-title">${q.options.map((o,i)=>`<button class="quiz-option ${state.answers[state.quizStep]===i?'selected':''}" data-action="answer" data-answer="${i}" aria-pressed="${state.answers[state.quizStep]===i}">${colorDots(o.colors)}<span><strong>${o.label}</strong><small>${o.detail}</small></span><span class="option-check">${state.answers[state.quizStep]===i?icon('check',16):''}</span></button>`).join('')}</div><div class="quiz-controls"><button class="text-button" data-action="quiz-back">${state.quizStep?'Назад':'К началу'}</button><button class="button button-primary" data-action="quiz-next" ${state.answers[state.quizStep]===undefined?'disabled':''}>${state.quizStep===questions.length-1?'Моя палитра':'Продолжить'}</button></div></div>`;
}
function renderResult() {
  const type = state.result.type;
  const p = palettes[type];
  if (!p) {state.result=null;return renderQuiz();}
  $('#test').innerHTML = `<div class="result-panel" style="--season-bg:${p.base}"><div class="result-heading"><div><span class="eyebrow">ТВОЯ ПАЛИТРА ДЛЯ ВДОХНОВЕНИЯ</span><h2><em>${p.name}</em><span class="result-symbol">${p.symbol}</span></h2><span class="result-caption">${p.caption}</span></div><div class="result-description"><p>${p.description}</p>${state.result.close?`<p class="small-text">По ответам также близка палитра «${palettes[state.result.alternative].name}». Сравни обе и выбери по настроению.</p>`:''}</div></div>${paletteSwatches(type,true)}<div class="result-actions"><button class="button button-primary" data-action="save-palette">${icon('check',18)} ${state.user?.color_type===type?'Палитра сохранена':'Сохранить мою палитру'}</button><a class="button button-outline" href="wardrobe.html">Перейти в гардероб</a><button class="text-button" data-action="start-quiz">Пройти заново</button></div><p class="small-text result-note">Нажми на оттенок, чтобы скопировать его код. Все остальные цвета тоже открыты для тебя.</p></div>`;
}
function renderAbout() {
  $('#main').innerHTML = `<div class="page-width about-page"><div class="page-intro"><span class="eyebrow">ПРИВЕТ, МЫ TWINKLE</span><h1>Место, где стиль —<br><em>это про тебя.</em></h1><p>Мы верим, что интересные образы начинаются<br>не с новых покупок, а с нового взгляда на любимые вещи.</p></div><div class="about-grid"><div class="about-photo"><img src="assets/hero-outfit.png" alt="Любимые вещи в лавандовой палитре"></div><div class="about-copy"><span class="eyebrow">НАША ИСТОРИЯ</span><h2>Меньше суеты.<br><em>Больше сочетаний.</em></h2><p>Twinkle начинался как школьный проект в 2024 году в ГБОУ Школа №1368. Идея была простой: помочь организовать гардероб и сделать выбор одежды приятной частью дня.</p><p>Теперь здесь можно исследовать цветовые палитры, хранить фотографии своих вещей и собирать образы на завтра — или просто по настроению.</p><a class="button button-primary" href="colortype.html">Начать со своих цветов</a></div></div><div class="values-grid"><article>${icon('palette',30)}<h3>Цвет — приглашение</h3><p>Палитры предлагают идеи. Они не решают, что тебе можно носить.</p></article><article>${icon('hanger',30)}<h3>Любимое уже рядом</h3><p>Новые сочетания можно находить в вещах, которые уже есть в шкафу.</p></article><article>${icon('heart',30)}<h3>Стиль без оценок</h3><p>Никаких рейтингов внешности. Только твой вкус, комфорт и любопытство.</p></article></div><div class="about-privacy">${icon('lock',24)}<div><h3>Твоё пространство — личное</h3><p>Вещи, фотографии и сохранённые образы доступны в твоём аккаунте. Тест не требует фотографии лица. Пароль хранится в виде хеша, а данные гардероба — на сервере сайта.</p></div></div></div>`;
}
function renderAuth() {
  const reg = state.authMode === 'register';
  $('#main').innerHTML = `<section class="auth-layout page-width"><div class="auth-visual"><img src="assets/hero-botanical.png" alt="Стеклянный цветок в фиолетовом пейзаже"><div class="auth-overlay"><span class="eyebrow">ТВОЁ ЛИЧНОЕ ПРОСТРАНСТВО</span><h2>Любимые вещи.<br><em>Новые истории.</em></h2><p>Сохрани палитру и собери гардероб,<br>который всегда под рукой.</p></div></div><div class="auth-content">${state.user?`<span class="eyebrow">СНОВА ВМЕСТЕ</span><h1>Привет, ${escape(state.user.name)}!</h1><p>Ты уже в своём аккаунте.</p><a class="button button-primary" href="wardrobe.html">Открыть гардероб</a>`:`<span class="eyebrow">РАДЫ ТЕБЯ ВИДЕТЬ</span><h1>${reg?'Начнём историю?':'С возвращением.'}</h1><p>${reg?'Создай аккаунт для своих вещей и идей.':'Твои цвета и любимые вещи уже ждут.'}</p><div class="auth-tabs" role="group" aria-label="Вход или регистрация"><button data-action="auth-mode" data-mode="login" aria-pressed="${!reg}" class="${!reg?'active':''}">Войти</button><button data-action="auth-mode" data-mode="register" aria-pressed="${reg}" class="${reg?'active':''}">Создать аккаунт</button></div><form id="auth-form">${reg?'<label>Как тебя зовут?<input name="name" autocomplete="given-name" placeholder="Твоё имя" minlength="2" maxlength="50" required></label>':''}<label>Email<input type="email" name="email" autocomplete="email" placeholder="you@example.com" maxlength="254" required></label><label>Пароль<span class="password-field"><input type="password" name="password" autocomplete="${reg?'new-password':'current-password'}" placeholder="${reg?'Минимум 8 символов':'Твой пароль'}" minlength="${reg?'8':'1'}" maxlength="72" required><button type="button" class="icon-button" data-action="toggle-password" aria-label="Показать пароль" aria-pressed="false">${icon('eye',19)}</button></span></label>${reg?'<p class="field-hint">От 8 символов; не более 72 байт (кириллица занимает больше одного байта).</p>':''}<p class="form-error" id="auth-error" role="alert"></p><button class="button button-primary full-width" type="submit" ${!state.online?'disabled':''}>${reg?'Создать аккаунт':'Войти в Twinkle'}</button></form><p class="auth-note">${icon('lock',15)} Твой гардероб виден только тебе</p><a class="text-link guest-link" href="wardrobe.html">Сначала посмотреть пример</a>`}</div></section>`;
}

function renderWardrobe() {
  const type = activeType();
  const p = palettes[type];
  $('#main').innerHTML = `<div class="page-width wardrobe-page"><div class="wardrobe-title"><div><span class="eyebrow">ТВОЁ ЛИЧНОЕ ПРОСТРАНСТВО</span><h1>Мой <em>гардероб.</em></h1><p>Любимые вещи. Неожиданные сочетания. Всё под рукой.</p></div><button class="button button-primary" data-action="add-item">${icon('plus',18)} Добавить вещь</button></div>
    ${state.demo?`<div class="demo-notice"><span>${icon('eye',19)} <strong>Пример гардероба</strong><span>Попробуй фильтры и собери образ из этих вещей.</span></span>${state.user?'<a class="text-link" href="wardrobe.html">Мой гардероб</a>':`<a class="text-link" href="${authLink()}">Создать свой</a>`}</div>`:''}
    <div class="wardrobe-layout"><aside class="wardrobe-sidebar"><div class="sidebar-palette"><div class="sidebar-label">${icon('palette',18)} МОЯ ПАЛИТРА</div>${p?`<h3>${p.name} <span>${p.symbol}</span></h3><p>${p.caption}</p>${colorDots(p.colors)}<a class="text-link" href="colortype.html">Исследовать цвета</a>`:`<h3>Какие цвета — твои?</h3><p>Пройди тест, чтобы найти палитру для вдохновения.</p><a class="button button-white button-small" href="colortype.html#test">Узнать цветотип</a>`}</div><div class="sidebar-categories"><span class="sidebar-label">КАТЕГОРИИ</span>${Object.entries(categories).map(([k,label])=>`<button data-action="filter-category" data-category="${k}" class="category-button ${state.category===k?'active':''}" aria-pressed="${state.category===k}"><span>${k==='all'?icon('grid',17):icon('hanger',17)}${label}</span><span class="category-count">${k==='all'?state.items.length:state.items.filter(i=>i.category===k).length}</span></button>`).join('')}</div><button class="category-button favorite-filter ${state.favorites?'active':''}" data-action="filter-favorites" aria-pressed="${state.favorites}"><span>${icon('heart',17)} Избранное</span><span class="category-count">${state.items.filter(i=>i.favorite).length}</span></button><div class="sidebar-note">✧<p>Иногда новый образ —<br>это старые вещи<br>в новом сочетании.</p></div></aside>
    <section class="wardrobe-content" aria-label="Вещи и образы"><div class="wardrobe-tabs" role="group" aria-label="Раздел гардероба"><button class="${state.tab==='items'?'active':''}" data-action="wardrobe-tab" data-tab="items" aria-pressed="${state.tab==='items'}">Мои вещи <span>${state.items.length}</span></button><button class="${state.tab==='outfits'?'active':''}" data-action="wardrobe-tab" data-tab="outfits" aria-pressed="${state.tab==='outfits'}">Мои образы <span>${state.outfits.length}</span></button></div><div id="wardrobe-body"></div></section></div></div><div id="selection-bar"></div>`;
  renderWardrobeBody();
}
function filteredItems() {
  return state.items.filter(i => (state.category==='all'||i.category===state.category) && (!state.favorites||i.favorite) && (state.season==='all'||i.season===state.season||i.season==='all') && (!state.paletteOnly||matchesPalette(i.color,activeType())) && i.name.toLocaleLowerCase('ru').includes(state.search.toLocaleLowerCase('ru')));
}
function renderWardrobeBody() {
  if (state.tab==='outfits') {
    $('#wardrobe-body').innerHTML = `<div class="outfits-toolbar"><p>Сохраняй сочетания для любого настроения.</p><button class="button button-outline button-small" data-action="build-outfit">${icon('plus',17)} Собрать образ</button></div>${state.outfits.length?`<div class="saved-outfits">${state.outfits.map(o=>`<article class="saved-outfit"><div class="outfit-mosaic">${o.item_ids.map(id=>state.items.find(i=>i.id===id)).filter(Boolean).map(i=>`<div>${imageFor(i)}</div>`).join('')}</div><div class="outfit-caption"><div><h3>${escape(o.name)}</h3><span>${o.item_ids.length} вещей в образе</span></div><button class="icon-button" data-action="delete-outfit" data-id="${o.id}" aria-label="Удалить образ ${escape(o.name)}">${icon('trash',18)}</button></div><button class="text-button" data-action="open-outfit" data-id="${o.id}">Открыть образ</button></article>`).join('')}</div>`:`<div class="empty-state">${icon('grid',48)}<h2>У каждого дня свой образ</h2><p>Выбери несколько вещей из гардероба<br>и сохрани первое сочетание.</p><button class="button button-primary" data-action="build-outfit">Собрать образ</button></div>`}`;
  } else {
    $('#wardrobe-body').innerHTML = `<div class="wardrobe-tools"><label class="search-box">${icon('search',19)}<input id="item-search" type="search" placeholder="Найти любимую вещь…" aria-label="Поиск вещей" value="${escape(state.search)}"></label><select id="season-filter" aria-label="Сезон одежды">${Object.entries(weatherSeasons).map(([k,v])=>`<option value="${k}" ${state.season===k?'selected':''}>${v}</option>`).join('')}</select></div><div class="collection-caption"><span id="item-count"></span><label class="palette-checkbox"><input id="palette-filter" type="checkbox" ${state.paletteOnly?'checked':''} ${!activeType()?'disabled':''}> В моей палитре ${icon('sparkle',15)}</label></div><div id="items-grid" class="items-grid"></div>`;
    renderItems();
  }
  renderSelection();
}
function renderItems() {
  const items = filteredItems();
  $('#item-count').textContent = `${items.length} из ${state.items.length} вещей`;
  $('#items-grid').innerHTML = items.length?items.map(i=>`<article class="item-card ${state.selected.includes(i.id)?'is-selected':''}"><div class="item-picture"><button class="item-select" data-action="select-item" data-id="${i.id}" aria-pressed="${state.selected.includes(i.id)}" aria-label="${state.selected.includes(i.id)?'Убрать из образа':'Добавить в образ'}: ${escape(i.name)}">${imageFor(i)}<span class="select-indicator">${icon(state.selected.includes(i.id)?'check':'plus',17)}</span></button><button class="icon-button favorite-button ${i.favorite?'is-favorite':''}" data-action="favorite" data-id="${i.id}" aria-pressed="${i.favorite}" aria-label="Избранное: ${escape(i.name)}">${icon('heart',18)}</button>${activeType()&&matchesPalette(i.color,activeType())?`<span class="match-label">${icon('sparkle',12)} В палитре</span>`:''}</div><div class="item-caption"><div><h3>${escape(i.name)}</h3><p>${categories[i.category]}<span class="item-color" style="background:${i.color}" title="${i.color}"></span></p></div><button class="icon-button edit-item" data-action="edit-item" data-id="${i.id}" aria-label="Редактировать: ${escape(i.name)}">${icon('edit',16)}</button></div></article>`).join('')+`<button class="add-item-card" data-action="add-item"><span>${icon('plus',27)}</span><strong>Ещё одна любимая вещь</strong><small>Добавить в гардероб</small></button>`:`<div class="empty-state">${icon('hanger',48)}<h2>${state.items.length?'Пока ничего не нашлось':'Начнём с любимой вещи?'}</h2><p>${state.items.length?'Попробуй другое название или сбрось фильтры.':'Добавь фото, выбери цвет — и твой<br>гардероб начнёт складываться.'}</p><button class="button button-primary" data-action="${state.items.length?'reset-filters':'add-item'}">${state.items.length?'Сбросить фильтры':'Добавить первую вещь'}</button>${!state.items.length?'<a class="text-link" href="wardrobe.html?demo=1">Посмотреть пример гардероба</a>':''}</div>`;
}
function renderSelection() {
  const bar = $('#selection-bar'); if (!bar) return;
  bar.innerHTML = state.selected.length?`<div class="selection-inner"><div class="selection-thumbs">${state.selected.slice(0,4).map(id=>`<span>${imageFor(state.items.find(i=>i.id===id))}</span>`).join('')}</div><span><strong>Собираем твой образ</strong><small>Выбрано вещей: ${state.selected.length} из 8</small></span><button class="text-button" data-action="clear-selection">Сбросить</button><button class="button button-primary button-small" data-action="preview-outfit" ${state.selected.length<2?'disabled':''}>Примерить сочетание</button></div>`:'';
  document.body.classList.toggle('has-selection',state.selected.length>0);
}

function requireAccount() {
  if (state.user && !state.demo) return true;
  showDialog(`<div class="account-prompt">${icon('hanger',42)}<h2 id="dialog-title">Свой гардероб —<br><em>свои истории.</em></h2><p>${state.user?'Ты сейчас смотришь пример. Вернись в свой гардероб, чтобы сохранить вещи.':'Создай аккаунт, чтобы загружать вещи и возвращаться к своим образам с любого устройства.'}</p><a class="button button-primary" href="${state.user?'wardrobe.html':authLink()}">${state.user?'В мой гардероб':'Создать аккаунт'}</a>${!state.user?'<a class="text-link" href="avtorization.html?next=wardrobe.html">Уже есть аккаунт? Войти</a>':''}</div>`);
  return false;
}
function itemDialog(id) {
  if (!requireAccount()) return;
  const item = state.items.find(i=>i.id===id);
  showDialog(`<span class="eyebrow">ЛЮБИМЫЕ ВЕЩИ РЯДОМ</span><h2 id="dialog-title">${item?'Та самая вещь':'Новая вещь'}<em>.</em></h2><form id="item-form"><input type="hidden" name="id" value="${item?.id||''}"><label class="upload-zone" id="upload-zone">${item?.has_image?imageFor(item):icon('upload',32)}<strong>${item?'Заменить фото':'Добавить фотографию'}</strong><span>JPG, PNG или WebP · до 5 МБ</span><input id="photo-input" type="file" name="photo" accept="image/jpeg,image/png,image/webp"></label><p class="field-hint">Фото необязательно: без него покажем иллюстрацию в цвете вещи.</p><label>Название<input name="name" value="${escape(item?.name||'')}" placeholder="Например, любимый кардиган" maxlength="80" required></label><div class="form-row"><label>Категория<select name="category">${Object.entries(categories).filter(([k])=>k!=='all').map(([k,v])=>`<option value="${k}" ${item?.category===k?'selected':''}>${v}</option>`).join('')}</select></label><label>Сезон<select name="season">${Object.entries(weatherSeasons).map(([k,v])=>`<option value="${k}" ${item?.season===k?'selected':''}>${v}</option>`).join('')}</select></label></div><label class="color-field">Основной цвет<span><input type="color" name="color" id="item-color" value="${item?.color||'#B7A1CE'}"><span id="color-code">${item?.color||'#B7A1CE'}</span><small>Нажми, чтобы выбрать</small></span></label><p class="form-error" role="alert"></p><div class="dialog-actions">${item?`<button type="button" class="text-button danger" data-action="delete-item" data-id="${id}">Удалить вещь</button>`:'<button type="button" class="text-button" data-action="close-dialog">Отмена</button>'}<button type="submit" class="button button-primary">${item?'Сохранить изменения':'Добавить в гардероб'}</button></div></form>`);
}
function outfitDialog(saved) {
  const ids = saved?.item_ids || state.selected;
  const selected = ids.map(id=>state.items.find(i=>i.id===id)).filter(Boolean);
  showDialog(`<span class="eyebrow">СОЧЕТАНИЕ ПО НАСТРОЕНИЮ</span><h2 id="dialog-title">${saved?escape(saved.name):'Твой новый <em>образ.</em>'}</h2><div class="outfit-preview">${selected.map(i=>`<div>${imageFor(i)}<span>${escape(i.name)}</span></div>`).join('')}</div>${saved?'<button class="button button-primary full-width" data-action="close-dialog">Красиво получилось</button>':`<form id="outfit-form"><label>Название образа<input name="name" placeholder="Например, кофе и прогулка" maxlength="80" required></label><p class="form-error" role="alert"></p><button type="submit" class="button button-primary full-width">${state.demo?'Сохранить в своём гардеробе':'Сохранить образ'}</button></form>`}`);
}
async function refreshWardrobe() {
  const [itemsData,outfitsData] = await Promise.all([api('items'),api('outfits')]);
  state.items=itemsData.items;state.outfits=outfitsData.outfits;
  state.selected=state.selected.filter(id=>state.items.some(i=>i.id===id));
}
function confirmDelete(kind,id) {
  showDialog(`<h2 id="dialog-title">Удалить ${kind==='item'?'вещь':'образ'}?</h2><p>${kind==='item'?'Вещь исчезнет из гардероба и сохранённых образов. Остальные вещи останутся на месте.':'Сочетание исчезнет из сохранённых. Сами вещи останутся в гардеробе.'}</p><p class="form-error" role="alert"></p><div class="dialog-actions"><button class="button button-outline" data-action="close-dialog">Оставить</button><button class="button button-danger" data-action="confirm-delete" data-kind="${kind}" data-id="${id}">Удалить</button></div>`);
}
const actions = {
  menu(button) { const expanded=button.getAttribute('aria-expanded')==='true';button.setAttribute('aria-expanded',String(!expanded));$('#navigation').classList.toggle('open',!expanded); },
  'close-dialog':closeDialog,
  async logout() { await api('logout',{});state.user=null;state.selected=[];storage.remove('twinkle-result');storage.remove('twinkle-save-palette');location.href='index.html'; },
  'start-quiz'() {state.quizStep=0;state.answers=[];renderQuiz();$('#test').scrollIntoView({behavior:'smooth',block:'start'});},
  'exit-quiz'() {state.quizStep=-1;renderQuiz();},
  answer(button) {state.answers[state.quizStep]=Number(button.dataset.answer);renderQuiz();$(`[data-answer="${button.dataset.answer}"]`).focus();},
  'quiz-back'() {state.quizStep--;renderQuiz();},
  'quiz-next'() {if(state.answers[state.quizStep]===undefined)return;if(state.quizStep===questions.length-1){state.result=calculateResult(state.answers);storage.set('twinkle-result',state.result);state.quizStep=-1;renderResult();$('#test').scrollIntoView({block:'start',behavior:'smooth'});}else{state.quizStep++;renderQuiz();$('#question-title').focus();}},
  'select-palette'(button) {state.result={type:button.dataset.type};storage.set('twinkle-result',state.result);state.quizStep=-1;renderResult();$('#test').scrollIntoView({behavior:'smooth',block:'start'});},
  async 'save-palette'() {
    if(!state.user){storage.set('twinkle-save-palette',state.result.type);location.href=authLink('colortype.html');return;}
    const result=await api('profile',{color_type:state.result.type});state.user=result.user;renderResult();toast('Твоя палитра сохранена в аккаунте');
  },
  async 'copy-color'(button) { try {await navigator.clipboard.writeText(button.dataset.color);toast(`Цвет ${button.dataset.color} скопирован`);}catch{toast(`Код цвета: ${button.dataset.color}`);} },
  'auth-mode'(button) {state.authMode=button.dataset.mode;renderAuth();},
  'toggle-password'(button) {const input=button.previousElementSibling;const visible=input.type==='password';input.type=visible?'text':'password';button.setAttribute('aria-pressed',String(visible));button.setAttribute('aria-label',visible?'Скрыть пароль':'Показать пароль');},
  'add-item'() {itemDialog();},
  'edit-item'(button) {itemDialog(Number(button.dataset.id));},
  'filter-category'(button) {state.category=button.dataset.category;state.tab='items';renderWardrobe();},
  'filter-favorites'() {state.favorites=!state.favorites;state.tab='items';renderWardrobe();},
  'wardrobe-tab'(button) {state.tab=button.dataset.tab;renderWardrobe();},
  'reset-filters'() {state.category='all';state.search='';state.season='all';state.favorites=false;state.paletteOnly=false;renderWardrobe();},
  async favorite(button) {
    const id=Number(button.dataset.id);
    if(state.demo)state.items=state.items.map(i=>i.id===id?{...i,favorite:!i.favorite}:i);
    else {const result=await api('item.favorite',{id});state.items=result.items;}
    renderWardrobe();
  },
  'select-item'(button) {
    const id=Number(button.dataset.id);
    if(state.selected.includes(id))state.selected=state.selected.filter(n=>n!==id);
    else {if(state.selected.length>=8){toast('В одном образе может быть до 8 вещей');return;}state.selected.push(id);}
    renderItems();renderSelection();$(`[data-action="select-item"][data-id="${id}"]`)?.focus({preventScroll:true});
  },
  'clear-selection'() {state.selected=[];renderWardrobeBody();},
  'preview-outfit'() {if(state.selected.length>=2)outfitDialog();},
  'build-outfit'() {state.tab='items';state.category='all';state.search='';state.favorites=false;state.paletteOnly=false;state.season='all';renderWardrobe();toast('Нажми на вещи, которые хочешь добавить в образ');},
  'open-outfit'(button) {outfitDialog(state.outfits.find(o=>o.id===Number(button.dataset.id)));},
  'delete-item'(button) {confirmDelete('item',Number(button.dataset.id));},
  'delete-outfit'(button) {if(requireAccount())confirmDelete('outfit',Number(button.dataset.id));},
  async 'confirm-delete'(button) {await api(`${button.dataset.kind}.delete`,{id:Number(button.dataset.id)});await refreshWardrobe();closeDialog();renderWardrobe();toast(button.dataset.kind==='item'?'Вещь удалена':'Образ удалён');},
};

document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-action]');if(!button||button.disabled)return;
  const action=actions[button.dataset.action];if(!action)return;
  const previousDisabled=button.disabled;button.disabled=true;
  try{await action(button);}catch(error){const errorEl=$('#dialog[open] .form-error');if(errorEl)errorEl.textContent=error.message;else toast(error.message);}
  finally{if(button.isConnected)button.disabled=previousDisabled;}
});

document.addEventListener('input',event=>{
  if(event.target.id==='item-search'){state.search=event.target.value;renderItems();}
  if(event.target.id==='item-color')$('#color-code').textContent=event.target.value.toUpperCase();
});
let previewURL;
$('#dialog').addEventListener('close',()=>{if(previewURL){URL.revokeObjectURL(previewURL);previewURL=null;}});
$('#dialog').addEventListener('click',event=>{if(event.target===$('#dialog')){const r=event.target.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeDialog();}});

document.addEventListener('change',event=>{
  if(event.target.id==='season-filter'){state.season=event.target.value;renderItems();}
  if(event.target.id==='palette-filter'){state.paletteOnly=event.target.checked;renderItems();}
  if(event.target.id==='photo-input'){
    const file=event.target.files[0];if(!file)return;
    const errorEl=$('#item-form .form-error');errorEl.textContent='';
    if(file.size>5*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type)){errorEl.textContent='Выбери JPG, PNG или WebP размером до 5 МБ.';event.target.value='';return;}
    if(previewURL)URL.revokeObjectURL(previewURL);
    previewURL=URL.createObjectURL(file);
    const zone=$('#upload-zone');zone.querySelector('svg')?.remove();zone.querySelector('img')?.remove();
    const img=document.createElement('img');img.src=previewURL;img.alt='Предпросмотр фото вещи';zone.prepend(img);zone.querySelector('strong').textContent='Фото выбрано · нажми, чтобы заменить';
  }
});

document.addEventListener('submit',async event=>{
  const form=event.target;if(!['auth-form','item-form','outfit-form'].includes(form.id))return;
  event.preventDefault();
  if(form.dataset.pending)return;
  form.dataset.pending='true';
  const button=$('button[type="submit"]',form);const original=button.textContent;button.disabled=true;button.textContent='Сохраняем…';
  const errorEl=$('.form-error',form);errorEl.textContent='';
  try{
    const data=new FormData(form);
    if(form.id==='auth-form'){
      button.textContent=state.authMode==='login'?'Входим…':'Создаём аккаунт…';
      const result=await api(state.authMode,Object.fromEntries(data));state.user=result.user;
      const pending=storage.get('twinkle-save-palette');
      if(pending&&palettes[pending]){await api('profile',{color_type:pending});storage.remove('twinkle-save-palette');}
      const next=params.get('next');location.href=['wardrobe.html','colortype.html','index.html'].includes(next)?next:'wardrobe.html';
    }
    if(form.id==='item-form'){
      const result=await api('item.save',data,true);state.items=result.items;state.imageVersion=Date.now();
      closeDialog();state.category='all';state.search='';state.season='all';state.favorites=false;state.paletteOnly=false;state.tab='items';renderWardrobe();toast('Вещь сохранена в гардеробе');
    }
    if(form.id==='outfit-form'){
      if(!requireAccount())return;
      await api('outfit.save',{name:data.get('name'),item_ids:state.selected});
      await refreshWardrobe();state.selected=[];state.tab='outfits';closeDialog();renderWardrobe();toast('Новый образ сохранён');
    }
  }catch(error){errorEl.textContent=error.message;}
  finally{delete form.dataset.pending;if(button.isConnected){button.disabled=false;button.textContent=original;}}
});

async function boot(){
  renderHeader();renderFooter();
  if(page==='home')renderHome();
  if(page==='about')renderAbout();
  if(page==='color')renderColor();
  try{
    const session=await api('session');state.user=session.user;state.online=true;
    renderHeader();
    if(page==='color'&&state.user?.color_type&&!state.result){state.result={type:state.user.color_type};renderQuiz();}
    if(page==='wardrobe'){
      state.demo=!state.user||params.get('demo')==='1';
      if(state.demo){state.items=demoItems.map(i=>({...i}));state.outfits=[{id:1,name:'Лавандовое настроение',item_ids:[1,2,3,4]}];}
      else await refreshWardrobe();
      state.tab=params.get('tab')==='outfits'?'outfits':'items';renderWardrobe();
    }
    if(page==='auth')renderAuth();
  }catch(error){
    state.online=false;
    if(page==='auth')renderAuth();
    if(page==='wardrobe')$('#main').innerHTML='<div class="empty-state page-width"><h1>Не получилось загрузить гардероб</h1><p>Проверь подключение и попробуй ещё раз.</p><a class="button button-primary" href="wardrobe.html">Повторить</a></div>';
    const banner=document.createElement('div');banner.className='connection-error';banner.setAttribute('role','alert');banner.textContent=error.message;$('#main').prepend(banner);
  }
}
boot();
