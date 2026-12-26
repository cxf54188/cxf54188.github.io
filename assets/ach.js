/* ===== 九号空间 · 全局成就埋点 v3 =====
   放法：本文件放到 assets/ach.js，每个页面 </body> 前引一行
   <script src="/assets/ach.js"></script>
   只记录事实 + 判定成就，不改任何原有脚本。
   想加成就：只改下面 ACH 数组，一处生效，全站通用。
   desc 仅作内部备注，成就墙不渲染。
*/
(function () {
  'use strict';
  if (!/^https?:$/.test(location.protocol)) return;

  var KEY = 'ach_v2';
  var LEGACY = ['fx_achievements', 'achievements', 'ach_unlocked', 'kb_ach'];
  var S;
  try { S = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { S = {}; }
  S.pages = S.pages || {};
  S.unlocked = S.unlocked || {};
  S.days = S.days || [];

  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function norm(p) {
    p = String(p || '').split('?')[0].split('#')[0];
    if (p.length > 1 && p.charAt(p.length - 1) === '/') p = p.slice(0, -1);
    return p;
  }
  function been(p) { return !!(S.pages && S.pages[norm(p)]); }
  function pageCount() { return Object.keys(S.pages || {}).length; }

  /* ---- 记录事实 ---- */
  var here = norm(location.pathname);
  S.pages[here] = (S.pages[here] || 0) + 1;
  S.first = S.first || Date.now();
  S.visits = (S.visits || 0) + 1;

  var now = new Date();
  var hh = now.getHours();
  if (hh >= 0 && hh < 5) S.night = 1;
  if (now.getDay() === 0 || now.getDay() === 6) S.weekend = 1;
  var day = now.getFullYear() + '-' + (now.getMonth() + 1) + '-' + now.getDate();
  if (S.days.indexOf(day) === -1) { S.days.push(day); if (S.days.length > 60) S.days.shift(); }

  function hasDaily() {
    if (document.querySelector('[data-daily], .daily-word, #dailyWord, #daily-word')) return true;
    var t = (document.body && document.body.textContent || '').slice(0, 30000);
    return /每日一词|每日一句/.test(t);
  }
  function markDaily() { if (hasDaily() && !S.daily) { S.daily = 1; save(); check(); } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', markDaily);
  else markDaily();

  /* 单页点击：局部计数，历史最大值存 clickMax */
  var clicks = 0;
  document.addEventListener('click', function () {
    clicks++;
    if (clicks > (S.clickMax || 0)) { S.clickMax = clicks; save(); }
    if (clicks === 50 || clicks === 100) check();
  }, true);

  /* 滚到底 */
  var scrollT = null;
  function onScroll() {
    if (S.scroll) return;
    if (scrollT) clearTimeout(scrollT);
    scrollT = setTimeout(function () {
      var h = document.documentElement.scrollHeight || (document.body && document.body.scrollHeight) || 0;
      if (h && (window.scrollY || window.pageYOffset) + window.innerHeight >= h - 80) {
        S.scroll = 1; save(); check();
      }
    }, 180);
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Konami 秘籍 */
  var SEQ = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown',
             'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  var pos = 0;
  document.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k && k.length === 1) k = k.toLowerCase();
    if (k === SEQ[pos]) {
      pos++;
      if (pos === SEQ.length) { pos = 0; S.konami = 1; save(); check(); }
    } else { pos = (k === SEQ[0]) ? 1 : 0; }
  }, true);

  /* 预留：成绩提交成功后派发 document.dispatchEvent(new Event('ach:submit')) */
  document.addEventListener('ach:submit', function () { S.submit = 1; save(); check(); });

  /* ---- 成就定义（37 枚）---- */
  var GAMES = [
    'qq-speed', 'chainburst', 'loopburst', 'gravitypen', 'bubblesweep',
    'ghostwave', 'mirror', 'echostorm', 'cascade', 'graze'
  ];
  var ACH = [
    { id:'hello',       icon:'👋', name:'初次见面',   desc:'第一次来到这里',         test:function(){ return true; } },
    { id:'night',       icon:'🦉', name:'夜猫子',     desc:'凌晨 0–5 点访问',        test:function(){ return !!S.night; } },
    { id:'konami',      icon:'🎮', name:'上上下下',   desc:'触发 Konami 秘籍',       test:function(){ return !!S.konami; } },
    { id:'wanderer',    icon:'🧭', name:'漫游者',     desc:'访问过 5 个不同页面',    test:function(){ return pageCount() >= 5; } },
    { id:'fastclick',   icon:'⚡', name:'手速惊人',   desc:'单页点击 50 次',         test:function(){ return (S.clickMax||0) >= 50; } },
    { id:'daily',       icon:'📖', name:'今日份',     desc:'查看过每日一词',         test:function(){ return !!S.daily; } },
    { id:'gamer',       icon:'🕹️', name:'爱玩的人',   desc:'进过一次游戏大厅',       test:function(){ return been('/play/games'); } },
    { id:'collector',   icon:'📊', name:'围观高手',   desc:'进过排行榜',             test:function(){ return been('/play/games/leaderboard'); } },
    { id:'wanderer10',  icon:'🧩', name:'集卡癖',     desc:'访问过 10 个不同页面',   test:function(){ return pageCount() >= 10; } },
    { id:'allgames',    icon:'🏆', name:'全勤玩家',   desc:'10 款游戏全部进过',      test:function(){
      for (var i = 0; i < GAMES.length; i++) if (!been('/play/games/' + GAMES[i])) return false;
      return true;
    } }
  ];
  GAMES.forEach(function (g) {
    ACH.push({ id:'g_'+g, icon:'🎲', name:g.toUpperCase(), desc:'进过 '+g+' 的游戏页',
      test:(function(x){ return function(){ return been('/play/games/'+x); }; })(g) });
  });
  /* 新增 16 枚 */
  ACH.push(
    { id:'scholar',   icon:'📚', name:'学习空间',   desc:'进过学习空间',         test:function(){ return been('/study'); } },
    { id:'ward9',     icon:'🏫', name:'九号疯人院', desc:'进过九号疯人院',       test:function(){ return been('/study/9'); } },
    { id:'news',      icon:'📰', name:'快报读者',   desc:'进过大九班快报',       test:function(){ return been('/study/9/news'); } },
    { id:'photos',    icon:'🖼️', name:'原报与影像', desc:'进过原报与影像',       test:function(){ return been('/study/9/news/photos'); } },
    { id:'wiki',      icon:'📖', name:'维基读者',   desc:'进过维基',             test:function(){ return been('/study/9/weiji'); } },
    { id:'links',     icon:'🔗', name:'友情链接',   desc:'进过友情链接',         test:function(){ return been('/study/links'); } },
    { id:'ajs',       icon:'🌀', name:'安机刷',     desc:'进过安机刷',           test:function(){ return been('/play/ajs'); } },
    { id:'achwall',   icon:'🎖️', name:'照镜子',     desc:'进过成就墙',           test:function(){ return been('/play/achievements'); } },
    { id:'playspace', icon:'🎪', name:'娱乐空间',   desc:'进过娱乐空间',         test:function(){ return been('/play'); } },
    { id:'weekend',   icon:'☀️', name:'周末访客',   desc:'周末来过',             test:function(){ return !!S.weekend; } },
    { id:'returnee',  icon:'🔁', name:'回头客',     desc:'两个不同日期来过',     test:function(){ return (S.days||[]).length >= 2; } },
    { id:'regular',   icon:'🚪', name:'常客',       desc:'累计访问 10 次',       test:function(){ return (S.visits||0) >= 10; } },
    { id:'scroller',  icon:'⬇️', name:'一读到底',   desc:'把页面滚到底',         test:function(){ return !!S.scroll; } },
    { id:'centurion', icon:'💥', name:'百击',       desc:'单页点击 100 次',      test:function(){ return (S.clickMax||0) >= 100; } },
    { id:'submitter', icon:'🏅', name:'榜上有名',   desc:'提交过成绩',           test:function(){ return !!S.submit; } },
    { id:'twenty',    icon:'🗺️', name:'二十页',     desc:'访问过 20 个不同页面', test:function(){ return pageCount() >= 20; } }
  );
  /* 第 36 枚：集齐其它 20 枚 */
  ACH.push({ id:'veteran', icon:'👑', name:'老玩家', desc:'已达成 20 枚成就',
    test:function(){ return Object.keys(S.unlocked||{}).length >= 20; } });

  /* 兼容旧版记录：只合并本表内存在的 id */
  var IDS = {}; ACH.forEach(function (a) { IDS[a.id] = 1; });
  LEGACY.forEach(function (k) {
    try {
      var v = JSON.parse(localStorage.getItem(k) || 'null');
      if (!v) return;
      var put = function (id) { if (IDS[id] && !S.unlocked[id]) S.unlocked[id] = Date.now(); };
      if (Array.isArray(v)) v.forEach(function (x) { if (typeof x === 'string') put(x); });
      else if (typeof v === 'object') Object.keys(v).forEach(put);
    } catch (e) {}
  });

  /* ---- 判定 + 提示 ---- */
  function toast(list) {
    var box = document.createElement('div');
    box.setAttribute('style','position:fixed;right:18px;bottom:18px;z-index:2147483647;'
      +'background:linear-gradient(135deg,#1b2440,#2a1c3f);color:#eaf6ff;border:1px solid #4de2c0;'
      +'border-radius:14px;padding:14px 18px;font:14px/1.7 system-ui,"Microsoft YaHei",sans-serif;'
      +'box-shadow:0 8px 30px rgba(0,0,0,.5);max-width:300px');
    box.innerHTML = '<div style="color:#4de2c0;font-weight:700;margin-bottom:4px">🏆 成就达成</div>'
      + list.map(function (a) { return a.icon + ' ' + a.name; }).join('<br>');
    document.body.appendChild(box);
    setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 3600);
  }
  function check() {
    var fresh = [];
    ACH.forEach(function (a) {
      if (S.unlocked[a.id]) return;
      var ok = false;
      try { ok = !!a.test(S); } catch (e) {}
      if (ok) { S.unlocked[a.id] = Date.now(); fresh.push(a); }
    });
    save();
    if (fresh.length && document.body) toast(fresh);
  }
  check();

  window.AchData = { list: ACH, state: S };
})();
