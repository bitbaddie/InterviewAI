import React from 'react'
import { Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import Auth from './pages/Auth'
import { useEffect } from 'react'
import axios from 'axios'
import { useDispatch } from 'react-redux'
import { setUserData } from './redux/userSlice'
import InterviewPage from './pages/InterviewPage'
import InterviewHistory from './pages/InterviewHistory'
import Pricing from './pages/Pricing'
import InterviewReport from './pages/InterviewReport'
import Step3Report from './components/Step3Report'

export const ServerUrl=import.meta.env.VITE_API_URL || "";

const App = () => {
  const dispatch=useDispatch();
  const [loading,setLoading]=React.useState(true);
  useEffect(()=>{
    const controller=new AbortController();
    const getUser=async()=>{
      try {
      let result=await axios.get(ServerUrl+"/api/user/current-user",{
      withCredentials:true,signal:controller.signal,timeout:10000,
    });
    // console.log(result.data);
     dispatch(setUserData(result.data));
      } catch (error) {
        if(!axios.isCancel(error)) console.warn("Session check failed",error.response?.status);
      } finally {
        if(!controller.signal.aborted) setLoading(false);
      }
    }
    getUser();
    return ()=>controller.abort();
  },[dispatch])
  if(loading) return <main role="status" className="p-10 text-center">Loading InterviewPilot…</main>;
  return (
   <Routes>
    <Route path='/' element={<Home/>}/>
    <Route path='/auth' element={<Auth/>}/>
    <Route path='/interview' element={<InterviewPage/>}/>
    <Route path='/history' element={<InterviewHistory/>}/>
    <Route path='/pricing' element={<Pricing/>}/>
    <Route path='/report/:id' element={<InterviewReport/>}/>
   </Routes>
  )
}

export default App
