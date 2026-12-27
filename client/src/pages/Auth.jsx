import React,{useEffect,useRef,useState} from 'react'
import {useNavigate} from 'react-router-dom'
import {GoogleAuthProvider,signInWithCredential,signOut} from 'firebase/auth'
import {auth} from '../utils/firebase'
import {useDispatch} from 'react-redux'
import {setUserData} from '../redux/userSlice'
import {ServerUrl} from '../App'
import axios from 'axios'
import {BsRobot} from 'react-icons/bs'

const local=import.meta.env.DEV && ["localhost","127.0.0.1"].includes(location.hostname)
const key="interviewpilot.webClientId"
const configured=import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim()
const valid=id=>/^\d+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(id)
function initial(){
  if(configured) return configured
  try{return local ? localStorage.getItem(key)||"" : ""}catch{return ""}
}
let loading
function loadGoogle(){
  if(window.google?.accounts?.id) return Promise.resolve()
  if(!loading) loading=new Promise((resolve,reject)=>{
    const script=document.createElement("script")
    script.src="https://accounts.google.com/gsi/client"
    script.async=true
    script.onload=()=>window.google?.accounts?.id ? resolve() : reject()
    script.onerror=()=>reject()
    document.head.appendChild(script)
  }).catch(()=>{loading=null;throw new Error("Google script unavailable")})
  return loading
}
export default function Auth({isModel=false}){
  const dispatch=useDispatch(),navigate=useNavigate()
  const [id,setId]=useState(initial)
  const [error,setError]=useState("")
  const [busy,setBusy]=useState("")
  const [reload,setReload]=useState(0)
  const slot=useRef(null)
  useEffect(()=>{
    if(!auth || !valid(id)) return
    let live=true,working=false
    const target=slot.current
    const timer=setTimeout(()=>{if(live&&!target.querySelector("iframe"))setError("Google’s button could not load. Check access to accounts.google.com and your authorized JavaScript origins.")},12000)
    async function login(response){
      if(!live||working)return
      working=true
      clearTimeout(timer)
      setError("")
      let step="Firebase sign-in"
      setBusy(step)
      try{
        if(!response?.credential) throw new Error()
        const credential=GoogleAuthProvider.credential(response.credential)
        const {user}=await signInWithCredential(auth,credential)
        const idToken=await user.getIdToken()
        if(!live)return
        step="Server login"
        setBusy(step)
        const options={withCredentials:true,timeout:20000}
        const result=await axios.post(ServerUrl+"/api/auth/google",{idToken},options)
        step="Session check"
        if(live)setBusy(step)
        const {data}=await axios.get(ServerUrl+"/api/user/current-user",options)
        if(!data?._id||result.data?._id!==data._id){
          if(live)setError("Session check failed. Check cookies for localhost and the API proxy.")
          return
        }
        dispatch(setUserData(data))
        if(live&&!isModel)navigate("/",{replace:true})
      }catch(e){
        const detail=e?.response?.status ? "HTTP "+e.response.status :
          /^(auth\/[a-z-]+|ERR_[A-Z_]+|ECONNABORTED)$/.test(e?.code) ? e.code : "request failed"
        const hint=step==="Firebase sign-in" ? "Check the OAuth client, Google provider and Firebase API key belong to the same project." :
          e?.response?.status===401 ? "Check the server Firebase project ID." : "Check the backend terminal."
        if(live)setError(step+" failed ("+detail+"). "+hint)
      }finally{
        await signOut(auth).catch(()=>{})
        working=false
        if(live)setBusy("")
      }
    }
    loadGoogle().then(()=>{
      if(!live)return
      const googleId=window.google.accounts.id
      googleId.initialize({client_id:id,callback:login,auto_select:false})
      target.replaceChildren()
      googleId.renderButton(target,{theme:"filled_black",text:"continue_with",size:"large",shape:"pill",width:Math.min(320,target.clientWidth||280)})
    }).catch(()=>{if(live)setError("Google sign-in did not load. Check access to accounts.google.com.")})
    return ()=>{live=false;clearTimeout(timer);target.replaceChildren()}
  },[id,reload,dispatch,navigate,isModel])
  function save(e){
    e.preventDefault()
    const value=e.currentTarget.elements.clientId.value.trim()
    if(!valid(value)||!value.startsWith(auth.app.options.messagingSenderId+"-")){
      setError("Use the Web client ID from this Firebase project ending in .apps.googleusercontent.com.")
      return
    }
    try{localStorage.setItem(key,value)}catch{/* Use this tab only. */}
    setError("")
    setId(value)
  }
  return <div className={isModel?"py-2":"min-h-screen bg-gray-100 flex items-center justify-center p-5"}>
    <div className="bg-white max-w-md mx-auto rounded-3xl p-8 shadow-xl text-center">
      <p className="flex items-center justify-center gap-2 font-bold"><BsRobot/> InterviewPilot.AI</p>
      <h1 className="text-3xl font-bold mt-5 mb-3">Continue with <span className="block text-emerald-600">AI Smart Interview</span></h1>
      <p className="text-sm text-gray-600 mb-5">Sign in to practice interviews and track your progress.</p>
      {!auth ? <p role="alert">Set VITE_FIREBASE_APIKEY in client/.env and restart.</p> :
        !valid(id) ? local&&!configured ? <form onSubmit={save}>
          <label className="text-sm font-semibold">Google Web client ID for local setup
            <input required name="clientId" autoComplete="off" placeholder="348306316482-…apps.googleusercontent.com" className="block my-3 w-full border rounded-lg p-2 font-normal"/>
          </label>
          <p className="text-xs text-gray-500 mb-3">Use the public client ID only. Never enter a client secret.</p>
          <button className="rounded-full bg-black text-white py-2 px-5">Load Google sign-in</button>
        </form> : <p>Configure VITE_GOOGLE_CLIENT_ID and rebuild.</p> :
        <>
          <div className={busy?"hidden":"flex justify-center min-h-10"} ref={slot}/>
          {busy&&<p role="status">{busy}…</p>}
          {local&&!configured&&!busy&&<button className="text-xs mt-4 underline text-gray-500" onClick={()=>{
            try{localStorage.removeItem(key)}catch{/* Storage unavailable */}
            setId("");setError("")
          }}>Change Web client ID</button>}
        </>}
      {error&&<p className="text-red-700 text-sm mt-3" role="alert">{error}</p>}
      {error&&valid(id)&&!busy&&<button className="underline mt-2" onClick={()=>{setError("");setReload(x=>x+1)}}>Reload sign-in</button>}
    </div>
  </div>
}
