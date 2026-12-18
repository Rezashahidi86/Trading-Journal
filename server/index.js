import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { Trade, Setup } from './models.js';

const __dirname=path.dirname(fileURLToPath(import.meta.url));
const app=express();
const uploadDir=path.join(__dirname,'uploads');
fs.mkdirSync(uploadDir,{recursive:true});
app.use(cors({origin:process.env.CLIENT_ORIGIN||'http://localhost:5173'}));
app.use(express.json({limit:'2mb'}));
app.use('/uploads',express.static(uploadDir));
const distDir=path.resolve(__dirname,'../dist');
if(fs.existsSync(distDir)){app.use(express.static(distDir));app.get('*',(req,res,next)=>req.path.startsWith('/api/')?next():res.sendFile(path.join(distDir,'index.html')));}
const storage=multer.diskStorage({destination:uploadDir,filename:(_req,file,cb)=>cb(null,Date.now()+'-'+Math.random().toString(36).slice(2)+path.extname(file.originalname).toLowerCase())});
const upload=multer({storage,limits:{fileSize:Number(process.env.MAX_UPLOAD_MB||8)*1024*1024},fileFilter:(_req,file,cb)=>cb(null,['image/png','image/jpeg','image/webp'].includes(file.mimetype))});
const asyncRoute=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);

app.get('/api/health',(_req,res)=>res.json({ok:true,db:mongoose.connection.readyState===1?'connected':'disconnected'}));
app.get('/api/setups',asyncRoute(async(req,res)=>{const filter=req.query.category?{category:req.query.category}:{};res.json(await Setup.find(filter).sort({createdAt:1}).lean());}));
app.post('/api/setups',asyncRoute(async(req,res)=>{const item=await Setup.create(req.body);res.status(201).json(item);}));
app.patch('/api/setups/:id',asyncRoute(async(req,res)=>{const item=await Setup.findByIdAndUpdate(req.params.id,req.body,{new:true,runValidators:true});if(!item)return res.status(404).json({message:'مورد پیدا نشد'});res.json(item);}));
app.delete('/api/setups/:id',asyncRoute(async(req,res)=>{await Setup.findByIdAndDelete(req.params.id);res.status(204).end();}));

app.get('/api/trades',asyncRoute(async(req,res)=>{
 const q={}; if(req.query.from||req.query.to){q.date={};if(req.query.from)q.date.$gte=new Date(req.query.from);if(req.query.to)q.date.$lte=new Date(req.query.to+'T23:59:59.999');}
 for(const k of ['strategy','symbol','result','session','mood'])if(req.query[k])q[k]=req.query[k];
 if(req.query.search)q.$or=[{symbol:new RegExp(req.query.search,'i')},{reason:new RegExp(req.query.search,'i')}];
 res.json(await Trade.find(q).sort({date:-1,createdAt:-1}).lean());
}));
app.post('/api/trades',asyncRoute(async(req,res)=>{const item=await Trade.create(req.body);res.status(201).json(item);}));
app.patch('/api/trades/:id',asyncRoute(async(req,res)=>{const item=await Trade.findByIdAndUpdate(req.params.id,req.body,{new:true,runValidators:true});if(!item)return res.status(404).json({message:'معامله پیدا نشد'});res.json(item);}));
app.delete('/api/trades/:id',asyncRoute(async(req,res)=>{const item=await Trade.findByIdAndDelete(req.params.id);if(item){for(const key of ['beforeImage','afterImage'])if(item[key]){const p=path.join(uploadDir,path.basename(item[key]));fs.promises.unlink(p).catch(()=>{});}}res.status(204).end();}));
app.post('/api/trades/:id/images',upload.fields([{name:'before',maxCount:1},{name:'after',maxCount:1}]),asyncRoute(async(req,res)=>{
 const item=await Trade.findById(req.params.id);if(!item)return res.status(404).json({message:'معامله پیدا نشد'});
 for(const key of ['before','after'])if(req.files?.[key]?.[0])item[key==='before'?'beforeImage':'afterImage']='/uploads/'+req.files[key][0].filename;
 await item.save();res.json(item);
}));
app.get('/api/export.csv',asyncRoute(async(_req,res)=>{const rows=await Trade.find().sort({date:-1}).lean();const cols=['date','tradeTime','symbol','market','direction','timeframe','session','strategy','confirmations','conditions','mistakes','mood','confidence','status','result','entry','stopLoss','takeProfit','realizedR','plannedRR','riskPercent','reason','expectation','stopReason','review','beforeImage','afterImage'];const esc=v=>'"'+String(v??'').replaceAll('"','""')+'"';const csv='\uFEFF'+[cols.join(','),...rows.map(r=>cols.map(c=>esc(r[c] instanceof Date?r[c].toISOString():r[c])).join(','))].join('\r\n');res.setHeader('Content-Type','text/csv; charset=utf-8');res.setHeader('Content-Disposition','attachment; filename=phoenix-trades.csv');res.send(csv);}));
app.use((err,_req,res,_next)=>{console.error(err);res.status(err.code===11000?409:err instanceof multer.MulterError?400:500).json({message:err.code===11000?'این نام از قبل وجود دارد':err.message||'خطای سرور'});});
const port=Number(process.env.PORT||5000);
mongoose.connect(process.env.MONGODB_URI||'mongodb://127.0.0.1:27017/phoenix_trading_journal').then(()=>app.listen(port,()=>console.log('PHOENIX API on '+port))).catch(err=>{console.error('MongoDB connection failed:',err.message);process.exit(1);});