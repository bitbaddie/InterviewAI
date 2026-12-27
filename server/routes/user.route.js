import express from 'express'
import { getUser } from '../controller/user.controller.js';
import { optionalAuth } from '../middleware.js/isAuth.js';
const userRouter=express();

userRouter.get("/current-user",optionalAuth,getUser);

export default userRouter
