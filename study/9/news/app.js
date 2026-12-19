/* ============================================================
   大九班快报 · 互动脚本
   - 精彩瞬间画廊（灯箱）
============================================================ */

(function () {
  'use strict';

  /* ---------- 精彩瞬间画廊 ----------
     字段：src 图片路径、w/h 原始尺寸（用于灯箱按图片比例显示）、cap 说明
     增删照片只需修改这个数组，图片放在 images/gallery/ 目录
  ------------------------------------ */
  var GALLERY = [
    { src: 'images/gallery/g01.jpg', w: 720, h: 309, cap: '开幕式舞龙表演，金鳞翻飞点燃全场' },
    { src: 'images/gallery/g02.jpg', w: 720, h: 214, cap: '入场式上，各班方阵依次经过主席台' },
    { src: 'images/gallery/g03.jpg', w: 720, h: 343, cap: '开幕式特色舞蹈，裙摆展开整齐灵动' },
    { src: 'images/sprint.jpg', w: 1400, h: 411, cap: '迎面穿梭接力：接力棒脱手瞬间，全场屏息' },
    { src: 'images/gallery/g05.jpg', w: 720, h: 982, cap: '男子1000米赛道直击' },
    { src: 'images/gallery/g06.jpg', w: 720, h: 211, cap: '百米赛道集体冲刺瞬间' }
  ];

  /* ============ 工具函数 ============ */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function el(tag, attrs, html) {
    var node = document.createElement(tag);
    for (var k in attrs) node.setAttribute(k, attrs[k]);
    if (html != null) node.innerHTML = html;
    return node;
  }

  /* ============ 画廊渲染 + 灯箱 ============ */
  function renderGallery() {
    var host = $('#galleryGrid');
    if (!host) return;

    GALLERY.forEach(function (item, i) {
      var fig = el('figure', { tabindex: '0', 'data-i': String(i), role: 'button', 'aria-label': item.cap });
      fig.appendChild(el('img', { src: item.src, alt: item.cap, loading: 'lazy' }));
      fig.appendChild(el('figcaption', {}, item.cap));
      host.appendChild(fig);
    });

    var box = $('#lightbox'), img = $('#lightboxImg'), cap = $('#lightboxCap');
    function open(i) {
      var item = GALLERY[i]; if (!item) return;
      img.src = item.src; img.alt = item.cap; cap.textContent = item.cap;
      box.hidden = false; document.body.style.overflow = 'hidden';
    }
    function close() { box.hidden = true; document.body.style.overflow = ''; }

    host.addEventListener('click', function (e) {
      var f = e.target.closest('figure');
      if (f && f.dataset.i !== undefined) open(+f.dataset.i);
    });
    host.addEventListener('keydown', function (e) {
      var f = e.target.closest('figure');
      if (f && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(+f.dataset.i); }
    });
    $('#lightboxClose').addEventListener('click', close);
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }

  /* ============ 初始化 ============ */
  function init() {
    renderGallery();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();


