import "dotenv/config";
import {initializeApp} from "firebase-admin/app";
import {getAuth} from "firebase-admin/auth";
import genToken from "../config/token.js";
import {cookieOptions} from "../config/session.js";
import User from "../models/user.js";

const firebase=getAuth(initializeApp({projectId:process.env.FIREBASE_PROJECT_ID||"interview-pilot-4785d"}));

export async function googleAuth(req,res){
  res.set("Cache-Control","no-store");
  const idToken=req.body?.idToken;
  if(typeof idToken!=="string"||!idToken) return res.status(401).json({message:"Google sign-in required"});
  if(!process.env.JWT_SECRET) return res.status(503).json({message:"Session configuration missing"});
  let identity;
  try {
    identity=await firebase.verifyIdToken(idToken);
  } catch {
    return res.status(401).json({message:"Could not verify Google sign-in. Please try again."});
  }
  const {email,email_verified,name}=identity;
  if(!email||!email_verified||identity.firebase?.sign_in_provider!=="google.com"){
    return res.status(401).json({message:"A verified Google account is required"});
  }
  try {
    const user=await User.findOneAndUpdate({email},
      {$setOnInsert:{email,name:name||email.split("@")[0],credits:100}},
      {upsert:true,returnDocument:"after",runValidators:true});
    res.cookie("token",genToken(user._id),{...cookieOptions(),maxAge:604800000});
    return res.json(user);
  } catch {
    return res.status(503).json({message:"Unable to start your session. Check the database connection."});
  }
}
export function logOut(req,res){
  res.clearCookie("token",cookieOptions());
  return res.json({success:true});
}
