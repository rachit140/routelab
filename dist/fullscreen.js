(()=>{
 const panel=$('visualization'),button=$('fullscreen');let fallback=false,changing=false;
 const active=()=>document.fullscreenElement===panel||fallback;
 function sync(){const on=active();panel.classList.toggle('expanded-view',on);document.body.classList.toggle('visualization-expanded',on);button.textContent=on?'Exit fullscreen':'Fullscreen';button.setAttribute('aria-pressed',String(on));requestAnimationFrame(()=>map.invalidateSize({pan:true,animate:false}));setTimeout(()=>map.invalidateSize({pan:true,animate:false}),200)}
 button.onclick=async()=>{if(changing)return;changing=true;try{if(document.fullscreenElement===panel)await document.exitFullscreen();else if(fallback)fallback=false;else if(panel.requestFullscreen){try{await panel.requestFullscreen()}catch{fallback=true}}else fallback=true;}finally{changing=false;sync()}};
 document.addEventListener('fullscreenchange',()=>{sync();button.focus({preventScroll:true})});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&fallback){fallback=false;sync();button.focus({preventScroll:true})}});
 new ResizeObserver(()=>map.invalidateSize({pan:true,animate:false})).observe(panel);
})();
