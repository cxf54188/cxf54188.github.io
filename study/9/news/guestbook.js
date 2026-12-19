/* ============================================================
   大九班快报 · 读者留言板
   ------------------------------------------------------------
   数据存储：GitHub Issues
   任何人都能读；发留言需把 GitHub 个人访问令牌（PAT）填在下方
   GUESTBOOK_TOKEN 处。PAT 只需 "repo" 权限（公开仓库的最小权限），
   由你自己保管、不要提交到代码里。

   首次使用：
     1. 在仓库中建一个 Issue，标题为 "大九班快报 · 留言板"，内容任意。
       记下它的编号，填到 GUESTBOOK_ISSUE 里。
     2. 把你的 PAT 填到 GUESTBOOK_TOKEN（或用下面的提示临时填写）。
   留言以该 Issue 下的评论形式保存，刷新、换设备、换账号都能看见。
============================================================ */

(function () {
  'use strict';

  /* ---------- 配置（改成你自己的） ---------- */
  var REPO_OWNER = 'cxf54188';
  var REPO_NAME  = 'cxf54188.github.io';
  var GUESTBOOK_ISSUE = 1;              // 留言板 Issue 的编号
  var GUESTBOOK_TOKEN = '';             // 你的 GitHub PAT，留空则提示手动填
  /* ---------------------------------------- */

  var NAME_KEY = 'djb_guestbook_name';
  var listEl, formEl, nameEl, textEl, hintEl;

  function $(s, c) { return (c || document).querySelector(s); }

  /* ---------- 读取：用公开 API，无需登录 ---------- */
  function fetchComments() {
    var url = 'https://api.github.com/repos/' + REPO_OWNER + '/' + REPO_NAME +
              '/issues/' + GUESTBOOK_ISSUE + '/comments?per_page=100';
    return fetch(url, { headers: { 'Accept': 'application/vnd.github.v3+json' } })
      .then(function (r) {
        if (!r.ok) throw new Error('读取失败（' + r.status + '）');
        return r.json();
      })
      .then(function (list) {
        return list.map(function (c) {
          var body = c.body || '';
          var m = body.match(/^【([^】]{1,20})】\s*([\s\S]*)$/);
          return {
            name: m ? m[1] : '匿名',
            text: m ? m[2] : body,
            time: c.created_at
          };
        });
      });
  }

  /* ---------- 写入：需要 PAT ---------- */
  function postComment(name, text, token) {
    var url = 'https://api.github.com/repos/' + REPO_OWNER + '/' + REPO_NAME +
              '/issues/' + GUESTBOOK_ISSUE + '/comments';
    return fetch(url, {
      method: 'POST',
      headers: {
        'Accept': 'application/vnd.github.v3+json',
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + token
      },
      body: JSON.stringify({ body: '【' + name + '】 ' + text })
    }).then(function (r) {
      if (r.status === 401 || r.status === 403) throw new Error('令牌无效或无权限');
      if (r.status === 404) throw new Error('仓库或留言板 Issue 不存在');
      if (!r.ok) throw new Error('发送失败（' + r.status + '）');
      return r.json();
    });
  }

  /* ---------- 内容过滤 ---------- */
  function isClean(text) {
    return text.length >= 2 && text.length <= 300;
  }

  /* ---------- 时间格式化 ---------- */
  function formatTime(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    var pad = function (n) { return n < 10 ? '0' + n : '' + n; };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
           ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  /* ---------- 渲染 ---------- */
  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, function (ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  }

  function render(comments) {
    listEl.innerHTML = '';
    if (!comments.length) {
      listEl.innerHTML = '<p class="guestbook__empty">还没有留言，来做第一个吧！</p>';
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
      listEl.appendChild(div);
    });
  }

  function showHint(msg, type) {
    hintEl.textContent = msg || '';
    hintEl.className = 'guestbook__hint' + (type ? ' guestbook__hint--' + type : '');
  }

  /* ---------- 初始化 ---------- */
  function init() {
    listEl = $('#gbList');
    formEl = $('#gbForm');
    nameEl = $('#gbName');
    textEl = $('#gbText');
    hintEl = $('#gbHint');
    if (!listEl) return;

    var saved = '';
    try { saved = sessionStorage.getItem(NAME_KEY) || ''; } catch (e) {}
    nameEl.value = saved;

    /* 读取留言 */
    fetchComments()
      .then(render)
      .catch(function () {
        listEl.innerHTML = '<p class="guestbook__empty">留言暂时加载不出来，刷新试试。</p>';
      });

    /* 提交留言 */
    formEl.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = nameEl.value.trim() || '九班同学';
      var text = textEl.value.trim();
      if (!isClean(text)) { showHint('内容太短啦，至少写 2 个字。', 'err'); return; }
      if (text.length > 300) { showHint('最多 300 字哦。', 'err'); return; }

      var token = GUESTBOOK_TOKEN;
      if (!token) {
        token = window.prompt('首次发留言需要 GitHub 令牌（PAT）。\n请到 https://github.com/settings/tokens 生成一个，只需勾选 repo 权限：', '');
        if (!token) { showHint('没有令牌无法发布，但你可以继续浏览别人的留言。', 'err'); return; }
        token = token.trim();
      }

      showHint('张贴中……', 'ok');
      postComment(name.slice(0, 20), text, token)
        .then(function () {
          textEl.value = '';
          try { sessionStorage.setItem(NAME_KEY, name); } catch (e) {}
          showHint('张贴成功！', 'ok');
          return fetchComments();
        })
        .then(render)
        .catch(function (err) { showHint(err.message || '发送失败', 'err'); });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
