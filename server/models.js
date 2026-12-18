import mongoose from 'mongoose';

const { Schema, model } = mongoose;
const setupSchema = new Schema({
  name:{type:String,required:true,trim:true},
  category:{type:String,enum:['strategy','confirmation','condition','mood','session','mistake'],required:true},
  description:{type:String,default:''},
  color:{type:String,default:'#f97316'},
  active:{type:Boolean,default:true}
},{timestamps:true});
setupSchema.index({category:1,name:1},{unique:true});

const tradeSchema = new Schema({
  date:{type:Date,required:true,index:true},
  symbol:{type:String,default:'EURUSD',trim:true},
  market:{type:String,default:'Forex'},
  direction:{type:String,enum:['long','short'],default:'long'},
  timeframe:{type:String,default:'15m'},
  tradeTime:{type:String,default:''},
  session:{type:String,default:''},
  strategy:{type:String,default:'',index:true},
  confirmations:[{type:String}],
  mistakes:[{type:String}],
  conditions:[{type:String}],
  mood:{type:String,default:''},
  confidence:{type:Number,min:1,max:10,default:5},
  entry:{type:Number,default:null},
  stopLoss:{type:Number,default:null},
  takeProfit:{type:Number,default:null},
  riskPercent:{type:Number,min:0,default:1},
  plannedRR:{type:Number,default:null},
  status:{type:String,enum:['open','closed'],default:'closed',index:true},
  result:{type:String,enum:['win','loss','breakeven','open'],default:'open'},
  realizedR:{type:Number,default:0},
  reason:{type:String,default:''},
  expectation:{type:String,default:''},
  stopReason:{type:String,default:''},
  review:{type:String,default:''},
  beforeImage:{type:String,default:''},
  afterImage:{type:String,default:''}
},{timestamps:true});
tradeSchema.index({date:-1});
tradeSchema.index({strategy:1,result:1});
export const Setup = mongoose.models.Setup || model('Setup',setupSchema);
export const Trade = mongoose.models.Trade || model('Trade',tradeSchema);