(()=>{
const $=id=>document.getElementById(id);
const pages={
 overview:{title:'Overview',description:'Your Slither administration workspace.',note:'This is the starting panel. Add your admin tools and controls here as you decide what belongs in it.'},
 players:{title:'Players',description:'Player management and account moderation.',note:'Player tools will go here. No player data or moderation actions are enabled yet.'},
 game:{title:'Game settings',description:'Configure the Slither experience.',note:'Game controls and balancing settings will go here.'},
 tools:{title:'Tools',description:'Extra utilities for Deluxe Slither administrators.',note:'Your additional admin utilities can be added here.'}
};
function close(){$('adminOverlay').style.display='none'}
function open(){
 const auth=window.deluxeSlitherAuth;
 if(!auth?.isAdmin?.()){close();return}
 $('adminOverlay').style.display='grid';
 show('overview');
}
function show(key){
 const page=pages[key]||pages.overview;
 document.querySelectorAll('[data-admin-tab]').forEach(button=>button.classList.toggle('active',button.dataset.adminTab===key));
 $('adminHeading').textContent=page.title;
 $('adminDescription').textContent=page.description;
 $('adminPlaceholder').innerHTML='<div><strong>'+page.title+' workspace</strong><p class="admin-muted">'+page.note+'</p></div>';
}
$('adminEntry').addEventListener('click',open);
$('adminClose').addEventListener('click',close);
$('adminOverlay').addEventListener('click',e=>{if(e.target===$('adminOverlay'))close()});
document.querySelectorAll('[data-admin-tab]').forEach(button=>button.addEventListener('click',()=>show(button.dataset.adminTab)));
addEventListener('keydown',e=>{if(e.key==='Escape')close()});
window.deluxeSlitherAdmin={open,close,show};
})();