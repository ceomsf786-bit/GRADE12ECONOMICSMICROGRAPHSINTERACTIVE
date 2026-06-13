const $ = s => document.querySelector(s);
const tabs = document.querySelectorAll('.tab');
tabs.forEach(t => t.addEventListener('click', () => {
  tabs.forEach(x=>x.classList.remove('active'));
  document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
  t.classList.add('active'); $('#' + t.dataset.tab).classList.add('active');
}));

let score = {right:0,total:0};
const svg = $('#econGraph');
let hideLabels = false;
let params = { price: 58, demandA: 86, demandB: .72, mrA: 86, mrB: 1.44, mcA: 12, mcB: .02, mcC: .12, acBase: 30, acCurve:.025, acX:42 };
const modes = {
  perfect_profit:{title:'Perfect competition: economic profit', type:'perfect', price:64, acBase:35, acCurve:.020, acX:42},
  perfect_normal:{title:'Perfect competition: normal profit only', type:'perfect', price:47, acBase:28, acCurve:.025, acX:45},
  perfect_loss:{title:'Perfect competition: economic loss', type:'perfect', price:36, acBase:52, acCurve:.020, acX:44},
  perfect_industry:{title:'Perfect competition: firm + industry long-run equilibrium', type:'perfectIndustry', price:47, acBase:28, acCurve:.026, acX:45},
  monopoly_short:{title:'Monopoly: short-run position', type:'imperfect', demandA:86, demandB:.72, acBase:32, acCurve:.020, acX:42},
  monopoly_long:{title:'Monopoly: long-run equilibrium', type:'imperfect', demandA:88, demandB:.65, acBase:31, acCurve:.018, acX:50},
  mono_comp_short:{title:'Monopolistic competition: short-run economic profit', type:'imperfect', demandA:82, demandB:.72, acBase:34, acCurve:.022, acX:42},
  mono_comp_long:{title:'Monopolistic competition: long-run normal profit', type:'imperfect', demandA:77, demandB:.56, acBase:29, acCurve:.018, acX:55}
};
const W=760,H=520, L=70, R=30, T=30, B=70, maxQ=100, maxP=100;
const x=q=>L+(q/maxQ)*(W-L-R), y=p=>H-B-(p/maxP)*(H-T-B);
function pDemand(q){return params.demandA-params.demandB*q}
function pMR(q){return params.demandA-2*params.demandB*q}
function pMC(q){return params.mcA+params.mcB*q*q+params.mcC*q}
function pAC(q){return params.acBase + params.acCurve*(q-params.acX)*(q-params.acX)}
function linePath(fn, q0=0, q1=100, step=2){
  let d='', drawing=false;
  for(let q=q0;q<=q1;q+=step){
    const val=fn(q);
    if(val<0 || val>100){ drawing=false; continue; }
    const px=x(q), py=y(val);
    d += (drawing?'L':'M')+px+' '+py+' ';
    drawing=true;
  }
  return d;
}
function intersect(fn1,fn2){let best=0, diff=999; for(let q=1;q<=95;q+=.2){let d=Math.abs(fn1(q)-fn2(q)); if(d<diff){diff=d; best=q}} return best;}
function classify(price,cost){ if(price>cost+1.2) return ['Economic profit','good']; if(price<cost-1.2) return ['Economic loss','bad']; return ['Normal profit only','warn']; }
function el(tag, attrs={}, content=''){const e=document.createElementNS('http://www.w3.org/2000/svg', tag); for(const k in attrs)e.setAttribute(k,attrs[k]); if(content)e.textContent=content; return e;}
function drawBase(){ svg.innerHTML=''; for(let i=0;i<=10;i++){svg.appendChild(el('line',{x1:x(i*10),y1:y(0),x2:x(i*10),y2:y(100),class:'gridline'})); svg.appendChild(el('line',{x1:x(0),y1:y(i*10),x2:x(100),y2:y(i*10),class:'gridline'}));}
 svg.appendChild(el('line',{x1:x(0),y1:y(0),x2:x(100),y2:y(0),class:'axis'})); svg.appendChild(el('line',{x1:x(0),y1:y(0),x2:x(0),y2:y(100),class:'axis'}));
 svg.appendChild(el('text',{x:W/2,y:H-22,class:'label'},'Quantity')); svg.appendChild(el('text',{x:18,y:35,class:'label',transform:'rotate(-90 18 35)'},'Price / revenue / cost'));
}
function label(text, q,p, cls='label'){ if(hideLabels) return; svg.appendChild(el('text',{x:x(q),y:y(p),class:cls},text)); }
function dash(q, price, cost){ svg.appendChild(el('line',{x1:x(q),y1:y(0),x2:x(q),y2:y(Math.max(price,cost)),class:'dash'})); svg.appendChild(el('line',{x1:x(0),y1:y(price),x2:x(q),y2:y(price),class:'dash'})); svg.appendChild(el('line',{x1:x(0),y1:y(cost),x2:x(q),y2:y(cost),class:'dash'})); }
function rect(q, price, cost, kind){ const top=Math.max(price,cost), bottom=Math.min(price,cost); svg.appendChild(el('rect',{x:x(0),y:y(top),width:x(q)-x(0),height:y(bottom)-y(top),class:kind==='good'?'profit':'loss'})); }
function drawPerfect(industry=false){
 drawBase(); const q=intersect(()=>params.price,pMC), price=params.price, cost=pAC(q), [res,cls]=classify(price,cost);
 if(cls!=='warn') rect(q, price, cost, cls);
 svg.appendChild(el('path',{d:linePath(pMC),class:'curve mc'})); svg.appendChild(el('path',{d:linePath(pAC),class:'curve ac'})); svg.appendChild(el('line',{x1:x(0),y1:y(price),x2:x(100),y2:y(price),class:'curve demand'}));
 dash(q,price,cost); svg.appendChild(el('circle',{cx:x(q),cy:y(price),r:6,class:'point'}));
 label('MC',68,pMC(68)+8); label('AC',72,pAC(72)+5); label('AR = MR = P',62,price+4); label('Q',q+1,4);
 updateReadout({q,price,cost,res,cls});
 if(industry){ drawIndustryMini(price); }
}
function drawIndustryMini(price){
 const g=el('g',{transform:'translate(445 255) scale(.42)'}); svg.appendChild(g);
 const xx=q=>70+(q/100)*260, yy=p=>360-(p/100)*250;
 g.appendChild(el('line',{x1:70,y1:360,x2:345,y2:360,class:'axis'})); g.appendChild(el('line',{x1:70,y1:360,x2:70,y2:100,class:'axis'}));
 g.appendChild(el('path',{d:`M${xx(5)} ${yy(18)} L${xx(92)} ${yy(88)}`,class:'curve supply'}));
 g.appendChild(el('path',{d:`M${xx(5)} ${yy(88)} L${xx(92)} ${yy(18)}`,class:'curve demand'}));
 g.appendChild(el('line',{x1:70,y1:yy(price),x2:330,y2:yy(price),class:'dash'}));
 if(!hideLabels){g.appendChild(el('text',{x:190,y:395,class:'label'},'Industry')); g.appendChild(el('text',{x:292,y:yy(86),class:'label'},'S')); g.appendChild(el('text',{x:292,y:yy(23),class:'label'},'D'));}
}
function drawImperfect(){
 drawBase(); params.mrA=params.demandA; params.mrB=params.demandB*2; const q=intersect(pMR,pMC); const price=pDemand(q); const cost=pAC(q); const [res,cls]=classify(price,cost);
 if(cls!=='warn') rect(q,price,cost,cls);
 svg.appendChild(el('path',{d:linePath(pDemand),class:'curve demand'})); svg.appendChild(el('path',{d:linePath(pMR,0,60),class:'curve mr'})); svg.appendChild(el('path',{d:linePath(pMC),class:'curve mc'})); svg.appendChild(el('path',{d:linePath(pAC),class:'curve ac'}));
 dash(q,price,cost); svg.appendChild(el('circle',{cx:x(q),cy:y(pMC(q)),r:6,class:'point'})); svg.appendChild(el('circle',{cx:x(q),cy:y(price),r:6,class:'point'}));
 label('AR / D',83,pDemand(83)+4); label('MR',45,pMR(45)-5); label('MC',68,pMC(68)+8); label('AC',72,pAC(72)+5); label('Q',q+1,4);
 updateReadout({q,price,cost,res,cls});
}
function updateReadout({q,price,cost,res,cls}){
 $('#resultBadge').textContent=res; $('#resultBadge').className='badge '+cls;
 $('#readout').innerHTML = `<div><span>Profit-max output</span><b>Q = ${q.toFixed(1)}</b></div><div><span>Price from AR/P</span><b>${price.toFixed(1)}</b></div><div><span>Average cost at Q</span><b>${cost.toFixed(1)}</b></div><div><span>Decision</span><b>${res}</b></div><div><span>Formula</span><b>${price.toFixed(1)} - ${cost.toFixed(1)} = ${(price-cost).toFixed(1)} per unit</b></div>`;
}
function buildControls(mode){
 const c=$('#controls'); c.innerHTML='';
 const active=modes[mode]; const list = active.type==='perfect'||active.type==='perfectIndustry' ? [['price','Market price / AR = MR',25,85,.5],['acBase','Move AC up/down',18,62,.5],['acCurve','AC curve steepness',.008,.05,.001],['mcA','Move MC start',4,30,.5],['mcB','MC steepness',.005,.05,.001]] : [['demandA','Demand height',55,98,.5],['demandB','Demand slope',.35,1.1,.01],['acBase','Move AC up/down',18,60,.5],['acCurve','AC curve steepness',.008,.05,.001],['mcA','Move MC start',4,30,.5],['mcB','MC steepness',.005,.05,.001]];
 list.forEach(([key,name,min,max,step])=>{ const wrap=document.createElement('div'); wrap.className='control'; wrap.innerHTML=`<label><span>${name}</span><small id="v_${key}">${params[key]}</small></label><input type="range" min="${min}" max="${max}" step="${step}" value="${params[key]}" data-key="${key}">`; c.appendChild(wrap); });
 c.querySelectorAll('input').forEach(inp=>inp.addEventListener('input', e=>{params[e.target.dataset.key]=parseFloat(e.target.value); $('#v_'+e.target.dataset.key).textContent=e.target.value; render();}));
}
function applyMode(){ const m=$('#marketSelect').value; params={...params,...modes[m]}; $('#graphTitle').textContent=modes[m].title; buildControls(m); render(); }
function render(){ const m=modes[$('#marketSelect').value]; $('#graphSubtitle').textContent = m.type==='perfect'||m.type==='perfectIndustry' ? 'Perfect competition: AR = MR = Price.' : 'Imperfect market: MR lies below AR/D.'; if(m.type==='perfectIndustry') drawPerfect(true); else if(m.type==='perfect') drawPerfect(false); else drawImperfect(); }
$('#marketSelect').addEventListener('change',applyMode); $('#examMode').onclick=()=>{hideLabels=!hideLabels; $('#examMode').textContent=hideLabels?'Show labels':'Hide labels'; render();};
$('#randomise').onclick=()=>{['price','demandA','demandB','acBase','acCurve','mcA','mcB'].forEach(k=>{ if(k==='price')params[k]=30+Math.random()*45; if(k==='demandA')params[k]=65+Math.random()*25; if(k==='demandB')params[k]=.45+Math.random()*.45; if(k==='acBase')params[k]=25+Math.random()*25; if(k==='acCurve')params[k]=.012+Math.random()*.025; if(k==='mcA')params[k]=8+Math.random()*14; if(k==='mcB')params[k]=.01+Math.random()*.025;}); buildControls($('#marketSelect').value); render();};
$('#copySummary').onclick=()=>navigator.clipboard?.writeText($('#readout').innerText + '\nRule: Profit if Price > AC, loss if Price < AC, normal profit if Price = AC.');

