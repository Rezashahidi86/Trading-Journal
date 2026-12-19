import React,{useMemo,useState} from 'react';
import {Calculator,Target,Info,TrendingUp,ShieldCheck} from 'lucide-react';

const fmt=n=>Number.isFinite(Number(n))?Number(n).toLocaleString('en-US',{maximumFractionDigits:4}):'—';
const closed=t=>t.status==='closed'&&t.result!=='open';
const Panel=({title,sub,icon:Icon,children})=><section className="panel min-w-0 p-5"><div className="mb-5 flex items-start gap-3"><div className="rounded-xl bg-orange-500/10 p-2.5 text-orange-400"><Icon size={19}/></div><div><h3 className="font-bold">{title}</h3><p className="mt-1 text-xs leading-5 text-zinc-500">{sub}</p></div></div>{children}</section>;
const Field=({label,value,onChange,step='any'})=><label className="block space-y-2"><span className="text-xs font-semibold text-zinc-400">{label}</span><input className="field" type="number" min="0" step={step} value={value} onChange={e=>onChange(e.target.value)}/></label>;

export default function TradingTools({trades=[],setups=[]}){
 const [balance,setBalance]=useState('1000'),[risk,setRisk]=useState('1'),[leverage,setLeverage]=useState('10'),[entry,setEntry]=useState('1.0850'),[stop,setStop]=useState('1.0800'),[direction,setDirection]=useState('long'),[maintenanceRate,setMaintenanceRate]=useState('0.5'),[profitTreatment,setProfitTreatment]=useState('keep'),[profitToMargin,setProfitToMargin]=useState('0');
 const confirmations=useMemo(()=>setups.filter(s=>s.category==='confirmation'&&s.active!==false),[setups]);
 const entryPrice=Number(entry),stopPrice=Number(stop),lev=Number(leverage);
 const distance=Math.abs(entryPrice-stopPrice);
 const stopPercent=entryPrice>0?distance/entryPrice*100:0;
 const riskCash=Number(balance)*Number(risk)/100;
 const marginRequired=stopPercent>0&&lev>0?riskCash/(lev*(stopPercent/100)):0;
 const notionalSize=marginRequired*lev;
 const stopSideValid=direction==='long'?stopPrice<entryPrice:stopPrice>entryPrice;
 const valid=[balance,risk,leverage,entry,stop].every(x=>x!==''&&Number.isFinite(Number(x)))&&Number(balance)>0&&Number(risk)>0&&Number(risk)<=100&&lev>0&&entryPrice>0&&stopPrice>0&&distance>0&&stopSideValid&&Number(maintenanceRate)>=0&&Number(maintenanceRate)<100&&Number(profitToMargin)>=0&&Number(profitToMargin)<=100;
 const targetPlan=[{rr:2,close:35},{rr:5,close:40},{rr:10,close:20}];
 let priorMargin=marginRequired,priorRR=0,cumulativeClosed=0,cumulativeProfit=0,cumulativeMargin=0;
 const targets=targetPlan.map((x,index)=>{
  const deltaRR=x.rr-priorRR;
  const stageLeverage=index===0?lev:(priorMargin>0&&stopPercent>0?(riskCash*2)/(priorMargin*(deltaRR*stopPercent/100)):0);
  const stageNotional=index===0?notionalSize:priorMargin*stageLeverage;
  const fullStageProfit=stageNotional*(deltaRR*stopPercent/100);
  const closeFraction=x.close/100;
  const trancheMargin=priorMargin*closeFraction;
  const trancheProfit=fullStageProfit*closeFraction;
  const trancheTotal=trancheMargin+trancheProfit;
  const remainingMargin=priorMargin-trancheMargin;
  const remainingFraction=marginRequired>0?remainingMargin/marginRequired:0;
  const remainingNotional=stageNotional*(1-closeFraction);
  const targetPrice=entryPrice+(direction==='long'?1:-1)*distance*x.rr;
  const cumulativeClose=cumulativeClosed+(1-cumulativeClosed)*closeFraction;
  cumulativeMargin+=trancheMargin;cumulativeProfit+=trancheProfit;
  const cumulativeTotal=cumulativeMargin+cumulativeProfit;
  const remainingMarkNotional=remainingNotional*(targetPrice/entryPrice);
  const isolatedMargin=remainingMargin,maintenance=Number(maintenanceRate)/100;
  const liquidationRatio=remainingNotional>0?isolatedMargin/remainingNotional:0;
  const liquidationPrice=direction==='long'?entryPrice*(1-liquidationRatio+maintenance):entryPrice*(1+liquidationRatio-maintenance);
  const liquidationDistance=targetPrice>0?(direction==='long'?(targetPrice-liquidationPrice)/targetPrice*100:(liquidationPrice-targetPrice)/targetPrice*100):0;
  const remainingStopLoss=riskCash*remainingFraction;
  const floatingProfit=fullStageProfit*(1-closeFraction),totalProfitAtTarget=cumulativeProfit+floatingProfit;
  const netIfStop=cumulativeProfit-remainingStopLoss;
  const accountEquity=Number(balance)+(profitTreatment==='keep'?cumulativeProfit:0);
  const effectiveAccountLeverage=accountEquity>0?remainingMarkNotional/accountEquity:0;
  const effectiveIsolatedLeverage=isolatedMargin>0?remainingMarkNotional/isolatedMargin:0;
  const result={...x,targetPrice,targetDistancePercent:stopPercent*x.rr,trancheMargin,trancheProfit,trancheTotal,cumulativeClose:cumulativeClose*100,cumulativeMargin,cumulativeProfit,cumulativeTotal,remainingFraction,remainingNotional,remainingMarkNotional,remainingMargin,addedMargin:0,isolatedMargin,liquidationPrice,liquidationDistance,remainingStopLoss,floatingProfit,totalProfitAtTarget,netIfStop,effectiveAccountLeverage,effectiveIsolatedLeverage,accountEquity,stageLeverage,stageNotional,fullStageProfit,deltaRR};
  priorMargin=remainingMargin;priorRR=x.rr;cumulativeClosed=cumulativeClose;return result;
 });
 const data=useMemo(()=>trades.filter(closed).map(t=>{const selected=Array.isArray(t.confirmations)?t.confirmations:[];const total=confirmations.length;return {...t,score:total?selected.filter(x=>confirmations.some(c=>c.name===x)).length/total*100:null}}),[trades,confirmations]);
 const buckets=useMemo(()=>[{label:'۰ تا ۲۵٪',min:0,max:25},{label:'۲۵ تا ۵۰٪',min:25,max:50},{label:'۵۰ تا ۷۵٪',min:50,max:75},{label:'۷۵ تا ۱۰۰٪',min:75,max:100.0001}].map(g=>{const rows=data.filter(t=>t.score!==null&&t.score>=g.min&&t.score<g.max);const wins=rows.filter(t=>t.result==='win').length;const net=rows.reduce((s,t)=>s+Number(t.realizedR||0),0);return {...g,count:rows.length,rate:rows.length?wins/rows.length*100:0,net}}),[data]);
 const byStrategy=useMemo(()=>{const map=new Map();for(const t of data){const k=t.strategy||'بدون استراتژی';const x=map.get(k)||{name:k,count:0,net:0,wins:0};x.count++;x.net+=Number(t.realizedR||0);if(t.result==='win')x.wins++;map.set(k,x)}return [...map.values()].map(x=>({...x,rate:x.count?x.wins/x.count*100:0})).sort((a,b)=>b.net-a.net)},[data]);
 return <div className="space-y-5">
  <div><div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-widest text-orange-400"><span className="h-px w-6 bg-orange-500"/>TRADING TOOLKIT</div><h2 className="text-2xl font-black">ابزارهای معاملاتی</h2><p className="mt-1 text-xs text-zinc-500">محاسبه حجم پوزیشن، فاصله اهداف و برداشت پله‌ای سود؛ بدون سیگنال‌دهی.</p></div>
  <Panel title="محاسبه‌گر پوزیشن و سیو سود پله‌ای" sub="حجم پوزیشن با فرمول قبلی محاسبه می‌شود؛ سپس قیمت هدف‌ها و مبلغ قابل برداشت در هر مرحله نمایش داده می‌شود." icon={Calculator}>
   <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
    <Field label="موجودی حساب" value={balance} onChange={setBalance}/>
    <Field label="ریسک هر معامله (%)" value={risk} onChange={setRisk} step="0.1"/>
    <Field label="لوریج" value={leverage} onChange={setLeverage} step="1"/>
    <Field label="قیمت ورود" value={entry} onChange={setEntry}/>
    <Field label="قیمت حد ضرر" value={stop} onChange={setStop}/>
    <Field label="نرخ مارجین نگهداری (٪)" value={maintenanceRate} onChange={setMaintenanceRate} step="0.1"/>
    <label className="block space-y-2"><span className="text-xs font-semibold text-zinc-400">جهت معامله</span><select className="field" value={direction} onChange={e=>setDirection(e.target.value)}><option value="long">لانگ (Buy)</option><option value="short">شورت (Sell)</option></select></label>
    <label className="block space-y-2"><span className="text-xs font-semibold text-zinc-400">سود سیو‌شده را چه می‌کنی؟</span><select className="field" value={profitTreatment} onChange={e=>setProfitTreatment(e.target.value)}><option value="keep">داخل حساب نگه می‌دارم</option><option value="withdraw">از حساب برداشت می‌کنم</option></select></label>
    <Field label="درصد سودی که به مارجین باقی‌مانده اضافه می‌کنی" value={profitToMargin} onChange={setProfitToMargin} step="1"/>
   </div>
   <div className="mt-4 rounded-xl border border-orange-500/15 bg-orange-500/[.04] p-3 text-[11px] leading-6 text-zinc-400"><Info className="mb-1 inline text-orange-400" size={14}/> درصد فاصله استاپ خودکار محاسبه می‌شود. برای لانگ، استاپ باید پایین‌تر از ورود باشد؛ برای شورت، بالاتر از ورود.</div>
   <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    <div className="rounded-xl border border-white/[.06] bg-white/[.025] p-4"><div className="text-xs text-zinc-500">مبلغ ریسک</div><div className="mt-2 text-2xl font-black text-orange-300" dir="ltr">{valid?fmt(riskCash):'—'}</div></div>
    <div className="rounded-xl border border-white/[.06] bg-white/[.025] p-4"><div className="text-xs text-zinc-500">فاصله استاپ</div><div className="mt-2 text-2xl font-black" dir="ltr">{valid?fmt(stopPercent)+'%':'—'}</div></div>
    <div className="rounded-xl border border-orange-500/20 bg-orange-500/[.06] p-4"><div className="text-xs text-orange-300">مارجین موردنیاز</div><div className="mt-2 text-2xl font-black text-orange-300" dir="ltr">{valid?fmt(marginRequired):'—'}</div></div>
    <div className="rounded-xl border border-white/[.06] bg-white/[.025] p-4"><div className="text-xs text-zinc-500">سایز اسمی پوزیشن</div><div className="mt-2 text-2xl font-black" dir="ltr">{valid?fmt(notionalSize):'—'}</div></div>
   </div>
   <div className="mt-4 grid gap-3 sm:grid-cols-2">
    <div className="rounded-xl border border-red-500/20 bg-red-500/[.045] p-4"><div className="text-xs text-red-300">زیان در صورت برخورد به استاپ</div><div className="mt-2 text-2xl font-black text-red-400" dir="ltr">{valid?'−'+fmt(riskCash):'—'}</div></div>
    <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[.045] p-4"><div className="text-xs text-emerald-300">سود کل در صورت رسیدن به RR2</div><div className="mt-2 text-2xl font-black text-emerald-400" dir="ltr">{valid?'+'+fmt(riskCash*2):'—'}</div></div>
   </div>
   <div className="mt-6">
    <div className="mb-3"><h4 className="text-sm font-bold">نقشه اهداف و برداشت سود</h4><p className="mt-1 text-[10px] leading-5 text-zinc-500">در هر هدف، درصد تعیین‌شده از پوزیشنِ باقی‌مانده بسته می‌شود. مارجین آزادشده و سود تحقق‌یافته همان بخش با هم برداشت می‌شوند؛ لوریج مرحله بعد محاسبه می‌شود تا سود حرکت بعدیِ پوزیشن باقی‌مانده برابر ۲R باشد. محاسبات قبل از کارمزد، سواپ و اسلیپیج هستند.</p></div>
    <div className="space-y-3">
     {targets.map(t=><div key={t.rr} className="rounded-xl border border-white/[.07] bg-white/[.02] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><div className="font-bold text-orange-300">هدف RR {t.rr}</div><div className="text-xs text-zinc-400">بستن {t.close}٪ پوزیشن اولیه · مجموع بسته‌شده {t.cumulativeClose}٪</div></div>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
       <div className="flex min-w-0 flex-col items-start rounded-lg border border-white/[.05] bg-black/10 p-3"><span className="block text-[10px] text-zinc-500">قیمت هدف</span><strong className="mt-2 block text-lg font-bold" dir="ltr">{valid?fmt(t.targetPrice):'—'}</strong><span className="mt-1 block text-[10px] text-zinc-600">فاصله از ورود: {valid?fmt(t.targetDistancePercent)+'%':'—'}</span></div>
       <div className="flex min-w-0 flex-col items-start rounded-lg border border-white/[.05] bg-black/10 p-3"><span className="block text-[10px] text-zinc-500">سود این مرحله</span><strong className="mt-2 block text-lg font-bold text-emerald-400" dir="ltr">{valid?'+'+fmt(t.trancheProfit):'—'}</strong></div>
       <div className="flex min-w-0 flex-col items-start rounded-lg border border-white/[.05] bg-black/10 p-3"><span className="block text-[10px] text-zinc-500">مارجین آزادشده</span><strong className="mt-2 block text-lg font-bold" dir="ltr">{valid?fmt(t.trancheMargin):'—'}</strong></div>
       <div className="flex min-w-0 flex-col items-start rounded-lg border border-white/[.05] bg-black/10 p-3"><span className="block text-[10px] text-zinc-500">مبلغ قابل برداشت این مرحله</span><strong className="mt-2 block text-lg font-black text-orange-300" dir="ltr">{valid?fmt(t.trancheTotal):'—'}</strong></div>
      </div>
      <div className="mt-3 border-t border-white/[.06] pt-3 text-[11px] text-zinc-500">تا این هدف در مجموع: سود <b className="text-emerald-400" dir="ltr">{valid?'+'+fmt(t.cumulativeProfit):'—'}</b> · مارجین آزادشده <b dir="ltr">{valid?fmt(t.cumulativeMargin):'—'}</b> · مجموع قابل برداشت <b className="text-orange-300" dir="ltr">{valid?fmt(t.cumulativeTotal):'—'}</b></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
       <div className="rounded-lg border border-white/[.06] bg-black/10 p-3"><div className="text-[10px] text-zinc-500">حجم باقی‌مانده</div><strong className="mt-2 block text-base" dir="ltr">{valid?fmt(t.remainingNotional):'—'}</strong><span className="mt-1 block text-[10px] text-zinc-600">{valid?fmt(t.remainingFraction*100)+'٪ از حجم اولیه':'—'}</span></div>
       <div className="rounded-lg border border-white/[.06] bg-black/10 p-3"><div className="text-[10px] text-zinc-500">لوریج مؤثر نسبت به موجودی حساب</div><strong className="mt-2 block text-base text-orange-300" dir="ltr">{valid?fmt(t.effectiveAccountLeverage)+'x':'—'}</strong><span className="mt-1 block text-[10px] text-zinc-600">لوریج محاسباتی مرحله بعد: {valid?fmt(t.stageLeverage)+'x':'—'}</span></div>
       <div className="rounded-lg border border-white/[.06] bg-black/10 p-3"><div className="text-[10px] text-zinc-500">لوریج مؤثر روی مارجین باقی‌مانده</div><strong className="mt-2 block text-base" dir="ltr">{valid?fmt(t.effectiveIsolatedLeverage)+'x':'—'}</strong></div>
       <div className="rounded-lg border border-emerald-500/15 bg-emerald-500/[.035] p-3"><div className="text-[10px] text-emerald-300">سود شناور بخش باز تا این هدف</div><strong className="mt-2 block text-base text-emerald-400" dir="ltr">{valid?'+'+fmt(t.floatingProfit):'—'}</strong></div>
       <div className="rounded-lg border border-emerald-500/15 bg-emerald-500/[.035] p-3"><div className="text-[10px] text-emerald-300">سود قطعی + شناور در این هدف</div><strong className="mt-2 block text-base text-emerald-400" dir="ltr">{valid?'+'+fmt(t.totalProfitAtTarget):'—'}</strong></div>
       <div className="rounded-lg border border-red-500/15 bg-red-500/[.035] p-3"><div className="text-[10px] text-red-300">ضرر باقی‌مانده تا استاپ اولیه</div><strong className="mt-2 block text-base text-red-400" dir="ltr">{valid?'−'+fmt(t.remainingStopLoss):'—'}</strong></div>
       <div className="rounded-lg border border-white/[.06] bg-black/10 p-3"><div className="text-[10px] text-zinc-500">نتیجه خالص اگر باقی‌مانده به استاپ بخورد</div><strong className={'mt-2 block text-base '+(t.netIfStop>=0?'text-emerald-400':'text-red-400')} dir="ltr">{valid?(t.netIfStop>0?'+':'')+fmt(t.netIfStop):'—'}</strong><span className="mt-1 block text-[10px] text-zinc-600">سودهای قبلی سیو‌شده منهای ضرر بخش باز</span></div>
       <div className="rounded-lg border border-amber-500/15 bg-amber-500/[.035] p-3"><div className="text-[10px] text-amber-300">قیمت لیکویید تقریبی</div><strong className="mt-2 block text-base text-amber-300" dir="ltr">{valid&&t.liquidationPrice>0?fmt(t.liquidationPrice):'محاسبه‌پذیر نیست'}</strong><span className="mt-1 block text-[10px] text-zinc-600">فاصله از قیمت هدف: {valid&&t.liquidationPrice>0?fmt(t.liquidationDistance)+'٪':'—'}</span></div>
      </div>
      <div className="mt-3 rounded-lg border border-white/[.05] bg-white/[.015] p-3 text-[10px] leading-5 text-zinc-500">مارجین باقی‌مانده: <b dir="ltr">{valid?fmt(t.remainingMargin):'—'}</b> · لوریج محاسباتی این مرحله: <b dir="ltr">{valid?fmt(t.stageLeverage)+'x':'—'}</b> · حجم اسمی این مرحله: <b dir="ltr">{valid?fmt(t.stageNotional):'—'}</b></div>
     </div>)}
    </div>
    <div className="mt-3 text-[10px] leading-5 text-zinc-600">درصدهای ۳۵٪، ۴۰٪ و ۲۰٪ به‌ترتیب از حجمِ باقی‌مانده در هر مرحله بسته می‌شوند. پس از هر برداشت، مارجین باقی‌مانده مبنای محاسبه لوریج و حجم مرحله بعد قرار می‌گیرد. لوریج مؤثر حساب با سودهای نگه‌داشته‌شده یا برداشت‌شده فرق می‌کند؛ لوریج تنظیم‌شده صرافی با بستن بخشی از پوزیشن عوض نمی‌شود. لیکوییدیشن با مدل ساده قرارداد خطی و مارجین ایزوله، بر اساس نرخ نگهداری واردشده تخمین زده می‌شود؛ کارمزد، funding، tier مارجین، حالت کراس و قوانین بروکر می‌توانند قیمت واقعی را تغییر دهند. مبلغ‌ها با فرض حساب دلاری و قبل از هزینه‌ها هستند.</div>
   </div>
  </Panel>
  <Panel title="Setup Score و کیفیت تأییدیه‌ها" sub="امتیاز هر معامله از نسبت تأییدیه‌های انتخاب‌شده به کل تأییدیه‌های فعال فعلی محاسبه می‌شود." icon={Target}>
   {confirmations.length?<><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div className="text-xs text-zinc-500">{confirmations.length} تأییدیه فعال در پلن فعلی</div><div className="text-xs text-zinc-500">{data.filter(t=>t.score!==null).length} معامله دارای امتیاز</div></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{buckets.map(b=><div key={b.label} className="rounded-xl border border-white/[.06] bg-white/[.02] p-4"><div className="text-xs text-zinc-400">{b.label}</div><div className="mt-2 text-2xl font-black">{b.count}</div><div className="mt-2 text-[10px] text-zinc-500">نرخ برد: {b.rate.toFixed(1)}٪</div><div className={'mt-1 text-xs font-bold '+(b.net>=0?'text-emerald-400':'text-red-400')} dir="ltr">{b.net>0?'+':''}{b.net.toFixed(2)}R</div></div>)}</div></>:<div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-zinc-500">برای فعال شدن امتیاز ستاپ، از بخش «مدیریت پلن‌ها» حداقل یک تأییدیه تعریف کن.</div>}
   <div className="mt-4 rounded-xl border border-white/[.05] bg-white/[.02] p-3 text-[11px] leading-6 text-zinc-500"><ShieldCheck className="mb-1 inline text-orange-400" size={14}/> این امتیاز فقط تعداد چک‌های تأییدشده را می‌سنجد و کیفیت یا وزن واقعی آن‌ها را تضمین نمی‌کند. برای مقایسه آماری، از تعداد نمونه کافی استفاده کن.</div>
  </Panel>
  <Panel title="مقایسه استراتژی‌ها" sub="خلاصه عملکرد استراتژی‌ها بر اساس معاملات بسته‌شده و خالص R." icon={TrendingUp}>
   {byStrategy.length?<div className="overflow-x-auto"><table className="w-full min-w-[560px] text-right text-xs"><thead className="text-zinc-500"><tr className="border-b border-white/[.07]"><th className="py-3">استراتژی</th><th>تعداد</th><th>نرخ برد</th><th>خالص R</th></tr></thead><tbody>{byStrategy.map(s=><tr key={s.name} className="border-b border-white/[.04]"><td className="py-3 font-semibold">{s.name}</td><td>{s.count}</td><td>{s.rate.toFixed(1)}٪</td><td className={s.net>=0?'text-emerald-400':'text-red-400'} dir="ltr">{s.net>0?'+':''}{s.net.toFixed(2)}R</td></tr>)}</tbody></table></div>:<p className="py-8 text-center text-xs text-zinc-600">برای مقایسه، معامله بسته‌شده ثبت کن.</p>}
  </Panel>
 </div>;
}
