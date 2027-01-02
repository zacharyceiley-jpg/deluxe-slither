(()=>{
const $=id=>document.getElementById(id);
const client=window.supabase.createClient(window.SUD_CONFIG.supabaseUrl,window.SUD_CONFIG.supabasePublishableKey,{
  auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}
});
let currentUser=null,session=null;

const saveEndpoint='https://eixwaavbpuqllhenoagz.supabase.co/functions/v1/snake-player-save';
let saveTimer=null,cloudReady=false;
async function cloudRequest(method,body){
  if(!session?.access_token)throw new Error('Sign in to your Deluxe account first.');
  const response=await fetch(saveEndpoint,{method,headers:{'Authorization':'Bearer '+session.access_token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.error||'Cloud save request failed.');
  return result.save;
}
async function loadSave(){
  if(!session?.user)return null;
  try{
    const save=await cloudRequest('GET');
    if(save){
      localStorage.setItem('ds_coins',String(save.coins||0));
      localStorage.setItem('ds_skin',save.selected_snake||'Ocean');
      if(typeof window.applySnakeCloudSave==='function')window.applySnakeCloudSave(save);
    }else if(typeof window.getSnakeLocalSave==='function'){
      await cloudRequest('PUT',window.getSnakeLocalSave());
    }
    cloudReady=true;
    return save;
  }catch(error){console.warn('Snake cloud load failed:',error);return null}
}
async function saveState(data){
  if(!session?.user)return false;
  try{await cloudRequest('PUT',data);cloudReady=true;return true}
  catch(error){console.warn('Snake cloud save failed:',error);return false}
}
function queueSave(data){
  if(!session?.user)return;
  clearTimeout(saveTimer);
  saveTimer=setTimeout(()=>saveState(data),700);
}

function hasAdminRole(user,profile){const values=[user?.app_metadata?.role,user?.app_metadata?.roles,profile?.role,profile?.roles,profile?.account_role,profile?.user_role].flat().filter(Boolean).map(v=>String(v).toLowerCase().replace(/[ _-]/g,''));return values.includes('admin')||values.includes('administrator')}
function message(text,good=false){const el=$('authMessage');el.textContent=text;el.style.color=good?'#21875d':''}
function openAuth(){
  $('authOverlay').style.display='grid';
  $('authForm').hidden=!!currentUser;
  $('signedInPanel').hidden=!currentUser;
  $('authTitle').textContent=currentUser?'Deluxe account':'Sign in to Deluxe';
  $('authSubtitle').textContent=currentUser?'Your Deluxe account is connected to this game.':'Use your existing Secret Unblocked Deluxe account.';
  $('signedInText').textContent=currentUser?'Signed in as '+(currentUser.username||currentUser.email||'Deluxe member')+'.':'';
  message('');
}
function closeAuth(){$('authOverlay').style.display='none';message('')}
async function refreshUser(nextSession){
  session=nextSession||null;
  if(!session?.user){currentUser=null;$('accountButton').textContent='SIGN IN';window.deluxeSlitherAuth={client,getUser:()=>null,getSession:()=>null,isAdmin:()=>false};return}
  const user=session.user;
  let username=user.email||'Deluxe member';
  const {data:profile}=await client.from('profiles').select('*').eq('id',user.id).maybeSingle();
  if(profile?.username)username=profile.username;
  const isAdmin=hasAdminRole(user,profile);
  currentUser={id:user.id,email:user.email||'',username,isAdmin};
  $('accountButton').textContent=username.toUpperCase();
  
  window.deluxeSlitherAuth={client,getUser:()=>currentUser,getSession:()=>session,isAdmin:()=>!!currentUser?.isAdmin,loadSave,saveState,queueSave};
  await loadSave();
}
$('accountButton').addEventListener('click',openAuth);
$('authClose').addEventListener('click',closeAuth);
$('authDone').addEventListener('click',closeAuth);
$('authOverlay').addEventListener('click',e=>{if(e.target===$('authOverlay'))closeAuth()});
$('authSubmit').addEventListener('click',async()=>{
  const email=$('authEmail').value.trim(),password=$('authPassword').value;
  if(!email||!password){message('Enter your Deluxe email and password.');return}
  $('authSubmit').disabled=true;message('Signing in…');
  const {data,error}=await client.auth.signInWithPassword({email,password});
  $('authSubmit').disabled=false;
  if(error){message(error.message);return}
  await refreshUser(data.session);
  message('Deluxe account connected!',true);
  setTimeout(closeAuth,500);
});
$('authSignOut').addEventListener('click',async()=>{
  $('authSignOut').disabled=true;
  const {error}=await client.auth.signOut();
  $('authSignOut').disabled=false;
  if(error){message(error.message);return}
  await refreshUser(null);openAuth();message('Signed out.');
});
client.auth.onAuthStateChange((_event,nextSession)=>{setTimeout(()=>refreshUser(nextSession),0)});
client.auth.getSession().then(({data})=>refreshUser(data.session));
window.deluxeSlitherAuth={client,getUser:()=>currentUser,getSession:()=>session,loadSave,saveState,queueSave};
})();