const $=s=>document.querySelector(s);
const extension=!!globalThis.chrome?.scripting;
let data={rows:[],title:'Data preview',target:20,sample:false},cleanView=true,run=0;
const tidy=v=>String(v??'').replace(/[\u200b\uE000-\uF8FF]/g,'').replace(/\s+/g,' ').trim();
function cleanRows(rows){
  const seen=new Set(),result=[];
  for(const row of rows){
    const r=Object.fromEntries(Object.entries(row).map(([k,v])=>[k,tidy(v)]));
    const key=r.url.match(/!1s([^!?#]+)/)?.[1]||r.url.split('?')[0]||[r.name,r.address].join('|').toLowerCase();
    if(!r.name||seen.has(key))continue;
    seen.add(key);
    const rating=r.rating.replace(',','.');
    r.rating=/^\d(\.\d+)?$/.test(rating)&&+rating>=1&&+rating<=5?+rating:null;
    const n=r.reviews.replace(/[()\s]/g,'');
    r.reviews=/^No reviews$/i.test(r.reviews)?0:/^(\d+|\d{1,3}(,\d{3})+)$/.test(n)?Number(n.replaceAll(',','')):null;
    r.category=r.category.toLowerCase()||'unknown';
    r.phone=r.phone.replace(/[\s()-]/g,'');
    result.push(r);
  }
  return result;
}
const fields={name:'Place',category:'Category',rating:'Rating',reviews:'Reviews',address:'Address',phone:'Phone',site:'Website',url:'Maps link',time:'Captured UTC',raw:'Card text'};
function stats(){
  const clean=cleanRows(data.rows),rated=clean.filter(r=>r.rating!==null);
  const mean=rated.length?Number((rated.reduce((a,r)=>a+r.rating,0)/rated.length).toFixed(2)):null;
  const rows=cleanView?clean:data.rows,keys=Object.keys(fields).filter(k=>!cleanView||k!=='raw');
  return {clean,mean,missing:clean.length-rated.length,rows,keys};
}
function draw(){
  const {clean,mean,missing,rows,keys}=stats();
  $('#source').textContent=data.title;
  $('#total').textContent=data.rows.length;$('#kept').textContent=clean.length;$('#avg').textContent=mean??'—';$('#missing').textContent=missing;
  $('progress').max=data.target;$('progress').value=data.rows.length;
  $('#raw').setAttribute('aria-pressed',!cleanView);$('#clean').setAttribute('aria-pressed',cleanView);
  $('#save').disabled=!rows.length;$('#save').textContent='Download '+(cleanView?'cleaned':'raw')+' .xlsx ↓';
  $('#note').textContent=cleanView?'Duplicate listings removed. Categories use lowercase. Ratings and review counts are numeric. Missing values stay blank, with unknown categories labelled.':'Original extracted fields with the visible card text. Repeated reads of the same link are skipped.';
  $('#empty').hidden=!!rows.length;
  for(const [tag,items] of [['thead',[keys.map(k=>fields[k])]],['tbody',rows.map(r=>keys.map(k=>r[k]))]]){
    const block=$(tag);block.replaceChildren();
    for(const item of items){
      const tr=block.insertRow();
      for(const v of item){const c=document.createElement(tag==='thead'?'th':'td');c.textContent=v==null||v===''?'—':v;tr.append(c)}
    }
  }
}
function download(){
  const {mean,missing,rows,keys,clean}=stats(),mode=cleanView?'Cleaned':'Raw';
  const summary=[['MapLab • '+mode,'Value'],['Source',data.sample?'FICTIONAL classroom sample':'Google Maps search cards'],['Search / dataset',data.title],['Requested rows',data.target],['Raw records',data.rows.length],['Clean records',clean.length],['Removed',data.rows.length-clean.length],['Missing ratings (clean)',missing],['Mean rating (clean)',mean],['Method','One vote per rated listing. Missing ratings excluded. Ranked sample only.']];
  const groups=[...new Set(clean.map(r=>r.category))].sort().map(cat=>{
    const group=clean.filter(r=>r.category===cat),rated=group.filter(r=>r.rating!==null);
    return [cat,group.length,rated.length,rated.length?Number((rated.reduce((a,r)=>a+r.rating,0)/rated.length).toFixed(2)):null];
  });
  const sheets=[[(data.sample?'Sample ':'')+mode,[keys.map(k=>fields[k]),...rows.map(r=>keys.map(k=>r[k]))],[33,24,14,15,40,21,38,48,29,65].slice(0,keys.length)],['Summary',summary,[32,68]],['Categories (clean)',[['Category','Listings','Rated','Mean rating'],...groups],[35,16,15,19]]];
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([xlsx({sheets})],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  a.download='MapLab-'+(data.sample?'FICTIONAL-':'')+mode+'-'+rows.length+'.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function statusText(s){$('#status').textContent=s}
function persist(){draw();if(extension)chrome.storage.local.set({last:data}).catch(()=>statusText('Session storage full. Download your data now.'))}
function busy(on){
  for(const id of ['query','limit','demo','clear'])$('#'+id).disabled=on;
  $('#start').hidden=on;$('#stop').hidden=!on;
}
$('#raw').onclick=()=>{cleanView=false;draw()};
$('#clean').onclick=()=>{cleanView=true;draw()};
$('#save').onclick=download;
$('#clear').onclick=()=>{data={rows:[],title:'Data preview',target:20,sample:false};persist();statusText('Cleared.')};
$('#demo').onclick=()=>{
  const rows=[
    ['  Lime   Table ','Restaurant','4.5','(1,240)','12 Palm Lane'],
    ['Kora Cup','Cafe','4.2','(93)','8 River Road'],
    ['Mango Pot','RESTAURANT','4.0','(360)','5 Hill Street'],
    ['Kora Cup','Cafe','4.2','(93)','8 River Road'],
    ['Cocoa Corner','Cafe','','No reviews','4 North Way'],
    ['Saffron Bowl','Restaurant','4.7','(215)','6 South Close'],
    ['Fern Coffee','CAFE','4.1','(72)','3 West Lane'],
    ['Sun Oven','Bakery','4.3','(120)','2 Garden Road']
  ].map(([name,category,rating,reviews,address])=>({name,category,rating,reviews,address,phone:'',site:'',url:'',time:'',raw:[name,rating+reviews,category+' · '+address].join('\n')}));
  data={rows,title:'Fictional sample • Food businesses',sample:true,target:8};cleanView=false;persist();statusText('Sample only • Switch to Cleaned to see one duplicate removed and numeric review counts.');
};
$('#stop').onclick=()=>{run++;busy(false);statusText('Stopped. '+data.rows.length+' records available.')};
$('form').onsubmit=async e=>{
  e.preventDefault();
  if(!extension)return statusText('Install the extension in Chrome for live collection. Sample mode works offline.');
  const q=tidy($('#query').value),target=Number($('#limit').value);
  if(!q)return statusText('Enter a place type and location.');
  const token=++run;
  busy(true);statusText('Opening Google Maps. Keep both tabs open.');cleanView=false;
  data={title:q,rows:[],target,sample:false};persist();
  try{
    const tab=await chrome.tabs.create({url:'https://www.google.com/maps/search/'+encodeURIComponent(q)+'/?hl=en',active:true});
    const seen=new Set();
    let idle=0,last=-1;
    for(let pass=0;pass<250&&token===run;pass++){
      await new Promise(resolve=>setTimeout(resolve,1250));
      if(token!==run)return;
      let result;
      try{[{result}]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:scanMaps})}
      catch(err){if(/No tab|closed/i.test(err.message))throw Error('Maps tab closed.');}
      if(token!==run)return;
      if(!result){
        if(++idle>=20)throw Error('No results list detected. Check Maps for a consent screen or try a broader search.');
        statusText('Waiting for the results list. Check the Maps tab.');continue;
      }
      const prev=data.rows.length;
      for(const r of result.rows){
        if(seen.has(r.url))continue;
        seen.add(r.url);data.rows.push(r);
        if(data.rows.length>=target)break;
      }
      if(prev!==data.rows.length)persist();
      idle=prev===data.rows.length&&last===result.pos?idle+1:0;last=result.pos;
      statusText('Collected '+data.rows.length+' of '+target+' • Scrolling the Maps results…');
      if(data.rows.length>=target||idle>=10||(result.end&&idle>=2))break;
    }
    if(token!==run)return;
    statusText(data.rows.length===target?'Target reached. Choose Raw or Cleaned and download.':'Found '+data.rows.length+' of '+target+'. No more cards loaded. Try a broader search or export the available rows.');
  }catch(err){if(token===run)statusText(err.message+' '+data.rows.length+' records available.')}
  finally{if(token===run)busy(false)}
};
draw();
if(extension)chrome.storage.local.get('last').then(({last})=>{
  if(last&&!run&&!data.rows.length){data=last;draw();if(last.rows.length)statusText('Restored the last dataset. A new search replaces it.')}
});
else statusText('Offline preview • Load sample data to begin. Live searches require the Chrome extension.');
