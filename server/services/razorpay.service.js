import dotenv from "dotenv"
dotenv.config();

import Razorpay from 'razorpay';

const razorpay= process.env.RAZORPAY_API_ID && process.env.RAZORPAY_API_SECRET ? new Razorpay({
  key_id: process.env.RAZORPAY_API_ID,
  key_secret: process.env.RAZORPAY_API_SECRET,
}) : null;

export default razorpay;