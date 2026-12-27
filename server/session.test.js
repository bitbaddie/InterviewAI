import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import cookieParser from 'cookie-parser';
import {getAuth} from 'firebase-admin/auth';
import User from './models/user.js';
import auth from './routes/auth.route.js';
import users from './routes/user.route.js';
import {isAuth} from './middleware.js/isAuth.js';
import {randomBytes} from 'node:crypto';

process.env.JWT_SECRET=randomBytes(32).toString("hex");
const app=express();
app.use(express.json(),cookieParser());
app.use('/api/user',users);
app.use('/api/auth',auth);
app.get('/private',isAuth,(req,res)=>res.sendStatus(200));
const user={_id:"123",email:"test@example.com",name:"Test"};
User.findById=async id=>id===user._id?user:null;
User.findOneAndUpdate=async ({email})=>{assert.equal(email,user.email);return user};
getAuth().verifyIdToken=async token=>{
  if(token!=="fixture") throw Error();
  return {...user,email_verified:true,firebase:{sign_in_provider:"google.com"}};
};
test('InterviewPilot sessions',async t=>{
 const server=app.listen(0,'127.0.0.1');
 await new Promise(resolve=>server.once('listening',resolve));
 t.after(()=>server.close());
 const call=(path,cookie="",body)=>fetch("http://127.0.0.1:"+server.address().port+path,{
   headers:{cookie,"Content-Type":"application/json"},
   method:body?"POST":"GET",body:JSON.stringify(body)
 });
 const current="/api/user/current-user",login="/api/auth/google";
 await t.test('guest',async()=>assert.equal(await (await call(current)).json(),null));
 await t.test('invalid cookie cleared',async()=>assert.match((await call(current,"token=invalid")).headers.get("set-cookie"),/Expires=/i));
 await t.test('private route denied',async()=>assert.equal((await call("/private")).status,401));
 await t.test('email alone denied',async()=>assert.equal((await call(login,"",user)).status,401));
 await t.test('invalid identity denied',async()=>assert.equal((await call(login,"",{idToken:"bad"})).status,401));
 const result=await call(login,"",{idToken:"fixture"});
 const cookie=result.headers.get("set-cookie").split(";")[0];
 await t.test('session restored',async()=>assert.deepEqual(await (await call(current,cookie)).json(),user));
 await t.test('private route accepted',async()=>assert.equal((await call("/private",cookie)).status,200));
 await t.test('logout clears session',async()=>assert.match((await call("/api/auth/logout",cookie,{})).headers.get("set-cookie"),/^token=;/));
});
