import React,{useMemo,useState} from 'react';
import {Activity,BarChart3,Brain,CalendarRange,CheckCircle2,Filter,Target,TrendingDown,TrendingUp} from 'lucide-react';
import {Bar,BarChart,CartesianGrid,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';

const fmt=n=>Number(n||0).toFixed(2);
const percent=n=>Number(n||0).toFixed(1)+'٪';
const closedOnly=rows=>rows.filter(t=>t.status==='closed'&&t.result!=='open');
function metrics(rows){
 const wins=rows.filter(t=>t.result==='win'),losses=rows.filter(t=>t.result==='loss');
 const grossWin=wins.reduce((s,t)=>s+Math.max(0,Number(t.realizedR||0)),0);
 const grossLoss=Math.abs(losses.reduce((s,t)=>s+Math.min(0,Number(t.realizedR||0)),0));
 return {count:rows.length,wins:wins.length,rate:rows.length?wins.length/rows.length*100:0,net:rows.reduce((s,t)=>s+Number(t.realizedR||0),0),avg:rows.length?rows.reduce((s,t)=>s+Number(t.realizedR||0),0)/rows.length:0,avgWin:wins.length?grossWin/wins.length:0,avgLoss:losses.length?losses.reduce((s,t)=>s+Number(t.realizedR||0),0)/losses.length:0,pf:grossLoss?grossWin/grossLoss:grossWin?'∞':'—'};
}
function groups(rows,keyFn){
 const map=new Map();
 rows.forEach(t=>{const value=keyFn(t);const keys=Array.isArray(value)?value:[value];keys.forEach(key=>{if(!key)return;if(!map.has(key))map.set(key,[]);map.get(key).push(t)})});
 return [...map.entries()].map(([name,items])=>({name,...metrics(items)})).sort((a,b)=>b.net-a.net);
}
function Stat({label,value,detail,icon:Icon,tone='orange'}){
 const color=tone==='green'?'text-emerald-400':tone==='red'?'text-red-400':'text-orange-400';
 return <div className="panel p-4"><div className="flex items-center justify-between"><span className="text-xs text-zinc-500">{label}</span><Icon size={17} className={color}/></div><div className="mt-3 text-2xl font-black" dir="ltr">{value}</div><div className="mt-1 text-[10px] text-zinc-600">{detail}</div></div>
}
function Breakdown({title,subtitle,rows,empty='برای این بخش داده‌ای وجود ندارد.'}){
 return <section className="panel overflow-hidden"><div className="border-b border-white/[.06] px-5 py-4"><h3 className="text-sm font-bold">{title}</h3><p className="mt-1 text-[10px] text-zinc-600">{subtitle}</p></div>{rows.length?<div className="overflow-x-auto"><table className="w-full min-w-[560px] text-right text-xs"><thead className="bg-white/[.025] text-zinc-500"><tr>{['عنوان','تعداد','Win Rate','Avg R','Net R','Profit Factor'].map(x=><th key={x} className="px-4 py-3 font-medium">{x}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.name} className="border-t border-white/[.05]"><td className="px-4 py-3 font-semibold text-zinc-200">{r.name}</td><td className="px-4 py-3 text-zinc-400">{r.count}</td><td className="px-4 py-3 text-emerald-400">{percent(r.rate)}</td><td className="px-4 py-3" dir="ltr">{fmt(r.avg)}R</td><td className={'px-4 py-3 font-bold '+(r.net>=0?'text-emerald-400':'text-red-400')} dir="ltr">{r.net>0?'+':''}{fmt(r.net)}R</td><td className="px-4 py-3" dir="ltr">{typeof r.pf==='number'?fmt(r.pf):r.pf}</td></tr>)}</tbody></table></div>:<p className="px-5 py-9 text-center text-xs text-zinc-600">{empty}</p>}</section>
}
export default function AdvancedAnalytics({trades=[],setups=[]}){
 const [period,setPeriod]=useState('all'),[strategy,setStrategy]=useState('all'),[condition,setCondition]=useState('all'),[mood,setMood]=useState('all'),[session,setSession]=useState('all');
 const rows=useMemo(()=>{
  const cutoff=period==='all'?0:Date.now()-Number(period)*86400000;
  return closedOnly(trades).filter(t=>(!cutoff||new Date(t.date).getTime()>=cutoff)&&(strategy==='all'||t.strategy===strategy)&&(condition==='all'||(t.conditions||[]).includes(condition))&&(mood==='all'||t.mood===mood)&&(session==='all'||t.session===session));
 },[trades,period,strategy,condition,mood,session]);
 const m=metrics(rows);
 const byStrategy=groups(rows,t=>t.strategy||'بدون استراتژی');
 const byCondition=groups(rows,t=>(t.conditions||[]));
 const byMood=groups(rows,t=>t.mood||'ثبت نشده');
 const bySession=groups(rows,t=>t.session||'ثبت نشده');
 const byConfirmation=groups(rows,t=>(t.confirmations||[]));
 const combo=groups(rows,t=>{const a=[...(t.confirmations||[])].sort();return a.length?a.join(' + '):''}).slice(0,12);
 const ordered=[...rows].sort((a,b)=>new Date(a.date)-new Date(b.date));
 let current=0,maxLoss=0,maxWin=0,run=0,last='';
 for(const t of ordered){const k=t.result;if(k!==last){run=1;last=k}else run++;if(k==='loss')maxLoss=Math.max(maxLoss,run);if(k==='win')maxWin=Math.max(maxWin,run)}
 const currentLoss=last==='loss'?run:0;
 const chart=byStrategy.map(s=>({name:s.name.length>16?s.name.slice(0,16)+'…':s.name,net:Number(s.net.toFixed(2)),count:s.count}));
 const opts=(cat)=>setups.filter(s=>s.category===cat&&s.active!==false);
 return <div className="space-y-5">
  <div className="flex flex-wrap items-end justify-between gap-3"><div><div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-widest text-orange-400"><span className="h-px w-6 bg-orange-500"/>EDGE DISCOVERY</div><h2 className="text-2xl font-black">آزمایشگاه عملکرد</h2><p className="mt-1 text-xs text-zinc-500">بررسی کن چه چیزی واقعاً به نتایج بهتر منجر می‌شود.</p></div><span className="rounded-lg border border-white/[.07] px-3 py-2 text-xs text-zinc-500">{rows.length} معامله در تحلیل</span></div>
  <div className="panel p-4"><div className="mb-3 flex items-center gap-2 text-xs font-bold text-zinc-300"><Filter size={15} className="text-orange-400"/>فیلترهای تحلیلی</div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
   <label className="text-[10px] text-zinc-500">بازه زمانی<select className="field mt-1 text-xs" value={period} onChange={e=>setPeriod(e.target.value)}><option value="all">تمام زمان‌ها</option><option value="7">۷ روز اخیر</option><option value="30">۳۰ روز اخیر</option><option value="90">۹۰ روز اخیر</option><option value="365">یک سال اخیر</option></select></label>
   <label className="text-[10px] text-zinc-500">استراتژی<select className="field mt-1 text-xs" value={strategy} onChange={e=>setStrategy(e.target.value)}><option value="all">همه استراتژی‌ها</option>{opts('strategy').map(s=><option key={s._id} value={s.name}>{s.name}</option>)}</select></label>
   <label className="text-[10px] text-zinc-500">شرایط بازار<select className="field mt-1 text-xs" value={condition} onChange={e=>setCondition(e.target.value)}><option value="all">همه شرایط</option>{opts('condition').map(s=><option key={s._id} value={s.name}>{s.name}</option>)}</select></label>
   <label className="text-[10px] text-zinc-500">حالت ذهنی<select className="field mt-1 text-xs" value={mood} onChange={e=>setMood(e.target.value)}><option value="all">همه حالات</option>{opts('mood').map(s=><option key={s._id} value={s.name}>{s.name}</option>)}</select></label>
   <label className="text-[10px] text-zinc-500">سشن<select className="field mt-1 text-xs" value={session} onChange={e=>setSession(e.target.value)}><option value="all">همه سشن‌ها</option>{opts('session').map(s=><option key={s._id} value={s.name}>{s.name}</option>)}</select></label>
  </div><button onClick={()=>{setPeriod('all');setStrategy('all');setCondition('all');setMood('all');setSession('all')}} className="mt-3 text-[10px] text-orange-400 hover:text-orange-300">پاک کردن فیلترها</button></div>
  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Stat label="Win Rate" value={percent(m.rate)} detail={m.wins+' برد از '+m.count+' معامله'} icon={Target} tone="green"/><Stat label="Expectancy" value={fmt(m.avg)+'R'} detail="میانگین R در هر معامله" icon={Activity} tone={m.avg>=0?'green':'red'}/><Stat label="Profit Factor" value={typeof m.pf==='number'?fmt(m.pf):m.pf} detail="سود ناخالص تقسیم بر ضرر ناخالص" icon={BarChart3}/><Stat label="Max losing streak" value={maxLoss} detail={'رکورد برد متوالی: '+maxWin+' · ضرر متوالی فعلی: '+currentLoss} icon={TrendingDown} tone="red"/></div>
  <div className="grid gap-3 sm:grid-cols-3"><div className="panel p-4"><div className="text-[10px] text-zinc-500">میانگین معامله‌های سودده</div><div className="mt-2 text-xl font-bold text-emerald-400" dir="ltr">+{fmt(m.avgWin)}R</div></div><div className="panel p-4"><div className="text-[10px] text-zinc-500">میانگین معامله‌های ضررده</div><div className="mt-2 text-xl font-bold text-red-400" dir="ltr">{fmt(m.avgLoss)}R</div></div><div className="panel p-4"><div className="text-[10px] text-zinc-500">مجموع عملکرد فیلترشده</div><div className={'mt-2 text-xl font-bold '+(m.net>=0?'text-emerald-400':'text-red-400')} dir="ltr">{m.net>0?'+':''}{fmt(m.net)}R</div></div></div>
  <div className="panel p-5"><h3 className="mb-1 text-sm font-bold">مقایسه خالص R استراتژی‌ها</h3><p className="mb-4 text-[10px] text-zinc-600">فقط معاملات بسته‌شده و مطابق فیلترهای بالاست.</p>{chart.length?<div className="h-[280px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={chart} layout="vertical" margin={{left:12,right:14}}><CartesianGrid stroke="#292d34" strokeDasharray="3 5" horizontal={false}/><XAxis type="number" tick={{fill:'#777f89',fontSize:10}} axisLine={false}/><YAxis dataKey="name" type="category" width={105} tick={{fill:'#a1a1aa',fontSize:10}} axisLine={false}/><Tooltip contentStyle={{background:'#171a1f',border:'1px solid #343941',borderRadius:10,color:'#eee'}}/><Bar dataKey="net" name="Net R" fill="#f4773d" radius={[0,5,5,0]}/></BarChart></ResponsiveContainer></div>:<p className="py-12 text-center text-xs text-zinc-600">برای نمایش نمودار، معامله بسته‌شده ثبت کن.</p>}</div>
  <div className="grid gap-5 xl:grid-cols-2"><Breakdown title="عملکرد بر اساس استراتژی" subtitle="مقایسه نرخ برد، میانگین R و سود خالص هر پلن" rows={byStrategy}/><Breakdown title="عملکرد بر اساس شرایط بازار" subtitle="هر معامله در تمام شرایط انتخاب‌شده محاسبه می‌شود" rows={byCondition}/><Breakdown title="عملکرد بر اساس حالت ذهنی" subtitle="برای کشف اثر وضعیت روانی روی نتیجه" rows={byMood}/><Breakdown title="عملکرد بر اساس سشن" subtitle="مقایسه بازدهی زمان‌های مختلف بازار" rows={bySession}/><Breakdown title="اثر تأییدیه‌ها" subtitle="هر تأییدیه در معاملات انتخاب‌شده جداگانه بررسی می‌شود" rows={byConfirmation}/><Breakdown title="ترکیب تأییدیه‌ها" subtitle="ترکیب‌های ثبت‌شده؛ فقط ترکیب‌هایی که واقعاً استفاده شده‌اند" rows={combo}/></div>
  {!rows.length&&<div className="rounded-xl border border-dashed border-orange-500/20 bg-orange-500/[.035] p-5 text-center text-xs text-zinc-500"><CalendarRange size={20} className="mx-auto mb-2 text-orange-400"/>با ثبت و بستن معامله‌ها، گزارش‌های مقایسه‌ای این بخش به‌مرور شکل می‌گیرند.</div>}
 </div>
}
