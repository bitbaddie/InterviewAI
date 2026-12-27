export function cookieOptions(){
  const crossSite=process.env.CROSS_SITE_COOKIE==="true";
  return {httpOnly:true,path:"/",secure:crossSite||process.env.NODE_ENV==="production",
    sameSite:crossSite?"none":"lax"};
}
