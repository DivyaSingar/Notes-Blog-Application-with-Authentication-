const express=require('express'),mongoose=require('mongoose'),cors=require('cors');
const app=express();app.use(cors());app.use(express.json());app.use(express.static('public'));
mongoose.connect('mongodb://127.0.0.1:27017/notesapp').then(()=>console.log('MongoDB connected')).catch(e=>console.log('Mongo error',e.message));
const h=f=>(req,res)=>f(req,res).catch(e=>res.status(500).json({error:e.message}));

const bcrypt=require('bcryptjs'),jwt=require('jsonwebtoken');
const SECRET='mysecretkey';
const User=mongoose.model('User',new mongoose.Schema({name:String,email:{type:String,unique:true},password:String}));
const Note=mongoose.model('Note',new mongoose.Schema({user:String,title:String,content:String}));
const auth=(req,res,next)=>{
  try{req.uid=jwt.verify((req.headers.authorization||'').split(' ')[1],SECRET).id;next();}
  catch{res.status(401).json({error:'Please login first'});}
};
app.post('/api/signup',h(async(req,res)=>{
  const {name,email,password}=req.body;
  if(!name||!email||!password) return res.status(400).json({error:'All fields required'});
  if(await User.findOne({email})) return res.status(409).json({error:'Email already exists'});
  await User.create({name,email,password:await bcrypt.hash(password,10)});
  res.json({message:'Signup successful'});
}));
app.post('/api/login',h(async(req,res)=>{
  const u=await User.findOne({email:req.body.email});
  if(!u||!(await bcrypt.compare(req.body.password,u.password))) return res.status(401).json({error:'Wrong email or password'});
  res.json({token:jwt.sign({id:u._id},SECRET,{expiresIn:'1d'}),name:u.name});
}));
app.get('/api/notes',auth,h(async(req,res)=>res.json(await Note.find({user:req.uid}))));
app.post('/api/notes',auth,h(async(req,res)=>res.json(await Note.create({user:req.uid,title:req.body.title,content:req.body.content}))));
app.put('/api/notes/:id',auth,h(async(req,res)=>res.json(await Note.findOneAndUpdate({_id:req.params.id,user:req.uid},{title:req.body.title,content:req.body.content},{new:true}))));
app.delete('/api/notes/:id',auth,h(async(req,res)=>{await Note.findOneAndDelete({_id:req.params.id,user:req.uid});res.json({ok:true});}));

app.listen(5000,()=>console.log('Server running: http://localhost:5000'));
