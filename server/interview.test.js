import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import cookieParser from 'cookie-parser';
import axios from 'axios';
import {readFileSync} from 'node:fs';
import User from './models/user.js';
import Interview from './models/interview.model.js';
import router from './routes/interview.route.js';
import token from './config/token.js';
import {randomBytes} from 'node:crypto';
process.env.JWT_SECRET=randomBytes(32).toString("hex");
const app=express();
app.use(express.json(),cookieParser(),router);
const user={_id:"123",name:"Test",credits:100};
let record;
User.findById=async()=>user;
User.findOneAndUpdate=async()=>{user.credits-=50;return user};
Interview.create=async data=>record={...data,_id:"abc",save:async()=>{}};
Interview.findOne=async query=>query.userId===record.userId&&query._id===record._id?record:null;
let prompts=[];
axios.post=async (_,body)=>{
 prompts.push(body.messages.at(-1).content);
 const content=[JSON.stringify({role:"Developer",experience:"1 year",skills:["Python"],projects:[]}),
 "Describe caching.\nExplain indexes.\nExplain HTTP.\nExplain queues.\nExplain transactions.",
 JSON.stringify({finalScore:8,feedback:"Good example",confidence:8,communication:7,correctness:9})][prompts.length-1];
 return {data:{choices:[{message:{content}}]}};
};
test('Interview workflow',async t=>{
 const server=app.listen(0,'127.0.0.1');
 await new Promise(resolve=>server.once('listening',resolve));
 t.after(()=>server.close());
 const call=(path,body,id='123')=>{
   const headers={cookie:'token='+token(id)};
   if(body && !(body instanceof FormData)){headers['Content-Type']='application/json';body=JSON.stringify(body)}
   return fetch('http://127.0.0.1:'+server.address().port+path,{method:body?'POST':'GET',headers,body});
 };
 function upload(bytes){
   const data=new FormData();
   data.append('resume',new Blob([bytes],{type:'application/pdf'}),'test.pdf');
   return call('/resume',data);
 }
 await t.test('bad PDF',async()=>assert.equal((await upload('invalid')).status,400));
 await t.test('size limit',async()=>assert.equal((await upload(new Uint8Array(5242881))).status,413));
 const result=await upload(readFileSync(new URL('./fixtures/demo.pdf',import.meta.url)));
 const resume=await result.json();
 await t.test('PDF extraction preserves words',()=>assert.equal(resume.resumeText,'Test Applicant Python Developer'));
 const start=await (await call('/generate-questions',{...resume,mode:'Technical'})).json();
 await t.test('questions use resume and debit once',()=>{
   assert.equal(start.questions.length,5);
   assert.equal(start.creditsLeft,50);
   assert.match(prompts[1],/Python Developer/);
 });
 const answer={
   interviewId:'abc',
   questionIndex:0,
   timeTaken:12,
   answer:'Cache repeated lookups.',
   rawTranscript:'um cache cache repeated lookups',
   transcriptSegments:[{rawText:'um cache cache repeated lookups',formattedText:'Cache repeated lookups.',startedAt:0,endedAt:12000,pauseBeforeMs:1400,isFinal:true}],
 };
 await t.test('owner only',async()=>assert.equal((await call('/submit-answer',answer,'456')).status,404));
 await t.test('feedback',async()=>assert.equal((await (await call('/submit-answer',answer)).json()).feedback,'Good example'));
 await t.test('preserves raw transcript separately for evaluation',()=>{
   assert.equal(record.questions[0].answer,'Cache repeated lookups.');
   assert.equal(record.questions[0].rawTranscript,'um cache cache repeated lookups');
   assert.equal(record.questions[0].fluencyMetrics.fillerCount,1);
   assert.equal(record.questions[0].fluencyMetrics.repetitionCount,1);
   assert.match(prompts[2],/Raw Speech Transcript.*um cache cache repeated lookups/);
 });
 await t.test('report score',async()=>{
   const report=await (await call('/finish',{interviewId:'abc'})).json();
   assert.equal(report.finalScore,1.6);
   assert.equal(report.questionWiseScore[0].answer,'Cache repeated lookups.');
   assert.equal(report.questionWiseScore[0].rawTranscript,'um cache cache repeated lookups');
 });
 await t.test('report privacy',async()=>assert.equal((await call('/report/abc',null,'456')).status,404));
});
