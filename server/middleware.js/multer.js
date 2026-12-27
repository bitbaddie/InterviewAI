import multer from "multer";
const parse=multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024,files:1}}).single("resume");
export function uploadResume(req,res,next){
  parse(req,res,error=>{
    if(error) return res.status(error.code==="LIMIT_FILE_SIZE"?413:400).json({message:"Upload one PDF of up to 5 MB."});
    if(!req.file?.buffer.subarray(0,5).equals(Buffer.from("%PDF-"))) return res.status(400).json({message:"Choose a valid PDF."});
    next();
  });
}
