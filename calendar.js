'use strict';
// Calendar phase colors are display-only; phase dates come from user records.
const calPhaseStyles={
 'Keimung':{label:'Keimling',short:'Keim',color:'#e4c378'},
 'Wachstum':{label:'Veggie',short:'Veggie',color:'#81d390'},
 'Blüte':{label:'Blüte',short:'Blüte',color:'#d2a3f4'},
 'Ernte':{label:'Ernte',short:'Ernte',color:'#efad74'},
 'Trocknung':{label:'Trocknen',short:'Trock.',color:'#9dbce9'},
 'Abgeschlossen':{label:'Abgeschlossen',short:'Ende',color:'#a9b5b3'}
};
function calValidDate(d){return typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(Date.parse(d)).toISOString().slice(0,10)===d;}
function calDayDiff(a,b){return Math.round((Date.parse(a)-Date.parse(b))/86400000);}
function calShift(d,n){const dt=new Date(d+'T12:00:00');dt.setDate(dt.getDate()+n);return date(dt);}
// Four phase starts. Old corrected entries remain in the data as superseded records.
const calMainPhases=['Keimung','Wachstum','Blüte','Trocknung'];
const calPhaseFieldNames=['keimling','veggie','bluete','trocknen'];
function calPhaseRecords(p){return data.entries.map((e,i)=>({e,i})).filter(({e})=>e.plant===p.id&&e.type==='Phase'&&!e.phaseSuperseded&&calMainPhases.includes(e.note)&&calValidDate(e.date)).sort((a,b)=>a.e.date.localeCompare(b.e.date)||String(a.e.time||'').localeCompare(String(b.e.time||''))||b.i-a.i).map(x=>x.e);}
function calPhaseHistory(p){
 const es=calPhaseRecords(p),start=p.phaseStart||p.start;
 if(!p.phaseTracked&&calMainPhases.includes(p.phase)&&calValidDate(start)&&!es.some(e=>e.note===p.phase))es.push({plant:p.id,tent:p.tent,type:'Phase',date:start,time:'',note:p.phase,legacy:true});
 const unique=calMainPhases.map(phase=>es.filter(e=>e.note===phase).sort((a,b)=>a.date.localeCompare(b.date)||String(a.time||'').localeCompare(String(b.time||''))).at(-1)).filter(Boolean);
 return unique.sort((a,b)=>a.date.localeCompare(b.date)||calMainPhases.indexOf(a.note)-calMainPhases.indexOf(b.note));
}
function calVisibleEntry(e){if(e.type!=='Phase')return true;if(e.phaseSuperseded||!calMainPhases.includes(e.note))return false;const p=data.plants.find(x=>x.id===e.plant);return p?calPhaseHistory(p).some(x=>x.id===e.id):true;}
function calPhaseDates(p){const es=calPhaseHistory(p);return Object.fromEntries(calMainPhases.map(phase=>[phase,es.find(e=>e.note===phase)?.date||'']));}
function calPhaseAt(p,when){if(!p||!calValidDate(when))return null;const item=calPhaseHistory(p).filter(e=>e.date<=when).at(-1);return item?{phase:item.note,start:item.date,days:calDayDiff(when,item.date)+1,event:item}:null;}
function calPhaseName(s){return calPhaseStyles[s]?.label||'Nicht dokumentiert';}
function calPhaseDayLabel(p,when=today()){const x=calPhaseAt(p,when);return x?'Tag '+x.days+' '+calPhaseName(x.phase):'Keine Phase dokumentiert';}
function calPhaseEntry(p,phase,when,time=new Date().toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'})){return {id:id(),plant:p.id,tent:p.tent,date:when,time,type:'Phase',note:phase};}
function calRefreshCurrentPhase(p){const x=calPhaseAt(p,today());p.phase=x?.phase||'';p.phaseStart=x?.start||'';}
function calValidatePhase(p,phase,when){
 if(!calMainPhases.includes(phase)||!calValidDate(when))throw Error('Bitte gültige Phase und Datum angeben.');
 if(when>today())throw Error('Ein tatsächlicher Phasenbeginn darf nicht in der Zukunft liegen.');
}
function calValidateDates(p,dates){for(const phase of calMainPhases){if(dates[phase])calValidatePhase(p,phase,dates[phase]);}}
function calNormalizeBloomDays(value){
 const v=String(value??'').trim();if(!v)return null;
 if(!/^\d+$/.test(v)||Number(v)<1||Number(v)>999)throw Error('Bitte die Hersteller-Blütedauer in ganzen Tagen (1–999) eingeben.');
 return Number(v);
}
function calBloomDays(p){const n=Number(p.bloomDays);return Number.isInteger(n)&&n>=1&&n<=999?n:null;}
function calBloomPlan(p){const count=calBloomDays(p),start=calPhaseDates(p)['Blüte'];return count&&calValidDate(start)?{start,count,end:calShift(start,count-1)}:null;}
function calApplyDates(p,dates){
 // Update only phase records for this plant. Keep all superseded records (and all
 // unrelated entries/photos) in the stored dataset, but never let them override edits.
 const old=calPhaseHistory(p),rows=data.entries.filter(e=>e.plant===p.id&&e.type==='Phase'&&!e.phaseSuperseded);
 for(const phase of calMainPhases){
   const when=dates[phase];if(!when)continue;
   const candidate=old.find(e=>e.note===phase&&!e.legacy);
   const keep=candidate?rows.find(e=>e.id===candidate.id&&e.date===when):null;
   if(keep){keep.tent=p.tent;rows.splice(rows.indexOf(keep),1);}
   else data.entries.unshift(calPhaseEntry(p,phase,when));
 }
 for(const e of rows)e.phaseSuperseded=true;
 p.phaseTracked=true;
 const earliest=Object.values(dates).filter(Boolean).sort()[0];
 if(earliest&&(!calValidDate(p.start)||earliest<p.start))p.start=earliest;
 calRefreshCurrentPhase(p);
}
function calRecordPhase(ids,phase,when){
 const targets=data.plants.filter(p=>ids.includes(p.id));if(!targets.length)throw Error('Bitte eine Pflanze auswählen.');
 for(const p of targets)calValidatePhase(p,phase,when);
 safeCheckpoint('Vor Phasenkorrektur',data);
 for(const p of targets){const dates=calPhaseDates(p);for(const x of calMainPhases)if(x!==phase&&dates[x]===when)dates[x]='';dates[phase]=when;calApplyDates(p,dates);}
 changed();
}
function calSavePlant(p,n,existing){
 if(!calValidDate(n.start)||n.start>today())throw Error('Bitte gültiges Startdatum eingeben.');
 n.bloomDays=calNormalizeBloomDays(n.bloomDays);
 const dates=existing?calPhaseDates(p):Object.fromEntries(calMainPhases.map(x=>[x,'']));
 if(!existing||n.phase!==p.phase||n.phaseStart!==p.phaseStart){
   const phase=n.phase,when=n.phaseStart||n.start;calValidatePhase(n,phase,when);
   const old=existing?calPhaseAt(p,today()):null;if(old&&old.phase!==phase)dates[old.phase]='';
   for(const x of calMainPhases)if(x!==phase&&dates[x]===when)dates[x]='';dates[phase]=when;
 }
 calValidateDates(n,dates);safeCheckpoint('Vor Pflanzenänderung',data);
 if(existing)data.plants=data.plants.map(x=>x.id===p.id?n:x);else data.plants.push(n);
 calApplyDates(n,dates);changed();
}
function calEditEntry(e,form){
 if(!e)throw Error('Eintrag nicht gefunden.');const attrs=Object.fromEntries(form),from=data.plants.find(x=>x.id===e.plant),to=data.plants.find(x=>x.id===attrs.plant),moved=Boolean(to)&&attrs.plant!==e.plant;
 if(!to)delete attrs.plant;
 if(moved&&e.type==='Phase'){calMovePhase(e,from,to,attrs.note,attrs.date);return;}
 const p=e.type==='Phase'?from:null;
 if(p){calValidatePhase(p,attrs.note,attrs.date);const dates=calPhaseDates(p);if(e.note!==attrs.note)dates[e.note]='';for(const x of calMainPhases)if(x!==attrs.note&&dates[x]===attrs.date)dates[x]='';dates[attrs.note]=attrs.date;safeCheckpoint('Vor Phasenkorrektur',data);calApplyDates(p,dates);changed();return;}
 if(moved){attrs.tent=to.tent;if(from?.coverPhotoId===e.id)delete from.coverPhotoId;}
 Object.assign(e,attrs);changed();
}
// Move a phase start to another plant. Never replaces a phase already documented there.
function calMovePhase(e,from,to,phase,when){
 calValidatePhase(to,phase,when);const dates=calPhaseDates(to);
 const taken=dates[phase]?phase:calMainPhases.find(x=>dates[x]===when);
 if(taken)throw Error(to.name+' hat bereits „'+calPhaseName(taken)+'“ ab '+de(dates[taken])+'. Bitte dort über „Phasen bearbeiten“ ändern.');
 safeCheckpoint('Vor Phasenkorrektur',data);
 if(from){const old=calPhaseDates(from);if(old[e.note]===e.date)old[e.note]='';calApplyDates(from,old);}
 e.phaseSuperseded=true;dates[phase]=when;calApplyDates(to,dates);changed();
}
function calTimelineSignature(p){return JSON.stringify([p.start,calPhaseDates(p),calBloomDays(p)]);}
function calSaveTimeline(p,form,signature){
 const live=data.plants.find(x=>x.id===p.id);if(!live||calTimelineSignature(live)!==signature)throw Error('Die Phasen wurden inzwischen geändert. Bitte öffne den Editor erneut.');
 const dates=Object.fromEntries(calMainPhases.map((phase,i)=>[phase,String(form.get(calPhaseFieldNames[i])||'')]));
 const duration=calNormalizeBloomDays(form.get('bloomDays'));
 calValidateDates(live,dates);safeCheckpoint('Vor Phasenkorrektur',data);
 live.bloomDays=duration;calApplyDates(live,dates);changed();
}
function calPhaseEditor(p){
 if(!p)throw Error('Pflanze nicht gefunden.');
 const dates=calPhaseDates(p),signature=calTimelineSignature(p);
 const content=calMainPhases.map((phase,i)=>field(calPhaseFieldNames[i],calPhaseName(phase)+' · Beginn',dates[phase],'date','max="'+today()+'"')).join('')
 +field('bloomDays','Hersteller · Blütedauer in Tagen',calBloomDays(p)||'','number','min="1" max="999" step="1" inputmode="numeric"')
 +'<p class="muted">Daten können geändert oder geleert werden. Der zuletzt begonnene Abschnitt zählt; bei gleichem Datum die spätere Phase. Liegt ein Datum vor dem Pflanzenstart, wird dieser mit korrigiert. Herstellerdauer ist eine Planung, kein tatsächlicher Phasenwechsel.</p>';
 dialog('Phasen bearbeiten · '+p.name,content,f=>calSaveTimeline(p,f,signature));
}
function calDeleteEntry(e){
 const p=e?.type==='Phase'?data.plants.find(x=>x.id===e.plant):null;
 if(p){const dates=calPhaseDates(p);if(dates[e.note]===e.date)dates[e.note]='';calApplyDates(p,dates);}
 else data.entries=data.entries.filter(x=>x.id!==e?.id);
 for(const q of data.plants)if(q.coverPhotoId===e?.id)delete q.coverPhotoId;changed();
}
const calUI={tracksExpanded:false};
function calPlants(){return profileId?data.plants.filter(p=>p.id===profileId):plants().filter(p=>!selected.length||selected.includes(p.id));}
function calStart(){let start=calShift(today(),Number.isFinite(offset)?offset:-8);if(day<start||day>calShift(start,9)){start=calShift(day,-4);offset=calDayDiff(start,today());}return start;}
function calRange(){const start=calStart();return Array.from({length:10},(_,i)=>calShift(start,i));}
function calJump(d,center=true){if(!calValidDate(d))return;day=d;if(center)offset=calDayDiff(calShift(d,-4),today());render();}
function calNavigate(n){const range=calRange();offset=calDayDiff(calShift(range[0],n),today());day=calShift(day,n);render();}
function calLegend(){return '<div class="cal-legend">'+[['Wasser','water'],['Nährstoffe','nutrient'],['Foto','photo'],['Notiz','note'],['Phase','phase'],...(data.expert?[['Messung','measure']]:[])].map(([t,k])=>`<span><i style="--dot:${colors[t]}"></i>${E(t)}</span>`).join('')+'<span><i class="cal-plan-legend"></i> Hersteller-Stichtag</span></div>';}
function calTrack(p,days,showName){
 const states=days.map(d=>calPhaseAt(p,d)),groups=[];
 for(let i=0;i<states.length;i++){const state=states[i],key=state?state.phase+'|'+state.start:'unknown',last=groups.at(-1);if(last?.key===key)last.end=i;else groups.push({key,state,start:i,end:i});}
 const onDay=calPhaseAt(p,day),plan=calBloomPlan(p);
 const planTrack=plan?`<button class="cal-plan-label" data-act="day:${plan.end}" aria-label="${E(p.name)}: zum Hersteller-Stichtag ${E(de(plan.end))} springen"><span>Hersteller: ${plan.count} Tage · bis ${E(de(plan.end))}</span>${glyph('chevron')}</button>`:'';

 return `<div class="cal-track">${showName?`<div class="cal-track-name"><b>${E(p.name)}</b><small>${E(calPhaseDayLabel(p,day))}</small></div>`:''}<div class="cal-lane" aria-label="${E(p.name)} Phasenverlauf">${groups.map(g=>{const style=calPhaseStyles[g.state?.phase],n=g.end-g.start+1;return `<span class="cal-segment ${g.state?.start===days[g.start]?'cal-segment-start':''}" style="grid-column:${g.start+1}/span ${n};--phase:${style?.color||'#7c9385'}" title="${E((style?.label||'Nicht dokumentiert')+' · '+de(days[g.start])+'–'+de(days[g.end]))}">${n>1?E(style?.short||'–'):''}</span>`;}).join('')}</div>${planTrack}</div>`;
}
function calTargetsLabel(ps){const ts=targets();if(ts.length===1)return nameOf(ts[0]);if(ts.length>1)return ts.length+' Pflanzen';return ps.length>1?ps.length+' Pflanzen':'Keine Pflanze';}
function calendarRender(extra=''){
 const days=calRange(),es=filtered(),ps=calPlants(),multi=ps.length>1;
 const start=days[0],end=days.at(-1),monthName=d=>new Date(d+'T12:00:00').toLocaleDateString('de-DE',{month:'long',year:'numeric'});
 const grouped=new Map();for(const e of es){if(!grouped.has(e.date))grouped.set(e.date,[]);grouped.get(e.date).push(e);}
 const dayEntries=(grouped.get(day)||[]).slice().sort((a,b)=>String(b.time||'').localeCompare(String(a.time||'')));
 const month=monthName(start)===monthName(end)?monthName(start):monthName(start)+' / '+monthName(end);
 const phaseSummary=ps.map(p=>{const s=calPhaseAt(p,day);return `<div class="cal-phase-chip" style="--phase:${calPhaseStyles[s?.phase]?.color||'#9daea1'}">${multi?`<b>${E(p.name)}</b>`:''}<span>${E(calPhaseDayLabel(p,day))}</span></div>`;}).join('');
 return `<div class="cal-shell"><div class="cal-head"><div class="cal-month"><h3>${E(month)}</h3><small>${E(de(start))} – ${E(de(end))}</small></div><div class="cal-head-actions">${button('Heute','today','cal-today')}<label class="cal-date-jump" aria-label="Datum auswählen">${glyph('calendar')}<input type="date" id="cal-jump" value="${E(day)}" aria-label="Datum auswählen"></label></div></div>
 <div class="cal-strip-row"><button data-act="prev" class="cal-arrow" aria-label="10 Tage zurück">${glyph('left')}</button><div class="cal-strip" id="cal-strip">${days.map(d=>{const dateObj=new Date(d+'T12:00:00'),rows=grouped.get(d)||[],types=Object.keys(colors).filter(t=>rows.some(e=>e.type===t)),switches=ps.filter(p=>calPhaseAt(p,d)?.start===d),finish=ps.some(p=>calBloomPlan(p)?.end===d);return `<button data-act="day:${d}" class="cal-day ${d===day?'active':''} ${d===today()?'is-today':''} ${finish?'cal-plan-end':''}" aria-label="${E(de(d)+(types.length?', '+types.join(', '):'')+(switches.length?', Phasenbeginn':'')+(finish?', Hersteller-Stichtag':''))}" aria-pressed="${d===day}"><span>${E(dateObj.toLocaleDateString('de-DE',{weekday:'short'}).slice(0,2))}</span><b>${dateObj.getDate()}</b><div class="cal-dots">${types.map(t=>`<i style="--dot:${colors[t]}"></i>`).join('')}</div>${switches.length?'<i class="cal-switch"></i>':''}</button>`;}).join('')}</div><button data-act="next" class="cal-arrow" aria-label="10 Tage vor">${glyph('chevron')}</button></div>
 ${ps.length?`<div class="cal-tracks">${multi?`<button class="cal-tracks-toggle" data-act="caltracks" aria-expanded="${calUI.tracksExpanded}"><span>Phasenverlauf · ${ps.length} Pflanzen</span>${glyph(calUI.tracksExpanded?'left':'chevron')}</button>`:''}${!multi||calUI.tracksExpanded?ps.map(p=>calTrack(p,days,multi)).join(''):''}</div>`:''}
 ${calLegend()}</div>
 <section class="cal-selected"><div class="cal-selected-title"><div><h3>${E(new Date(day+'T12:00:00').toLocaleDateString('de-DE',{weekday:'long'}))}, ${E(de(day))}</h3><small>${dayEntries.length} ${dayEntries.length===1?'Eintrag':'Einträge'} · ${E(calTargetsLabel(ps))}</small></div>${day===today()?'<span class="cal-today-chip">Heute</span>':''}</div><div class="cal-phase-summary">${phaseSummary}</div></section>
 ${extra}${actions()}<section class="dailyentries cal-entries"><h3>Einträge am ${E(de(day))}</h3>${dayEntries.map(entry).join('')||'<div class="cal-empty">Für diesen Tag sind keine Einträge vorhanden.</div>'}</section>`;
}
function calendarFilters(){const ps=plants();return `<div class="cal-filters"><div class="row"><label>Zelt<select name="filter">${[['','Alle Zelte'],...tentOptions()].map(([k,n])=>`<option value="${E(k)}" ${k===tent?'selected':''}>${E(n)}</option>`).join('')}</select></label><div class="cal-filter-count"><b>${ps.length}</b><small>Pflanzen</small></div></div>${ps.length?`<div class="cal-plant-chips"><button data-act="calall" class="${!selected.length?'active':''}" aria-pressed="${!selected.length}">Alle anzeigen</button>${ps.map(p=>`<button data-act="calplant:${E(p.id)}" class="${selected.includes(p.id)?'active':''}" aria-pressed="${selected.includes(p.id)}">${glyph('plant')}${E(p.name)}</button>`).join('')}</div>`:''}</div>`;}
function calendarHydrate(){const strip=document.querySelector('#cal-strip');if(!strip)return;let start=null;strip.addEventListener('touchstart',ev=>{start=[ev.changedTouches[0].clientX,ev.changedTouches[0].clientY];},{passive:true});strip.addEventListener('touchend',ev=>{if(!start)return;const x=ev.changedTouches[0].clientX-start[0],y=ev.changedTouches[0].clientY-start[1];if(Math.abs(x)>45&&Math.abs(x)>Math.abs(y)*1.5){ev.preventDefault();calNavigate(x<0?10:-10);}start=null;},{passive:false});}
document.addEventListener('change',ev=>{if(ev.target.id==='cal-jump')calJump(ev.target.value);});
