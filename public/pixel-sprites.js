/* Original pixel residents, drawn entirely with Canvas primitives. */
(function (root) {
  'use strict';

  const residentPalette = {
    mei:  { hair: '#49302b', skin: '#efbf91', shirt: '#e78b68', trim: '#f5d36f', pants: '#76514a', shoes: '#49352f', style: 'bob' },
    jun:  { hair: '#302b2b', skin: '#dba77f', shirt: '#7898ad', trim: '#a9653e', pants: '#4d5960', shoes: '#34383a', style: 'short' },
    an:   { hair: '#352b43', skin: '#e8bd9f', shirt: '#aa91b8', trim: '#426754', pants: '#55506e', shoes: '#43394a', style: 'long' },
    bo:   { hair: '#34302a', skin: '#c98f6d', shirt: '#5a9a87', trim: '#eee7d5', pants: '#475456', shoes: '#383933', style: 'short' },
    qing: { hair: '#59402e', skin: '#efc49c', shirt: '#e8c878', trim: '#758da3', pants: '#65758a', shoes: '#584639', style: 'part' },
    lin:  { hair: '#47392e', skin: '#e7b892', shirt: '#92a982', trim: '#466d4d', pants: '#59634d', shoes: '#453b32', style: 'tie' },
    wei:  { hair: '#38272c', skin: '#f0c29c', shirt: '#e87570', trim: '#788b4c', pants: '#5c4b56', shoes: '#45333a', style: 'pony' },
    tao:  { hair: '#382f2a', skin: '#d29a75', shirt: '#6396a2', trim: '#315b62', pants: '#46565b', shoes: '#343b3c', style: 'cap' },
    yue:  { hair: '#4b3438', skin: '#f0c5a5', shirt: '#b48bc3', trim: '#e27c78', pants: '#655d86', shoes: '#4a3e55', style: 'fluff' },
    ke:   { hair: '#49362a', skin: '#dfae85', shirt: '#82b69b', trim: '#a86c3d', pants: '#526b62', shoes: '#3c443d', style: 'spike' },
    ning: { hair: '#66503a', skin: '#e8bd99', shirt: '#9dba79', trim: '#416b45', pants: '#64734f', shoes: '#4a4935', style: 'curl' },
    mo:   { hair: '#3d2926', skin: '#deb18e', shirt: '#c99b73', trim: '#68463b', pants: '#594849', shoes: '#3d302d', style: 'wave' }
  };

  const byName = {
    '林梅': 'mei', '陈峻': 'jun', '苏安': 'an', '周博': 'bo', '唐晴': 'qing', '许琳': 'lin',
    '吴薇': 'wei', '赵涛': 'tao', '叶悦': 'yue', '何可': 'ke', '白宁': 'ning', '顾墨': 'mo'
  };
  const fallback = residentPalette.mei;
  const dark = '#332c2b';

  function paletteFor(r) {
    if (r && typeof r === 'object') {
      const id = r.id || r.residentId || r.name;
      return residentPalette[id] || residentPalette[byName[id]] || fallback;
    }
    return residentPalette[r] || residentPalette[byName[r]] || fallback;
  }

  function drawResident(ctx, r, px, py, dir, frame, scale) {
    if (!ctx) return;
    const p = paletteFor(r);
    const s = Math.max(1, Number(scale) || 1);
    const walk = Math.max(0, Number(frame) || 0) === 0 ? 0 : ((Number(frame) || 0) & 1 ? 1 : -1);
    const d = ['down', 'up', 'left', 'right'].includes(dir) ? dir : 'down';
    ctx.save();
    ctx.translate(Math.round(px), Math.round(py));
    ctx.scale(s, s);
    ctx.imageSmoothingEnabled = false;

    // Soft, two-tone oval contact shadow.
    ctx.fillStyle = 'rgba(37,48,34,.24)';
    if (typeof ctx.ellipse === 'function') {
      ctx.beginPath(); ctx.ellipse(0, 8, 8, 2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(37,48,34,.18)';
      ctx.beginPath(); ctx.ellipse(0, 7, 6, 1, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillRect(-8, 7, 16, 2);
      ctx.fillStyle = 'rgba(37,48,34,.18)'; ctx.fillRect(-6, 6, 12, 1);
    }

    // Local character canvas: 16x20 logical pixels, anchored at the feet.
    const rect = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x - 8, y - 20, w, h); };
    const leg = walk ? (walk === 1 ? 1 : -1) : 0;
    // Feet and legs visibly alternate while the body stays planted.
    if (d === 'down' || d === 'up') {
      rect(4 + leg, 16, 3, 3, p.pants); rect(9 - leg, 16, 3, 3, p.pants);
      rect(3 + leg, 18, 4, 2, p.shoes); rect(9 - leg, 18, 4, 2, p.shoes);
      rect(3, 10, 10, 7, p.shirt); rect(2, 12 + leg, 2, 4, p.shirt); rect(12, 12 - leg, 2, 4, p.shirt);
      rect(1, 15 + leg, 2, 2, p.skin); rect(13, 15 - leg, 2, 2, p.skin);
      rect(4, 11, 8, 1, p.trim);
      if (d === 'down') {
        rect(3, 2, 10, 8, p.hair); rect(4, 3, 8, 7, p.skin);
        rect(4, 2, 8, 2, p.hair); rect(3, 4, 2, 4, p.hair); rect(11, 4, 2, 4, p.hair);
        rect(5, 6, 1, 1, dark); rect(10, 6, 1, 1, dark); rect(7, 8, 2, 1, '#b66f68');
        if (p.style === 'cap') { rect(3, 2, 10, 2, p.trim); rect(5, 1, 6, 1, p.trim); }
        if (p.style === 'pony') rect(12, 4, 2, 4, p.hair);
        if (p.style === 'tie') rect(7, 4, 2, 3, p.hair);
      } else {
        rect(3, 2, 10, 8, p.hair); rect(4, 8, 8, 2, p.skin);
        rect(4, 1, 8, 2, p.hair);
        if (p.style === 'cap') { rect(3, 2, 10, 2, p.trim); rect(5, 1, 6, 1, p.trim); }
        if (p.style === 'pony') rect(12, 4, 2, 4, p.hair);
      }
    } else {
      // Profile silhouette; mirror the same readable profile to either side.
      ctx.save();
      if (d === 'left') { ctx.translate(0, 0); ctx.scale(-1, 1); }
      rect(4 + leg, 16, 3, 3, p.pants); rect(9 - leg, 16, 3, 3, p.pants);
      rect(3 + leg, 18, 4, 2, p.shoes); rect(9 - leg, 18, 4, 2, p.shoes);
      rect(4, 10, 9, 7, p.shirt); rect(3, 12, 2, 4, p.shirt); rect(11, 11, 2, 4, p.shirt);
      rect(4, 11, 8, 1, p.trim);
      rect(4, 2, 9, 8, p.hair); rect(5, 3, 7, 7, p.skin); rect(4, 2, 8, 2, p.hair); rect(4, 4, 2, 4, p.hair);
      rect(10, 6, 1, 1, dark);
      if (p.style === 'cap') rect(3, 2, 10, 2, p.trim);
      if (p.style === 'pony') rect(12, 5, 2, 4, p.hair);
      ctx.restore();
    }

    // Distinctive hair silhouettes and small profession/personality accents.
    if (p.style === 'bob' || p.style === 'long') rect(2, 6, 2, 5, p.hair);
    if (p.style === 'long') rect(12, 6, 2, 5, p.hair);
    if (p.style === 'fluff' || p.style === 'curl') { rect(2, 3, 2, 3, p.hair); rect(12, 3, 2, 3, p.hair); }
    if (p.style === 'spike') { rect(5, 0, 2, 2, p.hair); rect(9, 0, 2, 2, p.hair); }
    if (p.style === 'wave' || p.style === 'part') rect(10, 2, 3, 2, p.hair);
    rect(7, 12, 2, 3, p.trim); // simple apron, scarf, tie, or bag marker
    ctx.restore();
  }

  function drawBubble(ctx, text, px, py) {
    if (!ctx) return;
    const content = String(text == null ? '' : text).replace(/[\r\n\t]+/g, ' ').trim();
    if (!content) return;
    ctx.save();
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const maxChars = 14;
    let label = Array.from(content).slice(0, maxChars).join('');
    if (Array.from(content).length > maxChars) label = Array.from(content).slice(0, maxChars - 1).join('') + '…';
    const width = Math.max(24, Math.min(112, ctx.measureText(label).width + 12));
    const height = 20;
    const x = Math.round(px - width / 2), y = Math.round(py - height - 5);
    ctx.fillStyle = '#fffdf4'; ctx.strokeStyle = '#564b3d'; ctx.lineWidth = 1;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, width, height, 5);
    else ctx.rect(x, y, width, height);
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px - 3, y + height - 1); ctx.lineTo(px, y + height + 4); ctx.lineTo(px + 3, y + height - 1);
    ctx.fillStyle = '#fffdf4'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3b352e'; ctx.fillText(label, px, y + height / 2 + .5, width - 8);
    ctx.restore();
  }

  function drawName(ctx, name, px, py) {
    if (!ctx || !name) return;
    ctx.save(); ctx.font = '9px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const label = String(name).slice(0, 12), w = ctx.measureText(label).width + 8;
    ctx.fillStyle = 'rgba(41,49,39,.78)'; ctx.fillRect(px - w / 2, py - 25, w, 12);
    ctx.fillStyle = '#fff7dc'; ctx.fillText(label, px, py - 19);
    ctx.restore();
  }

  root.PixelSprites = { drawResident, drawBubble, drawName, residentPalette };
})(typeof window !== 'undefined' ? window : globalThis);
