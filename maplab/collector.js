// Runs in the Maps tab. Each pass reads loaded cards and advances the list.
function scanMaps(){
  const feed=[...document.querySelectorAll('[role="feed"]')].find(e=>e.getClientRects().length);
  if(!feed)return null;
  const rows=[];
  const cards=new Set();
  for(const a of feed.querySelectorAll('a[href*="/maps/place/"]')){
    const card=a.closest('.Nv2PK,[role="article"]')||a.parentElement;
    if(cards.has(card)||!card.getClientRects().length)continue;
    cards.add(card);
    const raw=card.innerText||'';
    if(/^(Sponsored|Ad)$/im.test(raw)||card.querySelector('[data-text-ad],[aria-label="Sponsored"]'))continue;
    const get=s=>card.querySelector(s)?.innerText||'';
    const name=get('.qBF1Pd,.fontHeadlineSmall,[role="heading"]')||a.getAttribute('aria-label');
    if(!name)continue;
    const label=Array.from(card.querySelectorAll('[aria-label]'),el=>el.getAttribute('aria-label')).join(' ');
    const rating=get('.MW4etd')||label.match(/([0-5](?:[.,]\d+)?)\s*(?:out of 5 )?stars?/i)?.[1]||raw.match(/(?:^|\n)([0-5](?:[.,]\d+)?)\s*\(/)?.[1]||'';
    const reviews=get('.UY7F9')||label.match(/([\d,]+)\s+reviews?\b/i)?.[1]||raw.match(/\([\d,]+\)/)?.[0]||(/No reviews/i.test(raw)?'No reviews':'');
    const lines=raw.split('\n').map(v=>v.trim()).filter(Boolean);
    const details=[...card.querySelectorAll('.W4Efsd')].filter(e=>!e.querySelector('.W4Efsd,.MW4etd')).map(e=>e.innerText.trim());
    const line=[...details,...lines].find(v=>v&&v!==name.trim()&&!/^(?:Open\b|Closed\b|Closes\b|Opens\b|Temporarily|Permanently|No reviews|Website|Directions|Delivery|Dine.in|Takeaway|₦|\$|\d|["“])/i.test(v)&&!v.includes('\n')&&(v.includes('·')||details.includes(v)))||'';
    const parts=line.split('·').map(s=>s.trim()).filter(v=>v&&!/^[\uE000-\uF8FF\s]+$/.test(v));
    const phone=get('.UsdlK')||raw.match(/(?:\+234|0)[789][01](?:[ -]?\d){8}\b/)?.[0]||'';
    let site=Array.from(card.querySelectorAll('a[href]')).find(el=>/website/i.test((el.getAttribute('aria-label')||'')+el.innerText))?.href||'';
    if(site.startsWith('https://www.google.com/url?'))site=new URL(site).searchParams.get('q')||site;
    rows.push({name,category:parts[0]||'',rating,reviews,address:parts.slice(1).join(' · '),phone,site,url:a.href,raw,time:new Date().toISOString()});
  }
  let box=feed;
  for(let el=feed;el&&el!==document.body;el=el.parentElement){
    if(el.scrollHeight>el.clientHeight+4&&/auto|scroll|overlay/.test(getComputedStyle(el).overflowY)){box=el;break}
  }
  box.scrollBy({top:Math.max(300,box.clientHeight*.9),behavior:'instant'});
  return {rows,pos:box.scrollTop,end:/reached the end of the list/i.test(feed.innerText)};
}
