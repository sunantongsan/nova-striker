const copy = require('../localization/duck-invite.json');
const origin = 'https://nova-striker-updates.vercel.app';
const store = 'https://play.google.com/store/apps/details?id=com.sunantongsan.novastriker';
const image = origin + '/duck-invite-v1.jpg?brand=duck-clans';
const starts = Date.parse('2026-12-02T00:00:00+07:00');
const ends = Date.parse('2027-03-02T00:00:00+07:00');
const esc = s => s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

module.exports = function invitation(req, res) {
  const {lang, code} = req.query;
  if (typeof lang !== 'string' || !Object.hasOwn(copy,lang) ||
      (code !== undefined && (typeof code !== 'string' || !/^[A-F0-9]{12}$/.test(code)))) {
    return res.status(404).send('Invitation not found');
  }
  const t = copy[lang];
  const now = Date.now();
  const active = now >= starts && now < ends;
  const url = origin + '/invite/' + lang + (code ? '/' + code : '');
  const game = lang === 'th' ? 'Duck Clans สงครามเป็ด' : 'Duck Clans';
  const title = active ? t.headline : game;
  const date = new Intl.DateTimeFormat(lang,{dateStyle:'long',timeZone:'Asia/Bangkok'}).format(ends-1);
  const deadline = t.ends + ' ' + date + ' (GMT+7)';
  const instruction = code ? t.auto : t.redeem;
  const target = active && code ? store + '&referrer=' + encodeURIComponent('duck_invite=' + code) : store;
  const description = active ? [instruction,deadline,t.pitch].join(' · ') : t.pitch + ' · ' + t.download;
  const tags = {'og:type':'website','og:title':title,'og:site_name':'Duck Clans','og:description':description,
    'og:url':url,'og:image':image,'og:image:type':'image/jpeg','og:image:width':'1200','og:image:height':'630','og:image:alt':game};
  const meta = Object.entries(tags).map(([key,val])=>'<meta property="'+key+'" content="'+esc(val)+'">').join('\n');
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.setHeader('Cache-Control','public, max-age=0, s-maxage='+ Math.max(0,Math.min(300,Math.floor((ends-Date.now())/1000))) );
  return res.status(200).send(`<!doctype html><html lang="${lang}" dir="${lang==='ar'?'rtl':'ltr'}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<link rel="canonical" href="${url}"><meta name="description" content="${esc(description)}">${meta}
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${image}">
<style>*{box-sizing:border-box}body{margin:0;background:#eff4df;color:#233e31;font:17px/1.55 system-ui,sans-serif;padding:clamp(12px,4vw,44px)}main{max-width:650px;margin:auto;background:#fffdf4;overflow:hidden;border-radius:20px;box-shadow:0 6px 28px #203b271c}img{display:block;width:100%;height:auto}section{padding:clamp(16px,4vw,32px)}h1{font-size:clamp(25px,5vw,40px);line-height:1.18;margin:0}p{margin:8px 0 14px}a{display:inline-block;padding:12px 22px;color:white;background:#176636;font-weight:700;border-radius:12px;text-decoration:none}aside{margin-top:18px;padding:12px 16px;border-inline-start:4px solid #e6ae37;background:#fff2ca}code{user-select:all;font-size:1.1em;font-weight:bold}small{color:#53634f}</style></head>
<body><main><img src="${image}" width="1200" height="630" alt="${game}"><section><h1>${title}</h1><p>${esc(t.pitch)}</p>
<a href="${esc(target)}">${esc(t.download)}</a>${active ? `<aside><p>${esc(instruction)}</p>${code ? `<details><summary>${esc(t.fallback)}</summary><code dir="ltr">${code}</code><p>${esc(t.redeem)}</p></details>` : ''}<small>${esc(deadline)}</small></aside>` : ''}</section></main></body></html>`);
};
