import React,{useMemo,useState} from 'react';
import {Calculator,Target,Info,TrendingUp,ShieldCheck} from 'lucide-react';

const fmt=n=>Number.isFinite(Number(n))?Number(n).toLocaleString('en-US',{maximumFractionDigits:4}):'—';
const closed=t=>t.status==='closed'&&t.result!=='open';
const Panel=({title,sub,icon:Icon,children})=><section className="panel min-w-0 p-5"><div className="mb-5 flex items-start gap-3"><div className="rounded-xl bg-orange-500/10 p-2.5 text-orange-400"><Icon size={19}/></div><div><h3 className="font-bold">{title}</h3><p className="mt-1 text-xs leading-5 text-zinc-500">{sub}</p></div></div>{children}</section>;
const Field=({label,value,onChange,step='any',placeholder})=><label className="block space-y-2"><span className="text-xs font-semibold text-zinc-400">{label}</span><input className="field" type="number" min="0" step={step} value={value} placeholder={placeholder} onChange={e=>onChange(e.target.value)}/></label>;
export default function TradingTools({trades=[],setups=[]}){
 const [balance,setBalance]=useState('1000'),[risk,setRisk]=useState('1'),[leverage,setLeverage]=useState('10'),[entry,setEntry]=useState('1.0850'),[stop,setStop]=useState('1.0800');
 const [symbol,setSymbol]=useState('EURUSD');
 const confirmations=useMemo(()=>setups.filter(s=>s.category==='confirmation'&&s.active!==false),[setups]);
 const distance=Math.abs(Number(entry)-Number(stop));
 const stopPercent=Number(entry)>0?distance/Number(entry)*100:0;
 const riskCash=Number(balance)*Number(risk)/100;
 const positionSize=stopPercent>0&&Number(leverage)>0?riskCash/(Number(leverage)*(stopPercent/100)):0;
 const valid=[balance,risk,leverage,entry,stop].every(x=>x!==''&&Number.isFinite(Number(x)))&&Number(balance)>0&&Number(risk)>0&&Number(risk)<=100&&Number(leverage)>0&&Number(entry)>0&&Number(stop)>0&&distance>0;
 const data=useMemo(()=>trades.filter(closed).map(t=>{const selected=Array.isArray(t.confirmations)?t.confirmations:[];const total=confirmations.length;return {...t,score:total?selected.filter(x=>confirmations.some(c=>c.name===x)).length/total*100:null}}),[trades,confirmations]);
 const buckets=useMemo(()=>{const groups=[{label:'۰ تا ۲۵٪',min:0,max:25},{label:'۲۵ تا ۵۰٪',min:25,max:50},{label:'۵۰ تا ۷۵٪',min:50,max:75},{label:'۷۵ تا ۱۰۰٪',min:75,max:100.0001}];return groups.map(g=>{const rows=data.filter(t=>t.score!==null&&t.score>=g.min&&(t.score<g.max||g.max>100));const wins=rows.filter(t=>t.result==='win').length;return {...g,count:rows.length,rate:rows.length?wins/rows.length*100:0,net:rows.reduce((s,t)=>s+Number(t.realizedR||0),0),avg:rows.length?rows.reduce((s,t)=>s+Number(t.realizedR||0),0)/rows.length:0}})},[data]);
 const byStrategy=useMemo(()=>{const map=new Map();for(const t of data){const k=t.strategy||'بدون استراتژی';const x=map.get(k)||{name:k,count:0,score:0,scored:0,net:0,wins:0};x.count++;x.net+=Number(t.realizedR||0);if(t.result==='win')x.wins++;if(t.score!==null){x.score+=t.score;x.scored++}map.set(k,x)}return [...map.values()].map(x=>({...x,rate:x.count?x.wins/x.count*100:0,avgScore:x.scored?x.score/x.scored:null})).sort((a,b)=>b.net-a.net)},[data]);
 return <div className="space-y-5">
  <div><div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-widest text-orange-400"><span className="h-px w-6 bg-orange-500"/>TRADING TOOLKIT</div><h2 className="text-2xl font-black">ابزارهای معاملاتی</h2><p className="mt-1 text-xs text-zinc-500">محاسبه حجم با مشخصات نماد خودت و بررسی کیفیت ستاپ‌ها؛ بدون سیگنال‌دهی.</p></div>
  <Panel title="محاسبه‌گر حجم پوزیشن" sub="طبق فرمول مدیریت سرمایه‌ای که دادی، با موجودی، درصد ریسک، لوریج و درصد فاصله ورود تا استاپ، سایز پوزیشن را محاسبه می‌کند." icon={Calculator}>
   <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
    <label className="block space-y-2"><span className="text-xs font-semibold text-zinc-400">نماد / ابزار</span><input className="field" value={symbol} onChange={e=>setSymbol(e.target.value)} placeholder="EURUSD / XAUUSD"/></label>
    <Field label="موجودی حساب" value={balance} onChange={setBalance}/>
    <Field label="ریسک هر معامله (%)" value={risk} onChange={setRisk} step="0.1"/>
    <Field label="قیمت ورود" value={entry} onChange={setEntry}/>
    <Field label="قیمت حد ضرر" value={stop} onChange={setStop}/>
    <Field label="لوریج" value={leverage} onChange={setLeverage} step="1"/>
   </div>
   <div className="mt-4 rounded-xl border border-orange-500/15 bg-orange-500/[.04] p-3 text-[11px] leading-6 text-zinc-400"><Info className="mb-1 inline text-orange-400" size={14}/> درصد استاپ به‌صورت خودکار از اختلاف قیمت ورود و حد ضرر نسبت به قیمت ورود محاسبه می‌شود. جهت معامله مهم نیست؛ فاصله مطلق قیمت‌ها استفاده می‌شود.</div>
   <div className="mt-5 grid gap-3 sm:grid-cols-3">
    <div className="rounded-xl border border-white/[.06] bg-white/[.025] p-4"><div className="text-xs text-zinc-500">مبلغ ریسک</div><div className="mt-2 text-2xl font-black text-orange-300" dir="ltr">{valid?fmt(riskCash):'—'}</div></div>
    <div className="rounded-xl border border-white/[.06] bg-white/[.025] p-4"><div className="text-xs text-zinc-500">درصد استاپ لاس</div><div className="mt-2 text-2xl font-black" dir="ltr">{valid?fmt(stopPercent)+'%':'—'}</div></div>
    <div className="rounded-xl border border-orange-500/20 bg-orange-500/[.06] p-4"><div className="text-xs text-orange-300">سایز پوزیشن</div><div className="mt-2 text-2xl font-black text-orange-300" dir="ltr">{valid?fmt(positionSize):'—'}</div></div>
   </div>
   <div className="mt-4">
    <h4 className="mb-3 text-sm font-bold">نتیجه احتمالی معامله با این حجم</h4>
    <div className="grid gap-3 sm:grid-cols-2">
     <div className="rounded-xl border border-red-500/20 bg-red-500/[.045] p-4">
      <div className="text-xs text-red-300">اگر حد ضرر فعال شود</div>
      <div className="mt-2 text-2xl font-black text-red-400" dir="ltr">{valid?'−
   {!valid&&<p className="mt-3 text-xs text-red-400">مقادیر را بررسی کن؛ موجودی، ریسک، لوریج، ورود و استاپ باید معتبر و مثبت باشند و ورود و حد ضرر نباید برابر باشند.</p>}
   <p className="mt-3 text-[10px] leading-5 text-zinc-600">فرمول مورد استفاده: (کل سرمایه × ریسک به‌صورت اعشاری) ÷ (لوریج × درصد استاپ به‌صورت اعشاری) = سایز پوزیشن. درصد استاپ = |قیمت ورود − قیمت استاپ| ÷ قیمت ورود. تبدیل سایز خروجی به لات یا واحد قرارداد به مشخصات نماد و بروکر وابسته است.</p>
  </Panel>
  <Panel title="Setup Score و کیفیت تأییدیه‌ها" sub="امتیاز هر معامله از نسبت تأییدیه‌های انتخاب‌شده به کل تأییدیه‌های فعال فعلی محاسبه می‌شود؛ تغییر فهرست تأییدیه‌ها می‌تواند امتیاز معاملات قدیمی را تغییر دهد." icon={Target}>
   {confirmations.length?<><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div className="text-xs text-zinc-500">{confirmations.length} تأییدیه فعال در پلن فعلی</div><div className="text-xs text-zinc-500">{data.filter(t=>t.score!==null).length} معامله دارای امتیاز</div></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{buckets.map(b=><div key={b.label} className="rounded-xl border border-white/[.06] bg-white/[.02] p-4"><div className="text-xs text-zinc-400">{b.label}</div><div className="mt-2 text-2xl font-black">{b.count}</div><div className="mt-2 text-[10px] text-zinc-500">نرخ برد: {b.rate.toFixed(1)}٪</div><div className={'mt-1 text-xs font-bold '+(b.net>=0?'text-emerald-400':'text-red-400')} dir="ltr">{b.net>0?'+':''}{b.net.toFixed(2)}R</div></div>)}</div><div className="mt-5 space-y-3">{byStrategy.map(s=><div key={s.name} className="rounded-xl border border-white/[.05] p-3"><div className="flex flex-wrap items-center justify-between gap-2"><b className="text-sm">{s.name}</b><span className={s.net>=0?'text-emerald-400':'text-red-400'} dir="ltr">{s.net>0?'+':''}{s.net.toFixed(2)}R</span></div><div className="mt-2 grid grid-cols-3 gap-2 text-[10px] text-zinc-500"><span>{s.count} معامله</span><span>برد {s.rate.toFixed(1)}٪</span><span>میانگین امتیاز {s.avgScore===null?'—':s.avgScore.toFixed(1)+'٪'}</span></div></div>)}</div></>:<div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-zinc-500">برای فعال شدن امتیاز ستاپ، از بخش «مدیریت پلن‌ها» حداقل یک تأییدیه تعریف کن.</div>}
   <div className="mt-4 rounded-xl border border-white/[.05] bg-white/[.02] p-3 text-[11px] leading-6 text-zinc-500"><ShieldCheck className="mb-1 inline text-orange-400" size={14}/> این امتیاز فقط تعداد چک‌های تأییدشده را می‌سنجد و کیفیت یا وزن واقعی آن‌ها را تضمین نمی‌کند. برای مقایسه آماری، از تعداد نمونه کافی استفاده کن؛ یک یا دو معامله نتیجه قابل اتکایی نمی‌دهد.</div>
  </Panel>
  <Panel title="مقایسه استراتژی‌ها" sub="خلاصه عملکرد استراتژی‌ها بر اساس معاملات بسته‌شده و خالص R." icon={TrendingUp}>
   {byStrategy.length?<div className="overflow-x-auto"><table className="w-full min-w-[560px] text-right text-xs"><thead className="text-zinc-500"><tr className="border-b border-white/[.07]"><th className="py-3">استراتژی</th><th>تعداد</th><th>نرخ برد</th><th>میانگین امتیاز</th><th>خالص R</th></tr></thead><tbody>{byStrategy.map(s=><tr key={s.name} className="border-b border-white/[.04]"><td className="py-3 font-semibold">{s.name}</td><td>{s.count}</td><td>{s.rate.toFixed(1)}٪</td><td>{s.avgScore===null?'—':s.avgScore.toFixed(1)+'٪'}</td><td className={s.net>=0?'text-emerald-400':'text-red-400'} dir="ltr">{s.net>0?'+':''}{s.net.toFixed(2)}R</td></tr>)}</tbody></table></div>:<p className="py-8 text-center text-xs text-zinc-600">برای مقایسه، معامله بسته‌شده ثبت کن.</p>}
  </Panel>
 </div>
}
+fmt(riskCash):'—'}</div>
      <div className="mt-1 text-[10px] text-zinc-500">زیان برآوردی برابر با مبلغ ریسک انتخاب‌شده</div>
     </div>
     <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[.045] p-4">
      <div className="text-xs text-emerald-300">اگر نسبت ریسک به ریوارد ۱ به ۲ بگیری</div>
      <div className="mt-2 text-2xl font-black text-emerald-400" dir="ltr">{valid?'+
   {!valid&&<p className="mt-3 text-xs text-red-400">مقادیر را بررسی کن؛ موجودی، ریسک، لوریج، ورود و استاپ باید معتبر و مثبت باشند و ورود و حد ضرر نباید برابر باشند.</p>}
   <p className="mt-3 text-[10px] leading-5 text-zinc-600">فرمول مورد استفاده: (کل سرمایه × ریسک به‌صورت اعشاری) ÷ (لوریج × درصد استاپ به‌صورت اعشاری) = سایز پوزیشن. درصد استاپ = |قیمت ورود − قیمت استاپ| ÷ قیمت ورود. تبدیل سایز خروجی به لات یا واحد قرارداد به مشخصات نماد و بروکر وابسته است.</p>
  </Panel>
  <Panel title="Setup Score و کیفیت تأییدیه‌ها" sub="امتیاز هر معامله از نسبت تأییدیه‌های انتخاب‌شده به کل تأییدیه‌های فعال فعلی محاسبه می‌شود؛ تغییر فهرست تأییدیه‌ها می‌تواند امتیاز معاملات قدیمی را تغییر دهد." icon={Target}>
   {confirmations.length?<><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div className="text-xs text-zinc-500">{confirmations.length} تأییدیه فعال در پلن فعلی</div><div className="text-xs text-zinc-500">{data.filter(t=>t.score!==null).length} معامله دارای امتیاز</div></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{buckets.map(b=><div key={b.label} className="rounded-xl border border-white/[.06] bg-white/[.02] p-4"><div className="text-xs text-zinc-400">{b.label}</div><div className="mt-2 text-2xl font-black">{b.count}</div><div className="mt-2 text-[10px] text-zinc-500">نرخ برد: {b.rate.toFixed(1)}٪</div><div className={'mt-1 text-xs font-bold '+(b.net>=0?'text-emerald-400':'text-red-400')} dir="ltr">{b.net>0?'+':''}{b.net.toFixed(2)}R</div></div>)}</div><div className="mt-5 space-y-3">{byStrategy.map(s=><div key={s.name} className="rounded-xl border border-white/[.05] p-3"><div className="flex flex-wrap items-center justify-between gap-2"><b className="text-sm">{s.name}</b><span className={s.net>=0?'text-emerald-400':'text-red-400'} dir="ltr">{s.net>0?'+':''}{s.net.toFixed(2)}R</span></div><div className="mt-2 grid grid-cols-3 gap-2 text-[10px] text-zinc-500"><span>{s.count} معامله</span><span>برد {s.rate.toFixed(1)}٪</span><span>میانگین امتیاز {s.avgScore===null?'—':s.avgScore.toFixed(1)+'٪'}</span></div></div>)}</div></>:<div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-zinc-500">برای فعال شدن امتیاز ستاپ، از بخش «مدیریت پلن‌ها» حداقل یک تأییدیه تعریف کن.</div>}
   <div className="mt-4 rounded-xl border border-white/[.05] bg-white/[.02] p-3 text-[11px] leading-6 text-zinc-500"><ShieldCheck className="mb-1 inline text-orange-400" size={14}/> این امتیاز فقط تعداد چک‌های تأییدشده را می‌سنجد و کیفیت یا وزن واقعی آن‌ها را تضمین نمی‌کند. برای مقایسه آماری، از تعداد نمونه کافی استفاده کن؛ یک یا دو معامله نتیجه قابل اتکایی نمی‌دهد.</div>
  </Panel>
  <Panel title="مقایسه استراتژی‌ها" sub="خلاصه عملکرد استراتژی‌ها بر اساس معاملات بسته‌شده و خالص R." icon={TrendingUp}>
   {byStrategy.length?<div className="overflow-x-auto"><table className="w-full min-w-[560px] text-right text-xs"><thead className="text-zinc-500"><tr className="border-b border-white/[.07]"><th className="py-3">استراتژی</th><th>تعداد</th><th>نرخ برد</th><th>میانگین امتیاز</th><th>خالص R</th></tr></thead><tbody>{byStrategy.map(s=><tr key={s.name} className="border-b border-white/[.04]"><td className="py-3 font-semibold">{s.name}</td><td>{s.count}</td><td>{s.rate.toFixed(1)}٪</td><td>{s.avgScore===null?'—':s.avgScore.toFixed(1)+'٪'}</td><td className={s.net>=0?'text-emerald-400':'text-red-400'} dir="ltr">{s.net>0?'+':''}{s.net.toFixed(2)}R</td></tr>)}</tbody></table></div>:<p className="py-8 text-center text-xs text-zinc-600">برای مقایسه، معامله بسته‌شده ثبت کن.</p>}
  </Panel>
 </div>
}
+fmt(riskCash*2):'—'}</div>
      <div className="mt-1 text-[10px] text-zinc-500">سود احتمالی خالص قبل از کارمزد و اسلیپیج</div>
     </div>
    </div>
    <p className="mt-2 text-[10px] leading-5 text-zinc-600">این مبالغ بر اساس فرض حساب دلاری نمایش داده می‌شوند. در صورت دلاری نبودن ارز حساب، معادل آن‌ها در ارز حساب محاسبه می‌شود.</p>
   </div>
   {!valid&&<p className="mt-3 text-xs text-red-400">مقادیر را بررسی کن؛ موجودی، ریسک، لوریج، ورود و استاپ باید معتبر و مثبت باشند و ورود و حد ضرر نباید برابر باشند.</p>}
   <p className="mt-3 text-[10px] leading-5 text-zinc-600">فرمول مورد استفاده: (کل سرمایه × ریسک به‌صورت اعشاری) ÷ (لوریج × درصد استاپ به‌صورت اعشاری) = سایز پوزیشن. درصد استاپ = |قیمت ورود − قیمت استاپ| ÷ قیمت ورود. تبدیل سایز خروجی به لات یا واحد قرارداد به مشخصات نماد و بروکر وابسته است.</p>
  </Panel>
  <Panel title="Setup Score و کیفیت تأییدیه‌ها" sub="امتیاز هر معامله از نسبت تأییدیه‌های انتخاب‌شده به کل تأییدیه‌های فعال فعلی محاسبه می‌شود؛ تغییر فهرست تأییدیه‌ها می‌تواند امتیاز معاملات قدیمی را تغییر دهد." icon={Target}>
   {confirmations.length?<><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div className="text-xs text-zinc-500">{confirmations.length} تأییدیه فعال در پلن فعلی</div><div className="text-xs text-zinc-500">{data.filter(t=>t.score!==null).length} معامله دارای امتیاز</div></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{buckets.map(b=><div key={b.label} className="rounded-xl border border-white/[.06] bg-white/[.02] p-4"><div className="text-xs text-zinc-400">{b.label}</div><div className="mt-2 text-2xl font-black">{b.count}</div><div className="mt-2 text-[10px] text-zinc-500">نرخ برد: {b.rate.toFixed(1)}٪</div><div className={'mt-1 text-xs font-bold '+(b.net>=0?'text-emerald-400':'text-red-400')} dir="ltr">{b.net>0?'+':''}{b.net.toFixed(2)}R</div></div>)}</div><div className="mt-5 space-y-3">{byStrategy.map(s=><div key={s.name} className="rounded-xl border border-white/[.05] p-3"><div className="flex flex-wrap items-center justify-between gap-2"><b className="text-sm">{s.name}</b><span className={s.net>=0?'text-emerald-400':'text-red-400'} dir="ltr">{s.net>0?'+':''}{s.net.toFixed(2)}R</span></div><div className="mt-2 grid grid-cols-3 gap-2 text-[10px] text-zinc-500"><span>{s.count} معامله</span><span>برد {s.rate.toFixed(1)}٪</span><span>میانگین امتیاز {s.avgScore===null?'—':s.avgScore.toFixed(1)+'٪'}</span></div></div>)}</div></>:<div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-zinc-500">برای فعال شدن امتیاز ستاپ، از بخش «مدیریت پلن‌ها» حداقل یک تأییدیه تعریف کن.</div>}
   <div className="mt-4 rounded-xl border border-white/[.05] bg-white/[.02] p-3 text-[11px] leading-6 text-zinc-500"><ShieldCheck className="mb-1 inline text-orange-400" size={14}/> این امتیاز فقط تعداد چک‌های تأییدشده را می‌سنجد و کیفیت یا وزن واقعی آن‌ها را تضمین نمی‌کند. برای مقایسه آماری، از تعداد نمونه کافی استفاده کن؛ یک یا دو معامله نتیجه قابل اتکایی نمی‌دهد.</div>
  </Panel>
  <Panel title="مقایسه استراتژی‌ها" sub="خلاصه عملکرد استراتژی‌ها بر اساس معاملات بسته‌شده و خالص R." icon={TrendingUp}>
   {byStrategy.length?<div className="overflow-x-auto"><table className="w-full min-w-[560px] text-right text-xs"><thead className="text-zinc-500"><tr className="border-b border-white/[.07]"><th className="py-3">استراتژی</th><th>تعداد</th><th>نرخ برد</th><th>میانگین امتیاز</th><th>خالص R</th></tr></thead><tbody>{byStrategy.map(s=><tr key={s.name} className="border-b border-white/[.04]"><td className="py-3 font-semibold">{s.name}</td><td>{s.count}</td><td>{s.rate.toFixed(1)}٪</td><td>{s.avgScore===null?'—':s.avgScore.toFixed(1)+'٪'}</td><td className={s.net>=0?'text-emerald-400':'text-red-400'} dir="ltr">{s.net>0?'+':''}{s.net.toFixed(2)}R</td></tr>)}</tbody></table></div>:<p className="py-8 text-center text-xs text-zinc-600">برای مقایسه، معامله بسته‌شده ثبت کن.</p>}
  </Panel>
 </div>
}