const bank=[
 ['In perfect competition, why is AR = MR?','The firm is a price taker','The firm controls price','There is only one seller','Products are unique',0],
 ['For a monopoly, where is output determined?','Where MC = MR','Where AC = AR','Where demand touches the y-axis','Where supply equals demand only',0],
 ['In a monopoly graph, where is price read from?','From AR/D after finding Q','From MR after finding Q','From MC after finding Q','From the AC minimum only',0],
 ['Economic profit is shown when…','Price is above AC','Price is below AC','Price equals AC','MR is above AR',0],
 ['Economic loss is shown when…','Price is below AC','Price is above AC','AR = MR','MC is horizontal',0],
 ['Normal profit occurs when…','Price equals AC','Price is above AC','Price is below AC','Demand is vertical',0],
 ['In monopolistic competition long run, firms usually make…','Normal profit only','Permanent economic profit','No revenue','Always economic loss',0],
 ['The MR curve in monopoly is usually…','Below AR/D','Above AR/D','The same as AR/D','Vertical',0],
 ['The shaded rectangle between price and cost shows…','Profit or loss area','Total fixed cost only','Demand only','Supply only',0],
 ['A perfect competitor can make economic profit in the…','Short run','Long run only','Never in any period','Only if it is a monopoly',0],
 ['A monopoly can keep long-run economic profit because…','There are barriers to entry','AR = MR','All products are identical','There are many sellers',0],
 ['On the graph, Q is found by…','Dropping down from the MC = MR point','Choosing the highest price','Using the AC curve only','Using the demand intercept only',0],
 ['If P = 60 and AC = 45, the firm makes…','Economic profit','Economic loss','Normal profit','No revenue',0],
 ['If P = 35 and AC = 50, the firm makes…','Economic loss','Economic profit','Normal profit','Supernormal demand',0],
 ['Which curve is U-shaped in most school micro graphs?','AC and MC','AR and MR','Demand only','MR only',0],
 ['In perfect competition, the firm demand curve is…','Horizontal','Downward sloping','Upward sloping','Vertical only',0],
 ['In monopoly and monopolistic competition, demand is…','Downward sloping','Horizontal','Perfectly elastic only','The same as MC',0],
 ['The industry graph in perfect competition uses…','Demand and supply','AC and MR only','MC and AC only','LMR and LAC only',0],
 ['The profit-maximising rule is…','MR = MC','AR = AC always','TR = TC always','Price = zero',0],
 ['If a new firm enters monopolistic competition, economic profit tends to…','Decrease towards normal profit','Increase forever','Become tax','Turn into supply only',0],
 ['The AC value is found by…','Going up from Q to the AC curve','Using the MR curve only','Looking at the y-intercept','Ignoring Q',0],
 ['The price line in perfect competition is also…','AR and MR','MC and AC','Supply only','Fixed cost',0],
 ['The long-run perfect competition firm earns…','Normal profit only','Economic profit forever','Loss forever','No costs',0],
 ['In the monopoly long-run graph, LMR means…','Long-run marginal revenue','Long-run market rent','Lowest money received','Linear monopoly return',0]
];
function shuffle(a){return [...a].sort(()=>Math.random()-.5)}
function makeQuiz(){ const qs=shuffle(bank).slice(0,20); $('#quizBox').innerHTML=''; qs.forEach((q,i)=>{ const opts=q.slice(1,5).map((txt,idx)=>({txt, correct:idx===q[5]})); const optS=shuffle(opts); const card=document.createElement('div'); card.className='q-card'; card.innerHTML=`<h3>${i+1}. ${q[0]}</h3><div class="options"></div><div class="answer hidden">Correct answer: ${q[1]}</div>`; const o=card.querySelector('.options'); optS.forEach(opt=>{const b=document.createElement('button'); b.textContent=opt.txt; b.onclick=()=>{ if(card.dataset.done)return; card.dataset.done='1'; score.total++; if(opt.correct){score.right++; b.classList.add('correct')} else {b.classList.add('wrong'); [...o.children].forEach(x=>{if(x.textContent===q[1])x.classList.add('correct')})} updateScore();}; o.appendChild(b)}); $('#quizBox').appendChild(card); });}
function updateScore(){ $('#score').textContent=`${score.right} / ${score.total}`; }
$('#newQuiz').onclick=makeQuiz; $('#showAnswers').onclick=()=>document.querySelectorAll('.answer').forEach(a=>a.classList.remove('hidden')); $('#resetScore').onclick=()=>{score={right:0,total:0};updateScore();};

