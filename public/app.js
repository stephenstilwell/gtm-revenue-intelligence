import {plot, spark} from './charts.js'
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const money=n=>n==null?'—':'$'+Math.round(n).toLocaleString('en-US')
const compact=n=>n>=1e6?'$'+(Math.round(n/10000)/100).toFixed(2)+'M':n>=10000?'$'+(n/1000).toFixed(1).replace(/\.0$/,'')+'K':money(n)
const pct=n=>n==null?'—':(100*n).toFixed(1)+'%'
const date=s=>s?new Date(s+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}):'—'
const sum=(a,k)=>a.reduce((s,d)=>s+d[k],0)
const paths={
Overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
Pipeline:'M3 4h18l-7 9v6l-4 2v-8z',
Forecast:'M3 17l6-6 4 4 8-10M14 5h7v7',
Marketing:'M3 9h5l12-5v16L8 15H3z M7 15l2 6h4l-2-5M8 9v6',
Product:'M12 2l9 5v10l-9 5-9-5V7z M3 7l9 5 9-5M12 12v10M8 5l9 5',
Team:'M15 21v-2q0-5-6-5t-6 5v2 M9 3a4 4 0 1 0 .01 0M16 4q6 3 0 7M17 14q5 1 4 7',
Actions:'M20 12v8H4V4h12M9 10l4 4 8-10',
search:'M10 3a7 7 0 1 0 .01 0M15 15l6 6',
download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
calendar:'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4',
arrow:'M4 12h16m-6-6 6 6-6 6',
close:'M6 6l12 12M6 18 18 6',
menu:'M3 6h18M3 12h18M3 18h18',
book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
data:'M3 6a9 3 0 1 0 18 0 9 3 0 1 0-18 0v12c0 4 18 4 18 0V6M3 12c0 4 18 4 18 0',
won:'M12 2a10 10 0 1 0 .01 0M16 8h-6a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8M12 6v12',
rate:'M12 2a10 10 0 1 0 .01 0M8 16l8-8M8 8h.1M16 16h.1',
shield:'M12 2l9 4v5q0 7-9 11-9-4-9-11V6zM8 11l3 3 5-5',
chev:'M9 6l6 6-6 6',down:'M6 9l6 6 6-6',bell:'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0'
}
const icon=n=>`<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"><path d="${paths[n]}"/></svg>`
const btn=(a,t,c='',label='')=>`<button class="${c}" data-do="${esc(a)}" ${label?'aria-label="'+esc(label)+'"':''}>${t}</button>`
const pages=['Overview','Forecast','Pipeline','Marketing','Product','Team','Actions']
const titles=['Revenue overview','Quarter forecast','Sales pipeline','Marketing performance','Product signals','Sales performance','Action queue']
const modal=$('dialog')
let compare=false
let D,open,risks,deals,rate,actions={},slips=new Set(),page='Overview',filter='Open',owner='All owners',q='',sort='expected',desc=true
const storageKey=()=> 'aegis.review.v2.'+D.asOf+'.'+deals.map(d=>d.id).join('.')+D.accounts.map(a=>a.account).join('.')
const read=()=>JSON.parse(localStorage.getItem(storageKey())||'{}')
const rows=()=>deals.filter(d=>(filter==='All deals'||filter===d.risk||d.status===filter.toLowerCase()||filter==='At risk'&&d.risk&&d.status==='open'||filter===d.stage&&d.status==='open'||filter===d.channel)&&(owner==='All owners'||owner===d.owner)&&d.account.toLowerCase().includes(q.toLowerCase())).sort((a,b)=>(desc?-1:1)*(typeof a[sort]==='number'?a[sort]-b[sort]:String(a[sort]).localeCompare(String(b[sort]))))
function boot(d){
 D={history:[],accounts:[],channels:[],...d};deals=D.deals;open=deals.filter(x=>x.status==='open')
 risks=open.filter(x=>x.risk).sort((a,b)=>b.expected-a.expected)
 const closed=deals.length-open.length
 rate=closed?deals.filter(x=>x.status==='won').length/closed:null
 if(!D.private)try{actions=read()}catch{}
 render()
}
const badge=(t,c='')=>`<span class="badge ${c}">${esc(t)}</span>`
const tag=d=>d.status!=='open'?badge(d.status,d.status==='won'?'good':''):d.risk?badge(d.risk,d.risk==='Stalled'?'red':'warn'):badge('On track','good')
const logo=(s,user=false)=>`<span class="avatar ${user?'person':''} c${s.charCodeAt(1)%6}">${esc(user?s.split(' ').map(w=>w[0]).join('').slice(0,2):s[0])}</span>`
const who=d=>`<span class="inline">${logo(d.owner,true)}${esc(d.owner)}</span>`
const account=d=>`<span class="inline">${logo(d.account)}<strong>${esc(d.account)}</strong></span>`
const pending=()=>Object.values(actions).filter(x=>!x.done).length
function render(){
 const title=titles[pages.indexOf(page)]
 $('#shell').innerHTML=`<aside><div class="brand"><img width="35" src="mark.svg" alt=""><b>GTM Revenue<br>Intelligence</b></div>
 ${btn('data',icon('shield')+'<span>'+(D.private?'Private data':'Aegis Cloud')+'<small>'+(D.private?'Local preview':'Demo workspace')+'</small></span>'+icon('down'),'workspace')}
 <nav>${pages.map((n,i)=>(i===0?'<h4>Workspace</h4>':i===3?'<h4>Performance</h4>':i===6?'<h4>Workflow</h4>':'')+btn('go:'+n,icon(n)+(n==='Product'?'Product signals':n==='Actions'?'Action queue':n)+(i===6&&pending()?'<em>'+pending()+'</em>':''),n===page?'active':'')).join('')}</nav>
 <footer>${btn('data',icon('data')+'Data sources')}${btn('help',icon('book')+'Methodology')}<a href="https://stephenstilwell.com/" target="_blank" rel="noopener">Useful in Practice<small>by Stephen Stilwell</small></a></footer></aside>
 <div class="shade" data-do="menu"></div>
 <main><header>${btn('menu',icon('menu'),'mobile','Navigation')}<span class="crumb">Workspace ${icon('chev')}</span>${page}
 ${btn('search',icon('search')+'<span>Search accounts</span><kbd>/</kbd>','search','Search accounts')}${btn('alerts',icon('bell'),'bell','Review alerts')}</header>
 <article><section class="heading"><div><h1>${title}</h1><div class="muted"><i></i>${D.private?'Private snapshot':'Demo data'} · As of ${date(D.asOf)}, ${D.asOf.slice(0,4)}</div></div>
 <div class="inline">${btn('period',icon('calendar')+esc(D.quarter.split('-').reverse().join(' '))+icon('down'),'outline')}${btn('export',icon('download')+'Export','blue')}</div></section>
 ${[overview,forecast,pipeline,marketing,product,team,queue][pages.indexOf(page)]()}
 </article></main>`
 if($('#plot'))plot(D,compact,date,compare)
}
function overview(){
 const p=D.prior||{}
 return `<div class="metrics">${[['Closed won',D.won,p.won,'won'],['Open pipeline',D.pipeline,p.pipeline,'Pipeline'],['Forecast',D.forecast,p.forecast,'Forecast'],['Win rate',rate,p.winRate,'rate']].map(([name,n,prior,ic],i)=>{
 let delta=n==null||!prior?null:i===3?(n-prior)*100:(n/prior-1)*100
 return btn(['filter:Won','filter:Open','go:Forecast','go:Team'][i],`<span class="inline"><span class="tile">${icon(ic)}</span>${name}</span><b title="${money(i===3?null:n)}">${i===3?pct(n):compact(n)}</b><small>${delta==null?'Current quarter':badge((delta<0?'−':delta>0?'+':'')+Math.abs(delta).toFixed(1)+(i===3?' pp':'%'),delta<0?'red':delta>0?'good':'')+' vs prior Q'}</small>${i===2&&D.target?'<span class="attain">'+pct(D.forecast/D.target)+'<small>of target</small></span>':spark(D,i)}`,'card metric k'+i)
 }).join('')}</div>
 <div class="duo">${chart()}${stages()}</div>
 <div class="card"><div class="head"><h2>Deals at risk <em>${risks.length}</em></h2>${btn('filter:At risk','View all '+icon('arrow'),'link')}</div>${table(risks.slice(0,5))}</div>`
}
function chart(){
 const gap=D.forecast-D.target
 return `<div class="card chart"><div class="head"><h2>${page==='Forecast'?'Baseline trajectory':'Revenue trajectory'}</h2>${page==='Forecast'?btn('help','Methodology','link'):btn('go:Forecast','Model slippage '+icon('arrow'),'link')}</div>
 <div class="legend"><span>Closed won</span><span>Forecast</span><span>Target pace</span>${D.prior?btn('compare',compare?'− Prior Q':'+ Prior Q',compare?'comparing':''):''}</div>
 <div id="plot"></div><div class="caption">Projected finish <b>${compact(D.forecast)}</b> ${badge(money(Math.abs(gap))+(gap<0?' below':' above')+' target',gap<0?'warn':'good')}</div></div>`
}
function stages(){
 const list=[...new Set(['Discovery','Evaluation','Proposal','Negotiation',...open.map(d=>d.stage)])].map(s=>[s,open.filter(d=>d.stage===s)])
 const max=Math.max(1,...list.map(([,a])=>sum(a,'amount')))
 return `<div class="card stages"><div class="head"><h2>Pipeline by stage</h2>${btn('filter:Open',icon('arrow'),'link','All open deals')}</div>
 <div class="muted">${open.length} open opportunities</div>
 ${list.map(([s,a])=>btn('filter:'+s,`<span>${esc(s)} <small>${a.length}</small></span><strong>${compact(sum(a,'amount'))}</strong><div class="track"><div style="width:${sum(a,'amount')/max*100}%"></div></div>`)).join('')}
 <div class="caption">Total pipeline <b>${money(D.pipeline)}</b></div></div>`
}
const empty=t=>`<p class="empty">${t}</p>`
const grid=(h,r)=>r.length?`<div class="scroll"><table><thead><tr>${h.map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${r.join('')}</tbody></table></div>`:empty('No matching records.')
const tr=(a,cells)=>`<tr ${a?'data-do="'+esc(a)+'"':''}>${cells.map((x,i)=>'<td>'+(!i&&a?btn(a,x):x)+'</td>').join('')}</tr>`
function table(a,sortable=false){
 const fields=['account','amount','stage','owner','closeDate','risk','expected']
 return grid(['Account','Deal value','Stage','Owner','Close date','Health','Weighted'].map((s,i)=>sortable?btn('sort:'+fields[i],s+(fields[i]===sort?desc?' ↓':' ↑':'')):s),a.map(d=>tr('deal:'+deals.indexOf(d),[account(d),money(d.amount),esc(d.stage),who(d),date(d.closeDate),tag(d),money(d.expected)])))
}
const options=(list,current)=>list.map(s=>`<option ${s===current?'selected':''}>${esc(s)}</option>`).join('')
const owners=()=>[...new Set(deals.map(x=>x.owner))]
function pipeline(){
 return `<div class="card"><div class="head tools"><input id="query" aria-label="Find a deal" placeholder="Find a deal…" value="${esc(q)}">
 <select id="filter" aria-label="Deal filter">${options([...new Set(['All deals','Open','At risk','Stalled','Missing next step','Close date at risk','Won','Lost',...open.map(d=>d.stage),...deals.map(d=>d.channel)])],filter)}</select>
 <select id="owner" aria-label="Owner">${options(['All owners',...owners()],owner)}</select>${btn('filter:Open','Reset','link')}</div><div id="results">${results()}</div></div>`
}
function results(){
 const a=rows()
 return `<p class="summary">${a.length} deals · ${money(sum(a,'amount'))} total face value</p>${table(a,true)}`
}
const exposure=()=>sum(open.filter(d=>slips.has(d.id)),'expected')
function forecast(){
 const n=D.forecast-exposure()
 return `<div class="duo">${chart()}<div class="card scenario"><h2>Slippage scenario</h2><p>If selected deals move to next quarter</p><h1>${money(n)}</h1>
 ${details([['Baseline forecast',money(D.forecast)],['Removed expected value',money(exposure())],['Quarter target',money(D.target)],[n<D.target?'Shortfall':'Surplus',money(Math.abs(n-D.target))]])}
 ${btn('clear','Reset scenario','outline')}</div></div>
 <div class="sticky">Scenario <b>${money(n)}</b> · ${slips.size} slipped ${btn('clear','Reset','link')}</div>
 <div class="card scenarios"><div class="head"><h2>Select deals to slip <em>${slips.size}</em></h2>${btn('bulk','Select all at risk','link')}</div>
 ${grid(['Account','Health','Value','Win chance','Expected','Scenario'],[...open].sort((a,b)=>b.expected-a.expected).map(d=>tr('deal:'+deals.indexOf(d),[account(d),tag(d),money(d.amount),pct(d.probability),money(d.expected),btn('slip:'+deals.indexOf(d),slips.has(d.id)?'Restore':'Slip deal',slips.has(d.id)?'blue':'outline')])))}</div>`
}
function marketing(){
 const a=D.channels
 if(!a.length)return empty('Channel economics require campaign spend and lead data.')
 const high=[...a].filter(x=>x.cac!=null).sort((a,b)=>b.cac-a.cac)[0]
 return `<div class="card scenario"><h2>Acquisition efficiency</h2><p>${high?esc(high.channel)+' has the highest spend per win at '+money(high.cac)+'. Check sales cycle and cohort maturity before moving budget.':''} Select a source to inspect its deals.</p>${a.map(c=>btn('filter:'+c.channel,`<strong>${esc(c.channel)}</strong><div class="track"><div style="width:${100*c.won/Math.max(1,...a.map(x=>x.won))}%"></div></div>${compact(c.won)} won`,'bar')).join('')}</div>
 <div class="card"><div class="head"><h2>Channel economics</h2>${btn('help','Definitions','link')}</div>${grid(['Source','Spend','Leads','Qualified','Deals','Wins','CAC','ROI'],a.map(c=>tr('filter:'+c.channel,[esc(c.channel),money(c.spend),c.leads,c.qualified,c.opportunities,c.customers,money(c.cac),pct(c.roi)])))}</div>`
}
function product(){
 return `<div class="card"><div class="head"><h2>Workspace adoption</h2></div><p class="summary">Validate demand with the account owner. Potential upgrades are excluded from bookings.</p>${grid(['Account','Plan','Active / seats','Growth','Alerts','Signal','Potential'],D.accounts.map((a,i)=>tr('acct:'+i,[account(a),esc(a.plan),a.activeUsers+' / '+a.seats,pct(a.growth),a.alerts,badge(a.signal,a.signal==='Monitor'?'':'good'),money(a.potential)])))}</div>`
}
function team(){
 return `<div class="card"><div class="head"><h2>Owner performance</h2></div><p class="summary">Select an owner to review their deals. Win rate uses decided opportunities only.</p>${grid(['Owner','Won','Win rate','Open','Pipeline','At risk','Forecast'],owners().map((o,i)=>{
 const a=deals.filter(x=>x.owner===o),w=a.filter(x=>x.status==='won'),p=a.filter(x=>x.status==='open')
 return tr('owner:'+i,[who(a[0]),money(sum(w,'amount')),pct(a.length===p.length?null:w.length/(a.length-p.length)),p.length,money(sum(p,'amount')),p.filter(d=>d.risk).length,money(sum(w,'amount')+sum(p,'expected'))])
 }))}</div>`
}
function queue(){
 return `<div class="card"><div class="head"><h2>Follow-ups <em>${pending()} open</em></h2>${btn('filter:At risk','Review risks '+icon('arrow'),'link')}</div><p class="summary">${D.private?'Session only':'Saved in this browser'}. Completing a task leaves CRM data and model assumptions unchanged.</p>
 ${Object.keys(actions).length?Object.entries(actions).map(([key,x])=>`<section class="task">${btn(key,esc(x.account),'link')}<div>${esc(x.note)}<small>${esc(x.owner)} · ${x.done?'Completed':'Open'}</small></div>${btn('done:'+key,x.done?'Reopen':'Complete','outline')}${btn('remove:'+key,icon('close'),'','Remove task')}</section>`).join(''):empty('Open a deal or product signal and add a follow-up to start your review.')}</div>`
}
function save(){
 if(!D.private)try{localStorage.setItem(storageKey(),JSON.stringify(actions))}catch{toast('Browser storage unavailable. Session only.')}
}
let timeout
function toast(t){
 const s=$('[role=status]');s.textContent=t;clearTimeout(timeout);timeout=setTimeout(()=>s.textContent='',3000)
}
const details=a=>'<dl>'+a.map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl>'
function show(title,html){
 modal.innerHTML=`<div class="head"><h2 id="modalTitle">${esc(title)}</h2>${btn('close',icon('close'),'','Close')}</div>${html}`
 modal.setAttribute('aria-labelledby','modalTitle')
 modal.showModal()
}
function detail(key){
 const [kind,i]=key.split(':'), deal=kind==='deal',d=(deal?deals:D.accounts)[i]
 const note=deal?({'Stalled':'Reconnect with the sponsor and confirm a decision date.','Missing next step':'Agree on a dated next step with the buyer.','Close date at risk':'Check procurement blockers and verify the close date.'}[d.risk]||d.nextStep||'Review the outcome with the deal owner.'):'Confirm usage patterns and validate paid seat demand with the admin.'
 show(d.account,`<p>${deal?tag(d):badge(d.signal,'good')} · ${esc(d.owner)}</p>
 ${details(deal?[['Deal value',money(d.amount)],['Stage',d.stage],['Source',d.channel],['Segment',d.segment],['Close date',d.closeDate],['Days idle',d.idleDays],['CRM next step',d.nextStep||'None'],['Win probability',pct(d.probability)],['Expected value',money(d.expected)]]:[['Plan',d.plan],['Seats',d.seats],['Active users',d.activeUsers],['Previous users',d.previousUsers],['Alerts',d.alerts],['Upgrade potential',money(d.potential)]])}
 ${deal&&d.status==='open'?btn('slip:'+i,slips.has(d.id)?'Restore to scenario':'Model slippage (−'+money(d.expected)+')','outline'):''}
 ${deal&&d.status==='open'?`<p>${d.risk==='Stalled'?'At least 21 days without activity. ':d.risk==='Close date at risk'?'Early stage with ten days or less to close. ':d.risk==='Missing next step'?'No next step recorded. ':''}Winning this deal instead of weighting it adds ${money(d.amount-d.expected)} to the baseline.</p>`:''}
 <h3>Recommended follow-up</h3><textarea aria-label="Follow-up" maxlength="500">${esc(actions[key]?.note||note)}</textarea>${btn('track:'+key,actions[key]?'Update action':'Add to action queue','blue')}`)
}
function exportReview(){
 const records=page==='Pipeline'?rows():page==='Marketing'?D.channels:page==='Product'?D.accounts:page==='Actions'?Object.values(actions):deals
 const report={asOf:D.asOf,scope:page,synthetic:!D.private,quarter:{target:D.target,won:D.won,forecast:D.forecast,scenario:D.forecast-exposure(),slipped:[...slips]},actions:Object.values(actions),records}
 const csv=a=>[Object.keys(a[0]||{}),...a.map(x=>Object.values(x))].map(r=>r.map(v=>'"'+String(v??'').replace(/^([=+@\-\t\r])/,"'$1").replaceAll('"','""')+'"').join(',')).join('\r\n')
 const brief=['Revenue review · '+D.asOf,'Target '+money(D.target),'Won '+money(D.won),'Forecast '+money(D.forecast),'Slippage scenario '+money(report.quarter.scenario),...open.filter(x=>slips.has(x.id)).map(x=>'− '+money(x.expected)+' '+x.account),'','Follow-ups',...report.actions.map(x=>(x.done?'[x] ':'[ ] ')+x.account+' · '+x.owner+' · '+x.note)].join('\n')
 show('Export review',`<p>Download the current records or take the quarter summary and follow-ups to your next meeting.</p><textarea readonly aria-label="Review brief">${esc(brief)}</textarea>`+[['txt',brief,'Review brief'],['csv',csv(records),page+' records'],['json',JSON.stringify(report,null,2),'Review with assumptions']].map(([ext,body,label])=>`<a class="download" href="${URL.createObjectURL(new Blob([body],{type:'application/octet-stream'}))}" download="gtm-${page}-${D.asOf}.${ext}">${icon('download')}${label} · ${ext.toUpperCase()}</a>`).join(''))
}
function matches(s){
 return [...deals.map((d,i)=>[d,'deal:'+i]),...D.accounts.map((a,i)=>[a,'acct:'+i])].filter(([d])=>d.account.toLowerCase().includes(s.toLowerCase())).slice(0,15).map(([d,k])=>btn(k,account(d)+esc(d.stage||d.signal),'match')).join('')||empty('No results')
}
function go(n){
 page=n;render();window.scrollTo(0,0)
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-do]')
 if(!el)return
 const key=el.dataset.do,[a,...parts]=key.split(':'),v=parts.join(':')
 document.body.classList.remove('menu')
 if(modal.open&&a!=='track')modal.close()
 switch(a){
 case 'menu':document.body.classList.toggle('menu',!el.classList.contains('shade'));break
 case 'compare':compare=!compare;render();break
 case 'go':case 'filter':case 'owner':filter=a==='filter'?v:a==='owner'?'All deals':'Open';owner=a==='owner'?owners()[v]:'All owners';q='';go(a==='go'?v:'Pipeline');break
 case 'sort':desc=sort===v?!desc:true;sort=v;$('#results').innerHTML=results();break
 case 'deal':case 'acct':detail(key);break
 case 'slip':{
 const id=deals[v].id;slips.has(id)?slips.delete(id):slips.add(id)
 if(page==='Forecast')render();else go('Forecast')
 toast('Scenario forecast '+money(D.forecast-exposure()));break}
 case 'clear':slips.clear();render();break
 case 'bulk':slips=new Set(risks.map(x=>x.id));render();break
 case 'track':{
 const note=$('textarea').value.trim()
 if(!note)return $('textarea').focus()
 const [k,i]=v.split(':'),{account,owner}=(k==='deal'?deals:D.accounts)[i]
 actions[v]={account,owner,note,done:false};save();modal.close();render();toast('Added to action queue');break}
 case 'done':actions[v].done=!actions[v].done;save();render();break
 case 'remove':delete actions[v];save();render();break
 case 'export':exportReview();break
 case 'search':show('Search accounts','<input id="find" placeholder="Type an account name" aria-label="Account name"><div id="matches">'+matches('')+'</div>');$('#find').focus();break
 case 'alerts':show('Review alerts',`<p>${risks.length} open deals carry risk flags. If all slip, expected bookings fall by ${money(sum(risks,'expected'))}.</p>${btn('filter:At risk','Inspect deals','blue')}<p>${D.accounts.filter(x=>x.signal!=='Monitor').length} product signals merit review.</p>${btn('go:Product','Review workspaces','outline')}`);break
 case 'period':show('Quarter history','<p>Snapshot through '+date(D.asOf)+'. Historical totals are for completed quarters.</p>'+grid(['Quarter','Won','Target'],D.history.map(h=>tr('',[esc(h.quarter),money(h.won),money(h.target)])))+details([[D.quarter+' to date',money(D.won)],['Target',money(D.target)]]));break
 case 'help':show('Calculation notes',`<h3>Revenue trajectory</h3><p>Amounts are annualized bookings in USD. The forecast adds won deals to the sum of open values weighted by estimated win probability. The target line shows linear pace.</p><p>Model range (P10–P90) · ${money(D.low)} – ${money(D.high)}. Independent deal outcomes can understate shared risk. Slippage removes selected expected values only.</p><h3>Risk rules</h3><p>Each deal gets one primary flag, in order of priority. Stalled means at least 21 days idle. Missing next step means no recorded action. Close date at risk means Discovery or Evaluation within ten days of close.</p><h3>Comparisons</h3><p>Prior Q compares equivalent snapshots. Win rate is wins divided by wins plus losses. Changes in rate are percentage points.</p><h3>Acquisition</h3><p>CAC divides channel spend by wins. ROI subtracts spend from attributed won value and divides by spend. Neither includes full overhead or proves incremental lift.</p>${D.private?'':'<a href="methodology.md">Read model documentation ↗</a>'}`);break
 case 'data':show('Data sources',D.private?'<p>Local preview. Imported records stay in this session.</p>':`<h3>Aegis Cloud</h3><p>Fictional B2B cybersecurity company with a free product and enterprise sales. The Python and SQLite build generates ${deals.length} opportunities and ${D.accounts.length} product workspaces.</p><h3>Bring your own data</h3><p>Run the read-only HubSpot or CSV connector locally. This public demo never receives your credentials.</p><a class="download" href="integrations.md">Integration guide ↗</a><a class="download" href="source.zip" download>Download source code ↓</a><a class="download" href="https://github.com/stephenstilwell/gtm-revenue-intelligence" target="_blank" rel="noopener">View on GitHub</a>`);break
 }
})
document.addEventListener('input',e=>{
 const {id,value}=e.target
 if(id==='find')$('#matches').innerHTML=matches(value)
 if(['query','owner','filter'].includes(id)){
 if(id==='query')q=value
 if(id==='owner')owner=value
 if(id==='filter')filter=value
 $('#results').innerHTML=results()
 }
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')document.body.classList.remove('menu')
 if(e.key==='/'&&!modal.open&&!e.target.matches('input,textarea')){e.preventDefault();$('.search').click()}
})
window.onresize=()=>{if($('#plot'))plot(D,compact,date,compare)}
fetch('data.json').then(r=>r.json()).then(boot).catch(e=>{$('#shell').textContent='Snapshot unavailable. Reload or run python -m engine.build.';console.error(e)})
