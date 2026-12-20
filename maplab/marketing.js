const $=s=>document.querySelector(s);
const goals = {
  all: ['Market overview', () => true, 'Compare the leading categories before selecting a campaign.'],
  web: ['Website research', r => !r.site, 'Check each business profile for a website before pitching web services.'],
  reputation: ['Reputation support', r => r.rating !== null && r.rating < 4 && r.reviews >= 10, 'Read recent reviews for recurring complaints before proposing support.'],
  visibility: ['Local visibility', r => r.reviews !== null && r.reviews < 20, 'Check listing completeness and recent activity. Few reviews alone do not imply low sales.'],
  partner: ['Partnerships', r => r.rating >= 4.5 && r.reviews >= 50, 'Review audience fit and recent activity before suggesting a partnership.']
};

function segment(rows, goal, category, contact) {
  return rows.filter(r => (!category || r.category === category) &&
    (!contact || r.phone || r.site) && goals[goal][1](r))
    .sort((a,b) => (b.reviews ?? -1) - (a.reviews ?? -1));
}

const rules = {
  all:'All cleaned listings', web:'No website link captured',
  reputation:'Below 4 stars with at least 10 reviews',
  visibility:'Fewer than 20 reviews', partner:'At least 4.5 stars and 50 reviews'
};
for(const [key,[label]] of Object.entries(goals)) $('#goal').add(new Option(label,key));
for(const id of ['goal','type','contact']) $('#'+id).onchange=()=>renderCampaign(stats().clean);

function renderCampaign(rows) {
  const goal=$('#goal').value, menu=$('#type'), previous=menu.value;
  const categories=[...new Set(rows.map(r=>r.category))].sort();
  menu.replaceChildren(new Option('All categories',''),...categories.map(c=>new Option(c,c)));
  if(categories.includes(previous)) menu.value=previous;
  const matches=segment(rows,goal,menu.value,$('#contact').checked);
  const linked=matches.filter(r=>r.site||r.phone).length;
  $('#rule').textContent=(data.sample?'Fictional sample · ':'')+rules[goal];
  $('#count').textContent=matches.length+' of '+rows.length+' listings match';
  $('#advice').textContent=!rows.length?'Run a search or load the sample to begin.':
    !matches.length?'No matches. Try another category or broaden your search.':
    linked+' have a visible contact route. '+goals[goal][2];
  $('#bars').replaceChildren();
  const counts=categories.map(c=>[c,matches.filter(r=>r.category===c).length])
    .filter(pair=>pair[1]).sort((a,b)=>b[1]-a[1]);
  for(const [category,n] of counts.slice(0,5)){
    const line=document.createElement('div'),bar=document.createElement('meter');
    bar.max=matches.length; bar.value=n;
    line.append(category+' · '+n,bar); $('#bars').append(line);
  }
  const body=$('#matches');
  body.replaceChildren();
  for(const r of matches){
    const tr=body.insertRow();
    for(const key of ['name','category','rating','reviews','phone','site'])
      tr.insertCell().textContent=r[key]===0?'0':r[key]||'—';
  }
  $('#exportList').disabled=!matches.length;
  $('#exportList').onclick=()=>{
    const keys=Object.keys(fields).filter(k=>k!=='raw');
    const sheets=[['Shortlist',[keys.map(k=>fields[k]),...matches.map(r=>keys.map(k=>r[k]))],[32,22,12,12,42,20,40,48,24]],
      ['Campaign',[['Source',data.title],['Goal',goals[goal][0]],['Criteria',rules[goal]],['Category',menu.value||'All'],['Contact required',$('#contact').checked?'Yes':'No'],['Next step',$('#advice').textContent]],[24,80]]];
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([xlsx({sheets})]));
    a.download='MapLab-'+(data.sample?'SAMPLE-':'')+goal+'.xlsx';
    a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
}
