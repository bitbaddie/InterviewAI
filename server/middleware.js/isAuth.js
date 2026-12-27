import jwt from 'jsonwebtoken';
import {cookieOptions} from '../config/session.js';

function session(optional){
  return (req,res,next)=>{
    res.set("Cache-Control","no-store");
    const token=req.cookies?.token;
    if(token){
      if(!process.env.JWT_SECRET) return res.status(503).json({message:"Session configuration missing"});
      try {
        const {userId}=jwt.verify(token,process.env.JWT_SECRET,{algorithms:["HS256"]});
        if(typeof userId==="string" && userId) req.userId=userId;
      } catch {
        // Expired or malformed session. Remove it before the next request.
      }
      if(!req.userId) res.clearCookie("token",cookieOptions());
    }
    if(req.userId) return next();
    if(optional) return res.json(null);
    return res.status(401).json({message:"Please sign in"});
  };
}
export const isAuth=session(false);
export const optionalAuth=session(true);
