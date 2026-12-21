'use strict';
// Pflanzenspezifische Ansicht; Bilder und Tagebuch bleiben vorhandene Einträge.
const profileUI={tab:'overview',photoLimit:12,historyLimit:30,historyFilter:'',diaryDay:'',diaryOffset:-8,back:'plants'};
const profileTabs=[['overview','Übersicht','home'],['diary','Tagebuch','calendar'],['photos','Fotos','photo'],['history','Verlauf','note'],['details','Daten','plant']];
function profilePlant(){return data.plants.find(p=>p.id===profileId);}
function profileEntries(p){return data.entries.filter(e=>e.plant===p.id).sort((a,b)=>gallerySort(b,a));}
function profilePhotos(p){return profileEntries(p).filter(e=>e.photo||e.photoPath);}
function profileCover(p){const photos=profilePhotos(p);return photos.find(e=>e.id===p.coverPhotoId)||photos[0];}
function profileAge(p){const n=Math.round((Date.parse(today())-Date.parse(p.start))/86400000)+1;return Number.isFinite(n)&&n>=1?n:null;}
function profileDate(d){return d?de(d):'–';}
function profileLast(es,type){return es.find(e=>e.type===type&&e.date<=today());}
function profileOpen(id){const p=data.plants.find(x=>x.id===id);if(!p)return;Object.assign(profileUI,{tab:'overview',photoLimit:12,historyLimit:30,historyFilter:'',diaryDay:today(),diaryOffset:-8,back:page==='Home'&&tent&&!profileId?'tent':'plants'});profileId=id;tent=p.tent;selected=[id];page='Home';day=today();offset=-8;render();window.scrollTo(0,0);}
function profileTab(tab){if(!profileTabs.some(x=>x[0]===tab))return;if(profileUI.tab==='diary'){profileUI.diaryDay=day;profileUI.diaryOffset=offset;}profileUI.tab=tab;if(tab==='diary'){day=profileUI.diaryDay||today();offset=profileUI.diaryOffset;}else{day=today();offset=-8;}render();}
function profileHero(p){
 const cover=profileCover(p), age=profileAge(p);
 return `<div class="pp-hero ${cover?'has-cover':''}">${cover?galleryImage(cover,'pp-cover'):'<div class="pp-blank">'+glyph('plant')+'</div>'}
 <div class="pp-shade"></div><div class="pp-hero-top"><button data-act="pback" aria-label="Zurück">${glyph('left')}</button><button data-act="plant:${E(p.id)}" aria-label="Pflanze bearbeiten">${glyph('edit')}</button></div>
 <div class="pp-hero-bottom"><div><div class="pp-tent">${glyph('tent')} ${E(tentName(p.tent))}</div><h2>${E(p.name)}</h2><div class="pp-chips"><span>${E(phaseLabel(p))}</span>${age?'<span>Tag '+age+'</span>':''}${p.pot?'<span>'+E(p.pot)+'</span>':''}</div></div><button class="pp-cover-action" data-act="ptab:photos" aria-label="Titelbild ändern">${glyph('photo')}</button></div></div>
 <div class="pp-tabs" role="group" aria-label="Pflanzenprofil Bereiche">${profileTabs.map(([k,n,i])=>`<button data-act="ptab:${k}" aria-pressed="${profileUI.tab===k}" class="${profileUI.tab===k?'active':''}">${glyph(i)}<span>${n}</span></button>`).join('')}</div>`;
}
function profileOverview(p,es){
 const photos=profilePhotos(p), lastWater=profileLast(es,'Wasser'), lastNutrients=profileLast(es,'Nährstoffe'), phase=phaseStart(p);
 return `<div class="pp-summary"><div><small>Startdatum</small><b>${E(profileDate(p.start))}</b></div><div><small>Phase seit</small><b>${E(profileDate(phase))}</b></div><button data-act="ptab:photos"><small>Fotos</small><b>${photos.length} ${glyph('chevron')}</b></button></div>
 <div class="card pp-climate">${referenceCard(p,today())}</div>
 <section class="pp-section"><div class="row"><h3>Letzte Einträge</h3>${button('Verlauf','ptab:history','pp-textbutton')}</div><div class="pp-last"><div class="pp-last-water">${glyph('water')}<span><small>Wasser</small><b>${E(profileDate(lastWater?.date))}</b></span></div><div class="pp-last-nutrients">${glyph('nutrient')}<span><small>Nährstoffe</small><b>${E(profileDate(lastNutrients?.date))}</b></span></div></div></section>
 <section class="pp-section"><div class="row"><h3>Heute</h3>${button('Kalender öffnen','ptab:diary','pp-textbutton')}</div>${actions()}<section class="dailyentries">${es.filter(e=>e.date===today()).map(entry).join('')||'<small>Heute noch keine Einträge.</small>'}</section></section>
 ${photos.length?`<section class="pp-section"><div class="row"><h3>Neueste Fotos</h3>${button('Alle Fotos','ptab:photos','pp-textbutton')}</div><div class="pp-preview">${photos.slice(0,3).map(e=>`<button class="pp-preview-photo" data-act="pview:${E(e.id)}">${galleryImage(e)}<small>${E(de(e.date))}</small></button>`).join('')}</div></section>`:''}`;
}
function profilePhotosView(p){const photos=profilePhotos(p), chosen=profileCover(p);return `<div class="pp-section"><div class="row"><h3>${photos.length} ${photos.length===1?'Foto':'Fotos'}</h3>${button('+ Foto','log:Foto','primary pp-small')}</div><div class="pp-photo-actions">${button('Galerie & Vergleich','galleryprofile:'+p.id)}${p.coverPhotoId?button('Neuestes als Titelbild','pcover:auto'):''}</div>${photos.length?`<div class="pp-photo-grid">${photos.slice(0,profileUI.photoLimit).map(e=>`<article><button class="pp-preview-photo" data-act="pview:${E(e.id)}">${galleryImage(e)}<small>${E(de(e.date))}</small></button><button class="pp-cover-choice ${e.id===chosen?.id?'active':''}" data-act="pcover:${E(e.id)}" aria-pressed="${e.id===chosen?.id}">${e.id===chosen?.id?'✓ Titelbild':'Als Titelbild'}</button></article>`).join('')}</div>`:'<div class="card gallery-empty">'+glyph('photo')+'<h3>Noch keine Fotos</h3><p>Füge ein Foto hinzu. Es erscheint automatisch als Titelbild.</p></div>'}
 ${photos.length>profileUI.photoLimit?button('Weitere Fotos','pmore:photos','wide'):''}</div>`;}
