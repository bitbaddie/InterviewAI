import express from 'express';
import { googleAuth, logOut } from '../controller/auth.controller.js';
const authRouter=express();

authRouter.post("/google",googleAuth);
authRouter.post("/logout",logOut);

export default authRouter;