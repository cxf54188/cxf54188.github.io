/* ============================================================
   通用留言板 · 多板块隔离版
   ------------------------------------------------------------
   一个板块 = 一个 GitHub Issue，留言 = 该 Issue 下的评论。
   页面上每个留言区用 data-guestbook="<板块id>" 指定归属，
   同一页可以并排放多个留言区，各自独立读取、独立提交。

   自动发现容器：
     找一个标题为「留言板 · <板块id>」的 open Issue 当容器。
     建好 Issue 不用改本文件；KNOWN_ISSUES 里可写死编号加速。

   格式约定：只认 【名字】 内容 的评论，其它一律忽略
     （自动回复、Leaderboard 成绩文本、不带【】前缀的评论）。
   历史评论不用删。

   身份：复用 /assets/score.js 的 GitHub 登录会话（ScoreBridge）。
     在游戏里登录过一次，所有留言区都能发；名字 = GitHub 登录名。
     不弹窗索要 PAT，不把令牌写进仓库。

   引入（页面 </body> 前，顺序不能反）：
     <script src="/assets/score.js"></script>
     <script src="/study/9/news/guestbook.js"></script>
============================================================ */

(function () {
  'use strict';

  var OWNER = 'cxf54188';
  var REPO  = 'cxf54188.github.io';
  var ISSUES_API = 'https://api.github.com/repos/' + OWNER + '/' + REPO + '/issues';
  var TITLE_PREFIX = '留言板 · ';

  /* 已知编号：写了就省一次列表请求。新建的板块留空即可自动发现 */
  var KNOWN_ISSUES = { news: 1 };

  /* 板块显示名，只用于提示文字；新增板块不必在这里登记 */
  var LABELS = {
    news:   '大九班快报 · 读者留言',
    photos: '原报与影像',
    weiji:  '课堂违纪互动看板',
    links:  '友情链接',
    ajs:    '安机刷'
  };

  var MSG_RE = /^【([^】]{1,20})】\s*([\s\S]*)$/;
  var CACHE_KEY = 'gb_issue_map_v1';
  var CACHE_MS = 10 * 60 * 1000;

  var insts = [];          // 页面上所有留言区实例
  var issueMap = {};       // 板块id -> Issue 编号
  var loginQueue = null;   // 多实例共享一次登录

  /* ---------- score.js 会话 ---------- */
  function bridge() { return window.ScoreBridge || null; }
  function session() {
    var b = bridge();
    if (!b || !b.getSession) return null;
    try { return b.getSession(); } catch (e) { return null; }
  }
  function player() {
    var b = bridge();
    if (!b || !b.getPlayer) return '';
    try { return b.getPlayer() || ''; } catch (e) { return ''; }
  }

  /* 多个留言区同时点提交时，只弹一次登录面板 */
  function ensureLogin(cb) {
    var s = session();
    if (s) { cb(s); return; }
    if (loginQueue) { loginQueue.push(cb); return; }
    var b = bridge();
    if (!b || !b.login) { cb(null); return; }
    loginQueue = [cb];
    b.login(function () {
      var q = loginQueue;
      loginQueue = null;
      var s2 = session();
      q.forEach(function (f) { f(s2); });
    });
  }

  /* ---------- 自动发现容器 Issue ---------- */
  function discover() {
    var cached = null;
    try { cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null'); } catch (e) {}
    if (cached && Date.now() - cached.t < CACHE_MS) return Promise.resolve(cached.m);

    return fetch(ISSUES_API + '?state=open&per_page=100&sort=created&direction=desc', {
      headers: { 'Accept': 'application/vnd.github+json' }
    }).then(function (r) {
      if (!r.ok) throw new Error('列表读取失败 ' + r.status);
      return r.json();
    }).then(function (arr) {
      var m = {};
      (arr || []).forEach(function (it) {
        if (it.pull_request) return;
        var t = it.title || '';
        if (t.indexOf(TITLE_PREFIX) !== 0) return;
        var id = t.slice(TITLE_PREFIX.length).trim();
        if (id && m[id] == null) m[id] = it.number;
      });
      try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), m: m })); } catch (e) {}
      return m;
    });
  }

  /* ---------- 单实例：读取 ---------- */
  function commentsUrl(num) { return ISSUES_API + '/' + num + '/comments'; }

  function fetchComments(num) {
    return fetch(commentsUrl(num) + '?per_page=100', {
      headers: { 'Accept': 'application/vnd.github+json' }
    }).then(function (r) {
      if (!r.ok) throw new Error('读取失败（' + r.status + '）');
      return r.json();
    }).then(function (list) {
      return (list || []).map(function (c) {
        var m = (c.body || '').match(MSG_RE);
        if (!m) return null;
        var text = (m[2] || '').trim();
        if (text.length < 2 || text.length > 300) return null;
        return { name: m[1], text: text, time: c.created_at };
      }).filter(Boolean);
    });
  }

  function postComment(num, name, text, token) {
    return fetch(commentsUrl(num), {
      method: 'POST',
      headers: {
        'Accept': 'application/vnd.github+json',
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + token
      },
      body: JSON.stringify({ body: '【' + name + '】 ' + text })
    }).then(function (r) {
      if (r.status === 401) throw new Error('登录已失效，请重新登录');
      if (r.status === 403) throw new Error('令牌权限不足');
      if (r.status === 404) throw new Error('留言板 Issue 不存在');
      if (!r.ok) throw new Error('发送失败（' + r.status + '）');
      return r.json();
    });
  }

  /* ---------- 单实例：渲染 ---------- */
  function formatTime(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    var pad = function (n) { return n < 10 ? '0' + n : '' + n; };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
           ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function render(inst, comments) {
    inst.list.innerHTML = '';
    if (!comments.length) {
      inst.list.innerHTML = '<p class="guestbook__empty">还没有留言，来做第一个吧！</p>';
      return;
    }
    comments.slice().reverse().forEach(function (c) {
      var div = document.createElement('article');
      div.className = 'gb-item';
      div.innerHTML =
        '<header class="gb-item__head">' +
          '<span class="gb-item__name"></span>' +
          '<time class="gb-item__time">' + formatTime(c.time) + '</time>' +
        '</header>' +
        '<p class="gb-item__text"></p>';
      div.querySelector('.gb-item__name').textContent = c.name;
      div.querySelector('.gb-item__text').textContent = c.text;
      inst.list.appendChild(div);
    });
  }

  function hint(inst, msg, type) {
    if (!inst.hint) return;
    inst.hint.textContent = msg || '';
    inst.hint.className = 'guestbook__hint' + (type ? ' guestbook__hint--' + type : '');
  }

  function syncName(inst) {
    var p = player();
    if (p) {
      inst.name.value = p;
      inst.name.readOnly = true;
      inst.name.title = '与 GitHub 登录名一致';
      hint(inst, '已登录 @' + p, 'ok');
    } else {
      inst.name.value = '';
      inst.name.readOnly = false;
      inst.name.placeholder = '请先登录 GitHub';
      hint(inst, '与游戏排行榜共用一次 GitHub 登录', '');
    }
  }

  /* ---------- 单实例：提交 ---------- */
  function send(inst, name, text) {
    var s = session();
    if (!s) {
      inst.pending = { name: name, text: text };
      hint(inst, '正在打开 GitHub 登录…', 'ok');
      ensureLogin(function () {
        var p2 = player();
        inst.pending = null;
        syncName(inst);
        if (!p2) { hint(inst, '登录未完成，请重试', 'err'); return; }
        send(inst, p2, text);
      });
      return;
    }
    hint(inst, '张贴中……', 'ok');
    postComment(inst.num, name.slice(0, 20), text, s.token)
      .then(function () {
        inst.text.value = '';
        hint(inst, '张贴成功！', 'ok');
        return fetchComments(inst.num);
      })
      .then(function (list) { render(inst, list); })
      .catch(function (err) { hint(inst, err.message || '发送失败', 'err'); });
  }

  /* ---------- 收集页面上的留言区 ---------- */
  function collect() {
    var boxes = document.querySelectorAll('[data-guestbook]');
    if (!boxes.length) {
      /* 向后兼容：没有 data 属性时，把旧版单实例当作 news */
      var old = document.querySelector('.guestbook') || document.getElementById('gbList');
      if (old) old.setAttribute('data-guestbook', 'news');
      boxes = document.querySelectorAll('[data-guestbook]');
    }
    Array.prototype.forEach.call(boxes, function (box) {
      var form = box.querySelector('.guestbook__form') || document.getElementById('gbForm');
      var list = box.querySelector('.guestbook__list') || document.getElementById('gbList');
      if (!form || !list) return;
      var inst = {
        id:   box.getAttribute('data-guestbook') || 'news',
        box:  box,
        form: form,
        list: list,
        name: form.querySelector('.guestbook__name') || document.getElementById('gbName'),
        text: form.querySelector('.guestbook__input') || document.getElementById('gbText'),
        hint: form.querySelector('.guestbook__hint') || document.getElementById('gbHint'),
        num:  0,
        pending: null
      };
      if (!inst.name || !inst.text) return;
      insts.push(inst);
      syncName(inst);
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!inst.num) { hint(inst, '留言板容器未就绪，请刷新页面', 'err'); return; }
        var text = inst.text.value.trim();
        if (text.length < 2) { hint(inst, '内容太短啦，至少写 2 个字。', 'err'); return; }
        if (text.length > 300) { hint(inst, '最多 300 字哦。', 'err'); return; }
        var s = session();
        send(inst, (s && s.login) || player() || inst.name.value.trim(), text);
      });
    });
  }

  /* ---------- 启动 ---------- */
  function start() {
    collect();
    if (!insts.length) return;

    discover().catch(function () { return {}; }).then(function (found) {
      issueMap = Object.assign({}, found || {}, KNOWN_ISSUES || {});
      insts.forEach(function (inst) {
        var num = Number(issueMap[inst.id]) || 0;
        inst.num = num;
        if (!num) {
          inst.list.innerHTML = '<p class="guestbook__empty">'
            + '留言板还没建好：请在仓库新建一个标题为「'
            + TITLE_PREFIX + inst.id + '」的 Issue。</p>';
          hint(inst, '缺少容器 Issue', 'err');
          return;
        }
        fetchComments(num)
          .then(function (list) { render(inst, list); })
          .catch(function () {
            inst.list.innerHTML = '<p class="guestbook__empty">留言暂时加载不出来，刷新试试。</p>';
          });
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