const drawTasks=[
 {type:'perfect_profit', prompt:'Draw a perfect competition firm making economic profit. Include MC, AC, AR=MR, Q, P, C and shaded profit.', checks:['Horizontal AR = MR price line','MC cuts MR from below','AC is below price at the chosen Q','Q shown below MC = MR','Profit rectangle shaded between P and C'], memo:'Economic profit: P is above AC. Output is where MC = MR. The rectangle from cost to price is the profit area.'},
 {type:'monopoly_profit', prompt:'Draw a monopoly making economic profit. Include AR/D, MR, MC, AC, Q, P, C and shaded profit.', checks:['AR/D slopes downward','MR is below AR/D','Q is found where MC = MR','Price is read upward to AR/D','AC is below price, so profit is shaded'], memo:'Monopoly: first find MC = MR, then go up to AR/D for price. Profit exists when P > AC.'},
 {type:'perfect_loss', prompt:'Draw a perfect competition firm making an economic loss. Include MC, AC, AR=MR, Q, P, C and shaded loss.', checks:['Horizontal AR = MR price line','AC is above price at Q','Q comes from MC = MR','Loss rectangle between C and P','Correctly labels economic loss'], memo:'Economic loss: P is below AC. The loss rectangle is between higher cost and lower price.'},
 {type:'mono_comp_long', prompt:'Draw monopolistic competition in long-run equilibrium. Include AR, MR, MC, AC and show normal profit only.', checks:['AR/D slopes downward','MR lies below AR','MC = MR determines Q','AR is tangent/equal to AC at price','No profit/loss rectangle because P = AC'], memo:'Long-run monopolistic competition: entry of firms removes economic profit, so P = AC and normal profit remains.'}
];
const canvas=$('#drawCanvas'), ctx=canvas.getContext('2d'); const memoCanvas=$('#memoCanvas'), memoCtx=memoCanvas.getContext('2d'); let drawing=false, currentTask=null;
function canvasBase(){ctx.clearRect(0,0,canvas.width,canvas.height); ctx.lineWidth=3; ctx.strokeStyle='#172033'; ctx.beginPath(); ctx.moveTo(70,450); ctx.lineTo(720,450); ctx.moveTo(70,450); ctx.lineTo(70,45); ctx.stroke(); ctx.font='bold 18px system-ui'; ctx.fillText('Price / Cost', 20,35); ctx.fillText('Quantity', 610,490);}
function pos(e){const r=canvas.getBoundingClientRect(); const t=e.touches?e.touches[0]:e; return {x:(t.clientX-r.left)*(canvas.width/r.width), y:(t.clientY-r.top)*(canvas.height/r.height)}}
function start(e){drawing=true; const p=pos(e); ctx.beginPath(); ctx.moveTo(p.x,p.y); e.preventDefault()} function move(e){ if(!drawing)return; const p=pos(e); ctx.lineWidth=4; ctx.lineCap='round'; ctx.strokeStyle='#111827'; ctx.lineTo(p.x,p.y); ctx.stroke(); e.preventDefault()} function end(){drawing=false}
['mousedown','touchstart'].forEach(ev=>canvas.addEventListener(ev,start)); ['mousemove','touchmove'].forEach(ev=>canvas.addEventListener(ev,move)); ['mouseup','mouseleave','touchend'].forEach(ev=>canvas.addEventListener(ev,end));

