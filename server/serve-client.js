import express from 'express';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const dist=fileURLToPath(new URL('../client/dist/',import.meta.url));
export function mountWebsite(app){
  app.get('/api/health',(req,res)=>res.json({status:'ok'}));
  app.use('/api',(req,res)=>res.status(404).json({message:'API route not found'}));
  app.use(express.static(dist,{index:false}));
  app.get('/{*route}',(req,res,next)=>{
    if(!req.accepts('html') || path.extname(req.path) || req.path.split("/").some(part=>part.startsWith("."))) return next();
    res.set('Cache-Control','no-cache');
    res.sendFile(path.join(dist,'index.html'));
  });
}
