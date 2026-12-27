import express from 'express'
import dotenv from 'dotenv'
import connectDB from './config/connectDB.js';
import authRouter from './routes/auth.route.js';
import cookieParser from 'cookie-parser';
import cors from 'cors'
import userRouter from './routes/user.route.js';
import interviewRouter from './routes/interview.route.js';
import paymentRouter from './routes/payment.route.js';
dotenv.config();
const app=express();
app.use(express.json());
app.use(cookieParser());
app.use(cors({
  origin:process.env.CLIENT_ORIGIN || (process.env.NODE_ENV==="production" ? false : "http://localhost:5173"),
  credentials:true
}));

let port=process.env.PORT||8000;

if(!process.env.JWT_SECRET || !process.env.MONGO_URL) throw new Error("Set JWT_SECRET and MONGO_URL in server/.env");
await connectDB();


app.use("/api/auth",authRouter);
app.use("/api/user",userRouter);
app.use("/api/interview",interviewRouter);
app.use("/api/payment",paymentRouter);
// Serve the built React website on the same HTTPS origin.
if(process.env.NODE_ENV==="production"){
  const {mountWebsite}=await import("./serve-client.js");
  mountWebsite(app);
}


app.listen(port,"0.0.0.0",()=>{console.log("Server started")});
