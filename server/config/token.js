import jwt from 'jsonwebtoken';
export default function genToken(userId){
  return jwt.sign({userId:String(userId)},process.env.JWT_SECRET,{expiresIn:"7d"});
}
