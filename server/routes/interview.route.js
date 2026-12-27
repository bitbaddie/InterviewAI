import express from 'express'
import { isAuth } from '../middleware.js/isAuth.js';
import { uploadResume } from '../middleware.js/multer.js';
import { analyzeResume, finishInterview, generateQuestion, getInterviewReport, getMyInterviews, submitAnswer } from '../controller/interview.controller.js';
const interviewRouter=express();

interviewRouter.post("/resume",isAuth,uploadResume,analyzeResume);
interviewRouter.post("/generate-questions",isAuth,generateQuestion);
interviewRouter.post("/submit-answer",isAuth,submitAnswer);
interviewRouter.post("/finish",isAuth,finishInterview);

interviewRouter.get("/get-interview",isAuth,getMyInterviews);
interviewRouter.get("/report/:id",isAuth,getInterviewReport);





export default interviewRouter