function profileHistory(p,es){const options=[['','Alle Einträge'],...Array.from(new Set(es.map(e=>e.type))).sort().map(t=>[t,t])], visible=es.filter(e=>!profileUI.historyFilter||e.type===profileUI.historyFilter), groups=new Map();for(const e of visible.slice(0,profileUI.historyLimit)){const d=e.date||'';if(!groups.has(d))groups.set(d,[]);groups.get(d).push(e);}return `<section class="pp-section"><div class="row"><h3>Verlauf</h3><small>${visible.length} ${visible.length===1?'Eintrag':'Einträge'}</small></div><label>Eintragsart<select id="pp-history-filter">${options.map(([k,n])=>`<option value="${E(k)}" ${k===profileUI.historyFilter?'selected':''}>${E(n)}</option>`).join('')}</select></label>${Array.from(groups,([d,items])=>`<div class="pp-history-day"><h3>${E(profileDate(d))}</h3>${items.map(entry).join('')}</div>`).join('')||'<p class="muted">Keine Einträge vorhanden.</p>'}${visible.length>profileUI.historyLimit?button('Weitere Einträge','pmore:history','wide'):''}</section>`;}
function profileDetails(p){const rows=[['Name / Sorte',p.name],['Zelt',tentName(p.tent)],['Startdatum',profileDate(p.start)],['Substrat',p.medium],['Topfgröße',p.pot],['Phase',calPhaseName(calPhaseAt(p,today())?.phase)],['Beginn der Phase',profileDate(phaseStart(p))]];return `<div class="card pp-details"><div class="row"><h3>Stammdaten</h3>${iconbtn('edit','plant:'+p.id,'Stammdaten bearbeiten')}</div>${rows.map(([k,v])=>`<div><small>${E(k)}</small><b>${E(v||'–')}</b></div>`).join('')}</div>`;}
function profileRender(p){const es=profileEntries(p);let body='';switch(profileUI.tab){case 'diary':body=`<div class="pp-section">${calendar('<div class="card pp-climate">'+referenceCard(p,day)+'</div>')}</div>`;break;case 'photos':body=profilePhotosView(p);break;case 'history':body=profileHistory(p,es);break;case 'details':body=profileDetails(p);break;default:body=profileOverview(p,es);}return `<div class="pp">${profileHero(p)}${body}</div>`;}
function profileHydrate(){const root=main().querySelector('.pp');if(!root)return;const gen=galleryGeneration;for(const img of root.querySelectorAll('img[data-gphoto]'))galleryLoad(img,'grid',gen);}
async function profileAct(k,v){const p=profilePlant();if(!p)return;
 if(k==='ptab')profileTab(v);
 else if(k==='pback'){if(profileUI.back==='tent'){profileId='';selected=[];tent=p.tent;page='Home';render();}else await act('nav:Pflanzen');window.scrollTo(0,0);}
 else if(k==='pview'){const ids=profilePhotos(p).map(e=>e.id);if(ids.includes(v)){gallery.viewIds=ids;galleryView(v,false);}}
 else if(k==='pcover'){if(v==='auto'){delete p.coverPhotoId;changed();}else if(profilePhotos(p).some(e=>e.id===v)){p.coverPhotoId=v;changed();}}
 else if(k==='pmore'){if(v==='photos')profileUI.photoLimit+=12;else if(v==='history')profileUI.historyLimit+=30;render();}
}
document.addEventListener('change',ev=>{if(ev.target.id==='pp-history-filter'){profileUI.historyFilter=ev.target.value;profileUI.historyLimit=30;render();}});
