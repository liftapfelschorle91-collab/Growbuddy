'use strict';
// Calendar phase colors are display-only; phase dates come from user records.
const calPhaseStyles={
 'Keimung':{label:'Keimling',short:'Keim',color:'#e4c378'},
 'Wachstum':{label:'Vegi',short:'Vegi',color:'#81d390'},
 'Blüte':{label:'Blüte',short:'Blüte',color:'#d2a3f4'},
 'Ernte':{label:'Ernte',short:'Ernte',color:'#efad74'},
 'Trocknung':{label:'Trocknung',short:'Trock.',color:'#9dbce9'},
 'Abgeschlossen':{label:'Abgeschlossen',short:'Ende',color:'#a9b5b3'}
};
function calValidDate(d){return typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(Date.parse(d)).toISOString().slice(0,10)===d;}
function calDayDiff(a,b){return Math.round((Date.parse(a)-Date.parse(b))/86400000);}
function calShift(d,n){const dt=new Date(d+'T12:00:00');dt.setDate(dt.getDate()+n);return date(dt);}
function calPhaseRecords(p){return data.entries.map((e,i)=>({e,i})).filter(({e})=>e.plant===p.id&&e.type==='Phase'&&calPhaseStyles[e.note]&&calValidDate(e.date)).sort((a,b)=>a.e.date.localeCompare(b.e.date)||String(a.e.time||'').localeCompare(String(b.e.time||''))||b.i-a.i).map(x=>x.e);}
function calPhaseHistory(p){
 const es=calPhaseRecords(p);
 // Legacy single phase metadata supplies only a known starting point: earlier phases are never guessed.
 const start=p.phaseStart||p.start;
 if(!p.phaseTracked&&calPhaseStyles[p.phase]&&calValidDate(start)&&!es.some(e=>e.date===start)){
   es.push({plant:p.id,tent:p.tent,type:'Phase',date:start,time:'',note:p.phase,legacy:true});
   es.sort((a,b)=>a.date.localeCompare(b.date)||String(a.time||'').localeCompare(String(b.time||'')));
 }
 return es;
}
function calPhaseAt(p,when){if(!p||!calValidDate(when))return null;const item=calPhaseHistory(p).filter(e=>e.date<=when).at(-1);return item?{phase:item.note,start:item.date,days:calDayDiff(when,item.date)+1,event:item}:null;}
function calPhaseName(s){return calPhaseStyles[s]?.label||'Nicht dokumentiert';}
function calPhaseDayLabel(p,when=today()){const x=calPhaseAt(p,when);if(!x)return 'Keine Phase dokumentiert';return x.phase==='Abgeschlossen'?'Abgeschlossen':(x.phase==='Blüte'?'Blütetag':x.phase==='Wachstum'?'Vegi · Tag':x.phase==='Keimung'?'Keimling · Tag':x.phase+' · Tag')+' '+x.days;}
function calPhaseEntry(p,phase,when,time=new Date().toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'})){return {id:id(),plant:p.id,tent:p.tent,date:when,time,type:'Phase',note:phase};}
function calEnsurePhaseHistory(p){
 if(p.phaseTracked)return;
 const baseline=calPhaseHistory(p).find(e=>e.legacy);
 if(baseline)data.entries.push(calPhaseEntry(p,baseline.note,baseline.date,'00:00'));
 p.phaseTracked=true;
}
function calRefreshCurrentPhase(p){const x=calPhaseAt(p,today());p.phase=x?.phase||'';p.phaseStart=x?.start||'';}
function calValidatePhase(p,phase,when){
 if(!calPhaseStyles[phase]||!calValidDate(when))throw Error('Bitte gültige Phase und Datum angeben.');
 if(when>today())throw Error('Ein Phasenwechsel kann nicht in der Zukunft liegen.');
 if(calValidDate(p.start)&&when<p.start)throw Error('Der Phasenwechsel liegt vor dem Startdatum von '+p.name+'.');
}
function calRecordPhase(ids,phase,when){
 const targets=data.plants.filter(p=>ids.includes(p.id));if(!targets.length)throw Error('Bitte eine Pflanze auswählen.');
 for(const p of targets)calValidatePhase(p,phase,when);
 for(const p of targets){calEnsurePhaseHistory(p);const current=calPhaseAt(p,when);if(current?.phase===phase)continue;data.entries.unshift(calPhaseEntry(p,phase,when));calRefreshCurrentPhase(p);}
 changed();
}
function calSavePlant(p,n,existing){
 const when=n.phaseStart||n.start, phase=n.phase;
 if(!calValidDate(n.start))throw Error('Bitte gültiges Startdatum eingeben.');
 calValidatePhase(n,phase,when);
 if(existing){
   const old=calPhaseAt(p,today());calEnsurePhaseHistory(p);
   n.phaseTracked=true;
   if(old?.phase!==phase||old?.start!==when){
     // Editing the date of the currently recorded phase corrects that entry; a new phase becomes a new record.
     if(old?.phase===phase&&old.event&&!old.event.legacy){const row=data.entries.find(e=>e.id===old.event.id);if(row)row.date=when;else data.entries.unshift(calPhaseEntry(n,phase,when));}
     else if(old?.phase===phase){const row=calPhaseRecords(p).filter(e=>e.date===old.start&&e.note===phase).at(-1);if(row)row.date=when;else data.entries.unshift(calPhaseEntry(n,phase,when));}
     else data.entries.unshift(calPhaseEntry(n,phase,when));
   }
   data.plants=data.plants.map(x=>x.id===p.id?n:x);
 }else{n.phaseTracked=true;data.plants.push(n);data.entries.unshift(calPhaseEntry(n,phase,when));}
 calRefreshCurrentPhase(n);
 changed();
}
function calEditEntry(e,form){
 const attrs=Object.fromEntries(form),p=e.type==='Phase'?data.plants.find(x=>x.id===e.plant):null;
 if(p){calValidatePhase(p,attrs.note,attrs.date);calEnsurePhaseHistory(p);}
 Object.assign(e,attrs);if(p)calRefreshCurrentPhase(p);changed();
}
function calDeleteEntry(e){const p=e?.type==='Phase'?data.plants.find(x=>x.id===e.plant):null;if(p)calEnsurePhaseHistory(p);data.entries=data.entries.filter(x=>x.id!==e?.id);for(const q of data.plants)if(q.coverPhotoId===e?.id)delete q.coverPhotoId;if(p)calRefreshCurrentPhase(p);changed();}
const calUI={tracksExpanded:false};
function calPlants(){return profileId?data.plants.filter(p=>p.id===profileId):plants().filter(p=>!selected.length||selected.includes(p.id));}
function calStart(){let start=calShift(today(),Number.isFinite(offset)?offset:-8);if(day<start||day>calShift(start,9)){start=calShift(day,-4);offset=calDayDiff(start,today());}return start;}
function calRange(){const start=calStart();return Array.from({length:10},(_,i)=>calShift(start,i));}
function calJump(d,center=true){if(!calValidDate(d))return;day=d;if(center)offset=calDayDiff(calShift(d,-4),today());render();}
function calNavigate(n){const range=calRange();offset=calDayDiff(calShift(range[0],n),today());day=calShift(day,n);render();}
function calLegend(){return '<div class="cal-legend">'+[['Wasser','water'],['Nährstoffe','nutrient'],['Foto','photo'],['Notiz','note'],['Phase','phase'],...(data.expert?[['Messung','measure']]:[])].map(([t,k])=>`<span><i style="--dot:${colors[t]}"></i>${E(t)}</span>`).join('')+'</div>';}
function calTrack(p,days,showName){
 const states=days.map(d=>calPhaseAt(p,d)),groups=[];
 for(let i=0;i<states.length;i++){const state=states[i],key=state?state.phase+'|'+state.start:'unknown',last=groups.at(-1);if(last?.key===key)last.end=i;else groups.push({key,state,start:i,end:i});}
 const onDay=calPhaseAt(p,day);
 return `<div class="cal-track">${showName?`<div class="cal-track-name"><b>${E(p.name)}</b><small>${E(calPhaseDayLabel(p,day))}</small></div>`:''}<div class="cal-lane" aria-label="${E(p.name)} Phasenverlauf">${groups.map(g=>{const style=calPhaseStyles[g.state?.phase],n=g.end-g.start+1;return `<span class="cal-segment ${g.state?.start===days[g.start]?'cal-segment-start':''}" style="grid-column:${g.start+1}/span ${n};--phase:${style?.color||'#7c9385'}" title="${E((style?.label||'Nicht dokumentiert')+' · '+de(days[g.start])+'–'+de(days[g.end]))}">${n>1?E(style?.short||'–'):''}</span>`;}).join('')}</div></div>`;
}
function calTargetsLabel(ps){const ts=targets();if(ts.length===1)return nameOf(ts[0]);if(ts.length>1)return ts.length+' Pflanzen';return ps.length>1?'Pflanze(n) auswählen':'Keine Pflanze ausgewählt';}
function calendarRender(extra=''){
 const days=calRange(),es=filtered(),ps=calPlants(),multi=ps.length>1;
 const start=days[0],end=days.at(-1),monthName=d=>new Date(d+'T12:00:00').toLocaleDateString('de-DE',{month:'long',year:'numeric'});
 const grouped=new Map();for(const e of es){if(!grouped.has(e.date))grouped.set(e.date,[]);grouped.get(e.date).push(e);}
 const dayEntries=(grouped.get(day)||[]).slice().sort((a,b)=>String(b.time||'').localeCompare(String(a.time||'')));
 const month=monthName(start)===monthName(end)?monthName(start):monthName(start)+' / '+monthName(end);
 const phaseSummary=ps.map(p=>{const s=calPhaseAt(p,day);return `<div class="cal-phase-chip" style="--phase:${calPhaseStyles[s?.phase]?.color||'#9daea1'}">${multi?`<b>${E(p.name)}</b>`:''}<span>${E(calPhaseDayLabel(p,day))}</span></div>`;}).join('');
 return `<div class="cal-shell"><div class="cal-head"><div class="cal-month"><h3>${E(month)}</h3><small>${E(de(start))} – ${E(de(end))}</small></div><div class="cal-head-actions">${button('Heute','today','cal-today')}<label class="cal-date-jump" aria-label="Datum auswählen">${glyph('calendar')}<input type="date" id="cal-jump" value="${E(day)}" aria-label="Datum auswählen"></label></div></div>
 <div class="cal-strip-row"><button data-act="prev" class="cal-arrow" aria-label="10 Tage zurück">${glyph('left')}</button><div class="cal-strip" id="cal-strip">${days.map(d=>{const dateObj=new Date(d+'T12:00:00'),rows=grouped.get(d)||[],types=Object.keys(colors).filter(t=>rows.some(e=>e.type===t)),switches=ps.filter(p=>calPhaseAt(p,d)?.start===d);return `<button data-act="day:${d}" class="cal-day ${d===day?'active':''} ${d===today()?'is-today':''}" aria-label="${E(de(d)+(types.length?', '+types.join(', '):'')+(switches.length?', Phasenbeginn':''))}" aria-pressed="${d===day}"><span>${E(dateObj.toLocaleDateString('de-DE',{weekday:'short'}).slice(0,2))}</span><b>${dateObj.getDate()}</b><div class="cal-dots">${types.map(t=>`<i style="--dot:${colors[t]}"></i>`).join('')}</div>${switches.length?'<i class="cal-switch"></i>':''}</button>`;}).join('')}</div><button data-act="next" class="cal-arrow" aria-label="10 Tage vor">${glyph('chevron')}</button></div>
 ${ps.length?`<div class="cal-tracks">${multi?`<button class="cal-tracks-toggle" data-act="caltracks" aria-expanded="${calUI.tracksExpanded}"><span>Phasenverlauf · ${ps.length} Pflanzen</span>${glyph(calUI.tracksExpanded?'left':'chevron')}</button>`:''}${!multi||calUI.tracksExpanded?ps.map(p=>calTrack(p,days,multi)).join(''):''}</div>`:''}
 ${calLegend()}</div>
 <section class="cal-selected"><div class="cal-selected-title"><div><h3>${E(new Date(day+'T12:00:00').toLocaleDateString('de-DE',{weekday:'long'}))}, ${E(de(day))}</h3><small>${dayEntries.length} ${dayEntries.length===1?'Eintrag':'Einträge'} · ${E(calTargetsLabel(ps))}</small></div>${day===today()?'<span class="cal-today-chip">Heute</span>':''}</div><div class="cal-phase-summary">${phaseSummary}</div></section>
 ${extra}${actions()}<section class="dailyentries cal-entries"><h3>Einträge am ${E(de(day))}</h3>${dayEntries.map(entry).join('')||'<div class="cal-empty">Für diesen Tag sind keine Einträge vorhanden.</div>'}</section>`;
}
function calendarFilters(){const ps=plants();return `<div class="cal-filters"><div class="row"><label>Zelt<select name="filter">${[['','Alle Zelte'],...tentOptions()].map(([k,n])=>`<option value="${E(k)}" ${k===tent?'selected':''}>${E(n)}</option>`).join('')}</select></label><div class="cal-filter-count"><b>${ps.length}</b><small>Pflanzen</small></div></div>${ps.length?`<div class="cal-plant-chips"><button data-act="calall" class="${!selected.length?'active':''}" aria-pressed="${!selected.length}">Alle anzeigen</button>${ps.map(p=>`<button data-act="calplant:${E(p.id)}" class="${selected.includes(p.id)?'active':''}" aria-pressed="${selected.includes(p.id)}">${glyph('plant')}${E(p.name)}</button>`).join('')}</div>`:''}</div>`;}
function calendarHydrate(){const strip=document.querySelector('#cal-strip');if(!strip)return;let start=null;strip.addEventListener('touchstart',ev=>{start=[ev.changedTouches[0].clientX,ev.changedTouches[0].clientY];},{passive:true});strip.addEventListener('touchend',ev=>{if(!start)return;const x=ev.changedTouches[0].clientX-start[0],y=ev.changedTouches[0].clientY-start[1];if(Math.abs(x)>45&&Math.abs(x)>Math.abs(y)*1.5){ev.preventDefault();calNavigate(x<0?10:-10);}start=null;},{passive:false});}
document.addEventListener('change',ev=>{if(ev.target.id==='cal-jump')calJump(ev.target.value);});
