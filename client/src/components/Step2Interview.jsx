import React, {useEffect,useRef,useState} from 'react'
import femaleVideo from '../assets/female-ai.mp4'
import maleVideo from '../assets/male-ai.mp4'
import Timer from './Timer';
import {motion} from "motion/react";
import {FaMicrophone,FaMicrophoneSlash} from 'react-icons/fa';
import {BsArrowRight} from 'react-icons/bs';
import axios from "axios";
import {ServerUrl} from '../App';

// Each recognition event is a snapshot, not a new piece of text.
// Only trim substantial repeated overlaps at segment boundaries.
export function joinTranscript(previous, incoming){
  const a=previous.trim().split(/\s+/).filter(Boolean);
  const b=incoming.trim().split(/\s+/).filter(Boolean);
  const normalize=word=>word.toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
  const left=a.map(normalize),right=b.map(normalize);
  for(let n=Math.min(a.length,b.length);n>=4;n--){
    if(left.slice(-n).every((word,i)=>word===right[i])){
      return [...a,...b.slice(n)].join(" ");
    }
  }
  return [...a,...b].join(" ");
}
export function readRecognitionResults(results){
  let final="",draft="";
  for(let i=0;i<results.length;i++){
    const text=results[i][0]?.transcript||"";
    if(results[i].isFinal) final=joinTranscript(final,text);
    else draft=joinTranscript(draft,text);
  }
  return joinTranscript(final,draft);
}

