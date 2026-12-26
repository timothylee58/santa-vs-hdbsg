import { classicLocation } from '../../shared/mode.js';

const region = 'my';
const url = new URL(location.href);
if (classicLocation(url)) {
  document.getElementById('bootStyle').remove();
  document.getElementById('boot').remove();
  import('./main.js').then(()=>{
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  });
} else {
  import('../../shared/ui.js').then(({mount})=>{
    const game=document.createElement('div');
    game.id='v2';
    document.body.replaceChildren(game);
    mount(region,()=>import('./actors.js'));
  }).catch(error=>{
    console.error(error);
    location.replace('./?mode=classic');
  });
  window.addEventListener('hashchange',()=>{
    if(classicLocation(new URL(location.href))) location.reload();
  });
}