function memoBase(){
  memoCtx.clearRect(0,0,memoCanvas.width,memoCanvas.height);
  memoCtx.lineWidth=3; memoCtx.strokeStyle='#172033'; memoCtx.fillStyle='#172033';
  memoCtx.beginPath(); memoCtx.moveTo(70,450); memoCtx.lineTo(720,450); memoCtx.moveTo(70,450); memoCtx.lineTo(70,45); memoCtx.stroke();
  memoCtx.font='bold 18px system-ui'; memoCtx.fillText('Price / Cost',20,35); memoCtx.fillText('Quantity',610,490);
}
function mX(q){return 70+(q/100)*650} function mY(p){return 450-(p/100)*405}
function mCurve(fn, start=0, end=100, colour='#111827', width=4){
  memoCtx.beginPath();
  let drawing=false;
  for(let q=start;q<=end;q+=2){
    const val=fn(q);
    if(val<0 || val>100){ drawing=false; continue; }
    const px=mX(q), py=mY(val);
    if(!drawing){ memoCtx.moveTo(px,py); drawing=true; }
    else { memoCtx.lineTo(px,py); }
  }
  memoCtx.strokeStyle=colour; memoCtx.lineWidth=width; memoCtx.stroke();
}
function mText(txt,q,p,colour='#0f172a'){memoCtx.fillStyle=colour; memoCtx.font='bold 18px system-ui'; memoCtx.fillText(txt,mX(q),mY(p));}
function mDash(q,p,c){
  memoCtx.setLineDash([8,6]); memoCtx.strokeStyle='#64748b'; memoCtx.lineWidth=2;
  memoCtx.beginPath(); memoCtx.moveTo(mX(q),mY(0)); memoCtx.lineTo(mX(q),mY(Math.max(p,c))); memoCtx.moveTo(mX(0),mY(p)); memoCtx.lineTo(mX(q),mY(p)); memoCtx.moveTo(mX(0),mY(c)); memoCtx.lineTo(mX(q),mY(c)); memoCtx.stroke(); memoCtx.setLineDash([]);
}
function mRect(q,p,c,loss=false){
  memoCtx.fillStyle = loss ? 'rgba(239,68,68,.20)' : 'rgba(34,197,94,.22)';
  const top=Math.max(p,c), bottom=Math.min(p,c); memoCtx.fillRect(mX(0),mY(top),mX(q)-mX(0),mY(bottom)-mY(top));
}
function drawMemoAnswer(type){
  memoBase();
  if(type==='perfect_profit' || type==='perfect_loss'){
    const price = type==='perfect_profit' ? 62 : 36;
    const acShift = type==='perfect_profit' ? 25 : 54;
    const mc=q=>12+.018*q*q+.18*q;
    const ac=q=>acShift+.018*(q-44)*(q-44);
    let q=1, diff=999; for(let i=1;i<95;i+=.2){let d=Math.abs(price-mc(i)); if(d<diff){diff=d;q=i}}
    const c=ac(q); mRect(q,price,c,type==='perfect_loss');
    mCurve(mc,0,100,'#dc2626'); mCurve(ac,0,100,'#2563eb');
    memoCtx.strokeStyle='#16a34a'; memoCtx.lineWidth=4; memoCtx.beginPath(); memoCtx.moveTo(mX(0),mY(price)); memoCtx.lineTo(mX(100),mY(price)); memoCtx.stroke();
    mDash(q,price,c); mText('MC',72,mc(72)+8,'#dc2626'); mText('AC',72,ac(72)+6,'#2563eb'); mText('AR = MR = P',55,price+5,'#16a34a'); mText('Q',q+1,5); mText('P',2,price+3); mText('C',2,c+3);
    mText(type==='perfect_profit'?'Economic profit':'Economic loss',14,(price+c)/2+3,type==='perfect_loss'?'#b91c1c':'#15803d');
  }
  if(type==='monopoly_profit'){
    const d=q=>86-.72*q, mr=q=>86-1.44*q, mc=q=>12+.02*q*q+.12*q, ac=q=>30+.018*(q-44)*(q-44);
    let q=1,diff=999; for(let i=1;i<60;i+=.2){let z=Math.abs(mr(i)-mc(i)); if(z<diff){diff=z;q=i}}
    const p=d(q), c=ac(q); mRect(q,p,c,false); mCurve(d,0,100,'#16a34a'); mCurve(mr,0,60,'#7c3aed'); mCurve(mc,0,100,'#dc2626'); mCurve(ac,0,100,'#2563eb');
    mDash(q,p,c); mText('AR / D',82,d(82)+4,'#16a34a'); mText('MR',42,mr(42)-5,'#7c3aed'); mText('MC',70,mc(70)+8,'#dc2626'); mText('AC',74,ac(74)+5,'#2563eb'); mText('Q',q+1,5); mText('P',2,p+3); mText('C',2,c+3); mText('Economic profit',13,(p+c)/2+3,'#15803d');
  }
  if(type==='mono_comp_long'){
    const d=q=>76-.50*q, mr=q=>76-1.00*q, mc=q=>11+.012*q*q+.20*q, ac=q=>28+.010*(q-50)*(q-50);
    let q=1,diff=999; for(let i=1;i<70;i+=.2){let z=Math.abs(mr(i)-mc(i)); if(z<diff){diff=z;q=i}}
    const p=d(q), c=p; mCurve(d,0,100,'#16a34a'); mCurve(mr,0,70,'#7c3aed'); mCurve(mc,0,100,'#dc2626'); mCurve(ac,0,100,'#2563eb');
    mDash(q,p,c); mText('AR / D',78,d(78)+4,'#16a34a'); mText('MR',49,mr(49)-5,'#7c3aed'); mText('MC',72,mc(72)+8,'#dc2626'); mText('AC',75,ac(75)+5,'#2563eb'); mText('Q',q+1,5); mText('P = AC',2,p+3); mText('Normal profit only',15,p+9,'#b45309');
  }
}

$('#clearCanvas').onclick=()=>{canvasBase();};
$('#newDrawTask').onclick=()=>{currentTask=drawTasks[Math.floor(Math.random()*drawTasks.length)]; $('#drawPrompt').textContent=currentTask.prompt; $('#drawChecklist').innerHTML=currentTask.checks.map(c=>`<label class="check"><input type="checkbox"> <span>${c}</span></label>`).join(''); $('#drawMemo').classList.add('hidden'); $('#drawMemo').textContent=currentTask.memo; $('#memoGraphWrap').classList.add('hidden'); canvasBase(); memoBase();};
$('#revealDrawMemo').onclick=()=>{ if(!currentTask){currentTask=drawTasks[0]; $('#drawPrompt').textContent=currentTask.prompt; $('#drawChecklist').innerHTML=currentTask.checks.map(c=>`<label class="check"><input type="checkbox"> <span>${c}</span></label>`).join(''); $('#drawMemo').textContent=currentTask.memo;} $('#drawMemo').classList.remove('hidden'); $('#memoGraphWrap').classList.remove('hidden'); drawMemoAnswer(currentTask.type); };

applyMode(); makeQuiz(); canvasBase(); memoBase();