const Step2Interview=({interviewData,onFinish})=>{
  const {interviewId,questions,userName}=interviewData;
  const [currentIndex,setCurrentIndex]=useState(0);
  const [isIntroPhase,setIsIntroPhase]=useState(true);
  const [ready,setReady]=useState(false);
  const [isMicOn,setIsMicOn]=useState(true);
  const [isAIPlaying,setIsAIPlaying]=useState(false);
  const [subtitle,setSubtitle]=useState("");
  const [answer,setAnswer]=useState("");
  const [feedback,setFeedback]=useState("");
  const [timeLeft,setTimeLeft]=useState(questions[0]?.timeLimit||60);
  const [isSubmitting,setIsSubmitting]=useState(false);
  const [voiceGender,setVoiceGender]=useState("female");
  const [notice,setNotice]=useState("");
  const [advancing,setAdvancing]=useState(false);
  const videoRef=useRef(null);
  const answerRef=useRef("");
  const recognitionRef=useRef(null);
  const restartRef=useRef(null);
  const busyRef=useRef(false);
  const autoSubmitted=useRef(false);
  const advanceRef=useRef(false);
  const speechRef=useRef(null);
  const currentQuestion=questions[currentIndex];
  const videoSource=voiceGender==="male"?maleVideo:femaleVideo;

  function updateAnswer(value){
    answerRef.current=value;
    setAnswer(value);
  }

  function stopMic(){
    clearTimeout(restartRef.current);
    const recognition=recognitionRef.current;
    recognitionRef.current=null;
    if(recognition){
      recognition.onresult=null;
      recognition.onend=null;
      recognition.onerror=null;
      try{recognition.abort()}catch{}
    }
  }

  function speakText(text,voice){
    const synth=window.speechSynthesis;
    if(!synth||!voice||!text)return Promise.resolve();
    stopMic();
    setSubtitle(text);
    setIsAIPlaying(true);
    return new Promise(resolve=>{
      const utterance=new SpeechSynthesisUtterance(text);
      utterance.voice=voice;
      utterance.rate=0.92;
      const finish=()=>{
        if(speechRef.current?.utterance!==utterance)return;
        clearTimeout(timeout);
        speechRef.current=null;
        videoRef.current?.pause();
        if(videoRef.current)videoRef.current.currentTime=0;
        setSubtitle("");
        setIsAIPlaying(false);
        resolve();
      };
      const timeout=setTimeout(()=>{finish();synth.cancel()},Math.max(12000,text.length*180));
      speechRef.current={utterance,finish};
      utterance.onstart=()=>videoRef.current?.play().catch(()=>{});
      utterance.onend=finish;
      utterance.onerror=finish;
      try{synth.speak(utterance)}catch{finish()}
    });
  }

  function cancelSpeech(){
    speechRef.current?.finish();
    window.speechSynthesis?.cancel();
  }

  // Read the prompt before enabling the microphone or starting the timer.
  useEffect(()=>{
    let active=true;
    setReady(false);
    setTimeLeft(currentQuestion.timeLimit||60);
    autoSubmitted.current=false;
    const timer=setTimeout(async()=>{
      const synth=window.speechSynthesis;
      const voices=synth?.getVoices()||[];
      const voice=voices.find(v=>/zira|samantha|female/i.test(v.name))||voices[0];
      setVoiceGender(voice&&/david|mark|male/i.test(voice.name)&&!/female/i.test(voice.name)?"male":"female");
      if(currentIndex===0){
        await speakText("Hi "+userName+", it's great to meet you. Let's begin.",voice);
        if(!active)return;
      }
      setIsIntroPhase(false);
      await speakText(currentQuestion.question,voice);
      if(active)setReady(true);
    },250);
    return ()=>{
      active=false;
      clearTimeout(timer);
      cancelSpeech();
      stopMic();
    };
  },[currentIndex]);

  useEffect(()=>{
    if(!ready||!isMicOn||isAIPlaying||isSubmitting||feedback||advancing||timeLeft===0||busyRef.current){
      stopMic();
      return;
    }
    // A distinct recognizer per listening session makes late events harmless.
    const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SpeechRecognition){
      setIsMicOn(false);
      setNotice("Speech recognition is unavailable. You can type your answer.");
      return;
    }
    let active=true;
    const start=()=>{
      if(!active||recognitionRef.current)return;
      const recognition=new SpeechRecognition();
      const base=answerRef.current;
      recognition.lang="en-US";
      recognition.continuous=true;
      recognition.interimResults=true;
      recognition.maxAlternatives=1;
      recognitionRef.current=recognition;
      recognition.onresult=event=>{
        if(!active||recognitionRef.current!==recognition||busyRef.current)return;
        updateAnswer(joinTranscript(base,readRecognitionResults(event.results)));
      };
      recognition.onerror=event=>{
        if(!active||recognitionRef.current!==recognition)return;
        if(event.error==="no-speech")return;
        stopMic();
        setIsMicOn(false);
        setNotice("Microphone unavailable ("+event.error+"). You can type or enable the microphone again.");
      };
      recognition.onend=()=>{
        if(!active||recognitionRef.current!==recognition)return;
        recognitionRef.current=null;
        restartRef.current=setTimeout(start,350);
      };
      try{recognition.start()}catch{
        stopMic();
        setIsMicOn(false);
        setNotice("Could not start the microphone. Please enable it again or type your answer.");
      }
    };
    setNotice("");
    start();
    return ()=>{active=false;stopMic()};
  // Only restart on a change in the listening phase, not on each timer tick.
  },[ready,isMicOn,isAIPlaying,isSubmitting,feedback,advancing,timeLeft===0,currentIndex]);

  useEffect(()=>{
    if(!ready||feedback||isSubmitting||advancing)return;
    const timer=setInterval(()=>setTimeLeft(t=>Math.max(0,t-1)),1000);
    return ()=>clearInterval(timer);
  },[ready,feedback,isSubmitting,advancing,currentIndex]);

  function toggleMic(){
    if(isMicOn)stopMic();
    setIsMicOn(on=>!on);
    setNotice("");
  }
  function editAnswer(event){
    stopMic();
    setIsMicOn(false);
    updateAnswer(event.target.value);
  }

  async function submitAnswer(){
    if(busyRef.current||!ready||feedback||advancing)return;
    busyRef.current=true;
    stopMic();
    setIsSubmitting(true);
    setNotice("");
    try{
      const {data}=await axios.post(ServerUrl+"/api/interview/submit-answer",{
        interviewId,questionIndex:currentIndex,answer:answerRef.current,
        timeTaken:Math.max(0,currentQuestion.timeLimit-timeLeft)
      },{withCredentials:true});
      setFeedback(data.feedback||"Answer submitted.");
      const voices=window.speechSynthesis?.getVoices()||[];
      await speakText(data.feedback,voices.find(v=>/zira|samantha|female/i.test(v.name))||voices[0]);
    }catch(error){
      setNotice(error.response?.data?.message||"Could not evaluate the answer. Please retry.");
    }finally{
      busyRef.current=false;
      setIsSubmitting(false);
    }
  }

  async function handleNext(){
    if(advanceRef.current||busyRef.current)return;
    advanceRef.current=true;
    setAdvancing(true);
    stopMic();
    cancelSpeech();
    try{
      if(currentIndex===questions.length-1){
        const {data}=await axios.post(ServerUrl+"/api/interview/finish",{interviewId},{withCredentials:true});
        onFinish(data);
      }else{
        setReady(false);
        updateAnswer("");
        setFeedback("");
        setNotice("");
        setTimeLeft(questions[currentIndex+1].timeLimit);
        setCurrentIndex(i=>i+1);
      }
    }catch(error){
      setNotice("Unable to finish the interview. Please retry.");
    }finally{
      advanceRef.current=false;
      setAdvancing(false);
    }
  }

  useEffect(()=>{
    if(ready&&timeLeft===0&&!feedback&&!autoSubmitted.current){
      autoSubmitted.current=true;
      submitAnswer();
    }
  },[ready,timeLeft,feedback,currentIndex]);

  return (
    <div>
     <div className='min-h-screen bg-emerald-50 flex items-center
     justify-center p-4 sm:p-6'>
      <div className='w-full max-w-350 min-h-[80vh] bg-white rounded-3xl
      shadow-2xl border border-gray-200 flex flex-col lg:flex-row
      overflow-hidden'>
           {/* video section  */}
           <div className='w-full lg:w-[35%] bg-white
            flex flex-col items-center p-6 space-y-6  border-r border-gray-200'>
               <div className='w-full max-w-md rounded-xl overflow-hidden shadow-xl'>
                <video src={videoSource}
                key={videoSource}
                ref={videoRef}
                muted
                playsInline
                preload='auto'
                className='w-full h-auto object-cover'
                />
                </div> 
                {/* subtitle */}
                {subtitle && (
                  <div className='w-full max-w-md bg-gray-50 border border-gray-200
                  rounded-xl p-4 shadow-sm'>
                    <p className='text-gray-700 text-sm sm:text-base font-medium
                    text-center leading-relaxed'>{subtitle}</p>
                  </div>
                )}


                {/* timer area  */}
                <div className='w-full max-w-md bg-white border border-gray-200
                rounded-2xl shadow-md p-6 space-y-5'>
                   <div className='flex justify-between items-center'>
                    <span className='text-sm text-gray-500'>
                      Interview Status
                    </span>
                   {isAIPlaying && <span className='text-sm font-semibold text-emerald-600'>
                      { isAIPlaying ?"AI Speaking" :""}
                    </span>}
                   </div>
                   <div className='h-px bg-gray-200'></div>

                   <div className='flex justify-center'>
                     <Timer timeLeft={timeLeft} totalTime={currentQuestion.timeLimit}/>
                   </div>
                   <div className='h-px bg-gray-200'></div>
                   <div className='grid grid-cols-2 gap-6 text-center'>
                    <div>
                      <span className='text-2xl font-bold text-emerald-600'>{currentIndex+1}</span>
                      <span className='text-xs text-gray-400'>Current Question</span>
                    </div>
                    <div>
                      <span className='text-2xl font-bold text-emerald-600'>{questions.length}</span>
                      <span className='text-xs text-gray-400'>Total Questions</span>
                    </div>
                   </div>
                </div>
           </div>
            {/* TExt section  */}
            <div className='flex-1 flex flex-col p-4 sm:p-6 md:p-8 relative'>
              <h2 className='text-xl sm:text-2xl font-bold text-emerald-600 mb-6'>
                AI Smart Interview
              </h2>
            { !isIntroPhase && (<div className='relative mb-6 bg-gray-50 p-4 sm:p-6 rounded-2xl
              border border-gray-200 shadow-sm'>
                <p className='text-xs sm:text-sm text-gray-400 mb-2'>
                  Question {currentIndex+1} of {questions.length}
                </p>
                <div className='tet-base sm:text-lg font-semibold text-gray-800
                leading-relaxed'>{currentQuestion?.question}</div>
              </div>)
      }
              <textarea
              placeholder='Type your answer here...'
              onChange={editAnswer}
              readOnly={!!feedback || isSubmitting || advancing}
              value={answer}
              className='flex-1  bg-gray-100 p-4 sm:p-6 rounded-2xl resize-none
              outline-none border border-gray-200 focus:ring-2
              focus:ring-emerald-500 transition text-gray-800'></textarea>
              {notice && <p role="alert" className="mt-2 text-sm text-red-700">{notice}</p>}
              { !feedback ? (<div className='flex items-center gap-4 mt-6'>
                <motion.button 
                onClick={toggleMic}
                 aria-label={isMicOn?"Mute microphone":"Enable microphone"}
                 disabled={!ready || isAIPlaying || isSubmitting || advancing || timeLeft===0}
                 whileTap={{scale:0.9}}
                className='w-12 h-12 sm:w-14 sm:h-14 flex
                items-center justify-center rounded-full bg-black text-white
                shadow-lg'
                >
                 {isMicOn ? <FaMicrophone size={20}/> :<FaMicrophoneSlash size={20}/>} 
                </motion.button>
                 <motion.button 
                 onClick={submitAnswer}
                 disabled={isSubmitting || !ready || isAIPlaying || advancing}
                 whileTap={{scale:0.95}}
                className='flex-1 bg-emerald-600 text-white py-3 smm:py-4 rounded-2xl shadow-lg
                hover:opacity-90 transition font-semibold disabled:bg-gray-500'
                >
                  {isSubmitting?"Submitting...":"Submit Answer"}
                </motion.button>
              </div>):(
                <motion.div
                initial={{opacity:0}}
                animate={{opacity:1}}
                className='mt-6 bg-emerald-50 border border-emerald-200 p-5
                rounded-2xl shadow-sm'>
                    <p className='text-emerald-700 font-medium mb-4'>
                      {feedback}
                    </p>
                    <button 
                    onClick={handleNext}
                    disabled={isSubmitting || advancing}
                    className='w-full bg-emerald-600 text-white py-3 rounded-xl
                    shadow-md hover:opacity-90 transition flex justify-center items-center
                    gap-1
                    '>Next Question <BsArrowRight size={18}/> </button>
                </motion.div>
              )
              }
            </div>
      </div>
     </div>
    </div>
  )
}

export default Step2Interview
