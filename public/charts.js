const line=a=>a.map(([x,y],i)=>(i?'L':'M')+x+','+y).join(' ')
export function spark(d,i){
 const a=d.trend.filter(t=>t.date<=d.asOf).map(t=>{
 const decided=d.deals.filter(x=>x.status!=='open'&&x.closeDate<=t.date)
 if(i===3)return decided.filter(x=>x.status==='won').length/Math.max(1,decided.length)
 if(i===0)return t.won
 return d.deals.filter(x=>x.createdDate<=t.date&&(i===2||x.status==='open'||x.closeDate>t.date)).reduce((s,x)=>s+(i===2?x.expected:x.amount),0)
 })
 if(i===2||a.length<2)return ''
 const min=Math.min(...a),range=Math.max(...a)-min||1
 const path=line(a.map((v,j)=>[j*78/(a.length-1),30-26*(v-min)/range]))
 return `<svg class="spark" viewBox="0 0 78 36"><title>${['Cumulative wins','Current cohort open at each date','','Cumulative win rate'][i]}</title><defs><linearGradient id="s${i}" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".22"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path d="${path}V36H0Z" fill="url(#s${i})"/><path d="${path}" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/></svg>`
}
export function plot(d,fmt,date,compare){
 const el=document.querySelector('#plot'), w=el.clientWidth,h=el.clientHeight,l=48,r=w-12,b=h-28
 const a=d.trend
 if(a.length<2){el.textContent='No time series available';return}
 const step=Math.ceil(Math.max(d.target,d.high,d.forecast,...a.map(t=>compare?t.prior||0:0))/5/10000)*10000||1
 const x=t=>l+(r-l)*(Date.parse(t.date)-Date.parse(a[0].date))/(Date.parse(a.at(-1).date)-Date.parse(a[0].date)||1)
 const y=v=>b-(b-16)*v/(step*5)
 const pts=k=>a.filter(t=>t[k]!=null).map(t=>[x(t),y(t[k])])
 const won=pts('won'),f=pts('forecast'),today=won.at(-1)?.[0]||l
 const label=(v,x,y,anchor='start')=>`<text x="${x}" y="${y}" text-anchor="${anchor}">${v}</text>`
 const stroke=(p,c,width,dash='')=>`<path d="${line(p)}" fill="none" stroke="${c}" stroke-width="${width}" stroke-dasharray="${dash}" stroke-linejoin="round"/>`
 el.innerHTML=`<svg width="100%" height="100%" aria-label="Quarter bookings trajectory"><defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="#4062ff" stop-opacity=".24"/><stop offset="1" stop-color="#4062ff" stop-opacity=".015"/></linearGradient></defs>
 ${Array.from({length:6},(_,i)=>label(fmt(step*i).replace('.00',''),0,y(i*step)+4)+stroke([[l,y(i*step)],[r,y(i*step)]],'#e7ebf2',1,'3 3')).join('')}
 ${a.map((t,i)=>i===a.length-1||i%Math.ceil(a.length/(w<440?3:6))===0&&x(t)<r-50?label(date(t.date),x(t),h-5,i===a.length-1?'end':'middle'):'').join('')}
 <path d="${line(won)}V${b}H${l}Z" fill="url(#area)"/>
 <path d="${line([...pts('high'),...pts('low').reverse()])}Z" fill="#e4e9ff" opacity=".85"/>
 ${compare?stroke(pts('prior'),'#9860dc',2):''}${stroke(pts('target'),'#8e9bb3',1.6,'4 5')}${stroke(won,'#365bf7',3)}${stroke(f,'#365bf7',2.6,'6 4')}
 ${stroke([[today,20],[today,b]],'#7189ee',1,'3 4')}
 ${label(date(d.asOf),today,11,'middle')}
 ${[won.at(-1),f.at(-1)].filter(Boolean).map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="#365bf7" stroke="white" stroke-width="2"/>`).join('')}
 </svg><output hidden></output>`
 const out=el.querySelector('output')
 a.forEach((t,i)=>{
 const p=document.createElement('button')
 p.style.left=x(t)-9+'px'
 const text=date(t.date)+' · '+(t.won!=null?'Won '+fmt(t.won):'Forecast '+fmt(t.forecast))+' · Pace '+fmt(t.target)+(compare?' · Prior '+fmt(t.prior):'')
 p.ariaLabel=text
 p.onfocus=p.onmouseenter=()=>{out.hidden=false;out.textContent=text;out.style.left=Math.max(0,Math.min(x(t)-100,w-216))+'px'}
 p.onblur=p.onmouseleave=()=>out.hidden=true
 el.append(p)
 })
}