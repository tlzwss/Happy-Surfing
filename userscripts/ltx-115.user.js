// ==UserScript==
// @name         LTX 破解资源库 · 一键下载
// @namespace    ltx-115
// @version      2.5.0
// @description  在 Jasna-LTX 资源库将 ed2k / 磁力链接一键提交到 115 云下载（115 专用精简版，已移除 aria2 / qBittorrent / CloudDrive2）
// @match        https://ltxlib.dpdns.org/*
// @run-at       document-end
// @grant        GM_xmlhttpRequest
// @connect      115.com
// @connect      clouddownload.115.com
// @homepageURL  https://github.com/tlzwss/Happy-Surfing
// @updateURL    https://raw.githubusercontent.com/tlzwss/Happy-Surfing/main/userscripts/ltx-115.meta.js
// @downloadURL  https://raw.githubusercontent.com/tlzwss/Happy-Surfing/main/userscripts/ltx-115.user.js
// ==/UserScript==

(function () {
  'use strict';

  const API = 'https://clouddownload.115.com/web/';
  const API_ORIGIN = 'https://clouddownload.115.com';
  const TIMEOUT = 20000;
  const MAX_URLS = 500;
  const MAX_URL_LEN = 16384;
  const MAX_DIR_LEN = 128;
  const MAX_DETAIL_LEN = 2 * 1024 * 1024;
  const MIN_ADD_GAP_MS = 250;

  if (!document.querySelector('meta[name="ltx-app"]')) return;

  function request(opts, netMsg) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        ...opts,
        timeout: TIMEOUT,
        redirect: 'error',
        onload: r => {
          if (!r.finalUrl) return reject(new Error('响应来源校验失败，已拦截'));
          let origin = '';
          try { origin = new URL(r.finalUrl).origin; }
          catch { return reject(new Error('目标服务返回了无效地址')); }
          if (origin !== API_ORIGIN) return reject(new Error('目标服务发生了跨源重定向，已拦截'));
          resolve({ status: r.status, text: r.responseText ?? '' });
        },
        onerror: () => reject(new Error(netMsg)),
        ontimeout: () => reject(new Error('请求超时')),
      });
    });
  }

  const LINK = /^(?:ed2k:\/\/\|file\|[^|\r\n]+\|\d+\|[0-9a-f]{32}\|(?:h=[a-z2-7]{32}\|)?(?:s=[^\s|]+\|)?\/?|magnet:\?[^\s\u0000-\u001f\u007f]+)$/i;

  function checkLinks(urls) {
    if (!Array.isArray(urls) || !urls.length || urls.length > MAX_URLS ||
        !urls.every(u => typeof u === 'string' && u.length <= MAX_URL_LEN &&
          !/[\u0000-\u001f\u007f]/.test(u) && LINK.test(u))) {
      throw new Error('仅支持 ed2k 或磁力链接');
    }
    return urls;
  }

  function cleanDir(value) {
    if (value == null || value === '') return '';
    if (typeof value !== 'string' || /[\u0000-\u001f\u007f]/.test(value) || value.length > MAX_DIR_LEN) {
      throw new Error('保存目录 ID 无效');
    }
    return value.trim();
  }

  const DUP_MSG_RE = /无法重复|任务已存在|重复(?:下载|添加)|请勿重复|无需重复|already exists/i;

  const isDup115 = j => {
    if (!j || typeof j !== 'object') return false;
    const code = Number(j.errcode ?? j.errno ?? j.code);
    if (code === 10008) return true;
    const msg = String(j.error_msg || j.error || j.msg || '');
    return DUP_MSG_RE.test(msg);
  };

  const errMsg = j => {
    const o = j && typeof j === 'object' ? j : {};
    const code = o.errcode ?? o.errno ?? o.code;
    const msg = String(o.error_msg || o.error || o.msg || `错误码 ${code ?? '未知'}`).slice(0, 160);
    return code === 911 ? `${msg}（请先登录 115.com，或前往 115 云下载手动添加一次任务完成验证）` : msg;
  };

  async function add115(urls, dir) {
    const form = new URLSearchParams({ ac: 'add_task_urls' });
    urls.forEach((u, i) => form.set(`url[${i}]`, u));
    if (dir) form.set('wp_path_id', dir);
    const r = await request({
      method: 'POST',
      url: API,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      data: form.toString(),
    }, '网络异常，请检查 115.com 连通性');
    let j;
    try { j = JSON.parse(r.text); }
    catch { return { ok: false, stop: true, msg: `HTTP ${r.status}，可能未登录 115` }; }
    if (!j || typeof j !== 'object') return { ok: false, msg: `HTTP ${r.status}，115 返回格式异常` };
    if (!j.state) {
      if (isDup115(j)) return { ok: true, existed: true, msg: errMsg(j) };
      const code = j.errcode ?? j.errno ?? j.code;
      return { ok: false, stop: code === 911, msg: errMsg(j) };
    }
    const results = Array.isArray(j.result) ? j.result : [];
    const failed = results.filter(x => !x || !x.state);
    const dup = failed.filter(isDup115);
    const realFailed = failed.filter(x => !isDup115(x));
    const addedOk = results.length - failed.length;
    if (!results.length || !realFailed.length) {
      if (dup.length && !addedOk) return { ok: true, existed: true, msg: errMsg(dup[0]) };
      if (dup.length) return { ok: true, msg: `成功 ${addedOk} 个，存量 ${dup.length} 个` };
      return { ok: true, msg: `${urls.length} 个链接` };
    }
    const ok = addedOk + dup.length;
    const parts = [`成功 ${addedOk} 个`];
    if (dup.length) parts.push(`存量 ${dup.length} 个`);
    parts.push(`失败 ${realFailed.length} 个：${errMsg(realFailed[0])}`);
    return { ok: ok > 0, msg: parts.join('，') };
  }

  const inflight = new Set();
  let adding = false;
  let lastAddAt = 0;

  function on(event, handle) {
    document.addEventListener(event, async e => {
      let req;
      try {
        if (typeof e.detail !== 'string' || e.detail.length > MAX_DETAIL_LEN) return;
        req = JSON.parse(e.detail);
      } catch { return; }
      if (!req || typeof req !== 'object' || Array.isArray(req)) return;
      const key = typeof req.id === 'string' || typeof req.id === 'number' ? String(req.id) : '';
      if (key) {
        if (inflight.has(key)) return;
        inflight.add(key);
      }
      let r;
      try { r = await handle(req); }
      catch (err) { r = { ok: false, msg: err?.message || '脚本内部错误', ...(err?.stop ? { stop: true } : {}) }; }
      finally { if (key) inflight.delete(key); }
      document.dispatchEvent(new CustomEvent('ltx115:result', { detail: JSON.stringify({ id: req.id, ...r }) }));
    });
  }

  on('ltx115:add', async req => {
    const target = req.target && typeof req.target === 'object' && !Array.isArray(req.target) ? req.target : {};
    if ((target.type ?? '115') !== '115') {
      return { ok: false, msg: '当前脚本为 115 专用版，不支持该下载方式' };
    }
    const urls = checkLinks(req.urls);
    const dir = cleanDir(target.dir);
    const now = Date.now();
    if (adding || now - lastAddAt < MIN_ADD_GAP_MS) {
      return { ok: false, msg: '提交过于频繁，请稍后重试' };
    }
    adding = true;
    lastAddAt = now;
    try { return await add115(urls, dir); }
    finally { adding = false; }
  });

  on('ltx115:test', req => {
    const target = req.target && typeof req.target === 'object' && !Array.isArray(req.target) ? req.target : {};
    if ((target.type ?? '115') !== '115') {
      return { ok: false, msg: '当前脚本为 115 专用版，不支持该下载方式' };
    }
    return { ok: false, msg: '该方式无需测试' };
  });

  // 监听器注册完成后再点亮标记，避免页面看到标记却发事件落空
  document.documentElement.dataset.ltx115 = '4';
  document.dispatchEvent(new CustomEvent('ltx115:ready'));
})();
