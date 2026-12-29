import mongoose from "mongoose";

const transcriptSegmentSchema=new mongoose.Schema({
    rawText:{type:String, default:""},
    formattedText:{type:String, default:""},
    startedAt:{type:Number, default:0},
    endedAt:{type:Number, default:0},
    pauseBeforeMs:{type:Number, default:0},
    isFinal:{type:Boolean, default:true},
},{_id:false});

const fluencyMetricsSchema=new mongoose.Schema({
    fillerCount:{type:Number, default:0},
    fillerWords:{type:[String], default:[]},
    stutterCount:{type:Number, default:0},
    repetitionCount:{type:Number, default:0},
    rawWordCount:{type:Number, default:0},
    cleanedWordCount:{type:Number, default:0},
    fillerRate:{type:Number, default:0},
    pauseCount:{type:Number, default:0},
    longPauseCount:{type:Number, default:0},
    longestPauseMs:{type:Number, default:0},
    wordsPerMinute:{type:Number, default:0},
},{_id:false});

const questionsSchema=new mongoose.Schema({
    question:String,
    difficulty:String,
    timeLimit:Number,
    answer:String,
    rawTranscript:{type:String, default:""},
    transcriptSegments:{type:[transcriptSegmentSchema], default:[]},
    fluencyMetrics:{type:fluencyMetricsSchema, default:undefined},
    feedback:String,
    score:{ type:Number, default:0},
    confidence:{type:Number, default:0},
    communication:{type:Number, default:0},
    correctness:{type:Number,default:0},
})

const interviewSchema= new mongoose.Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true,
    },
    role:{
        type:String,
        required:true,
    },
    experience:{
        type:String,
        required:true,
    },
    mode:{
        type:String,
        enum:["HR","Technical"],
        required:true,
    },
    resumeText:{
        type:String
    },
    questions:[questionsSchema],
    finalScore:{type:Number,default:0},
    status:{
        type:String,
        enum:["Incompleted","completed"],
        default:"Incompleted",
    }
    },{timestamps:true});

const Interview=mongoose.model("Interview",interviewSchema);
export default Interview