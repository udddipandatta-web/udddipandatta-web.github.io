(function(){var v=document.getElementById('v'),b=document.getElementById('s');
function on(){v.muted=false;v.volume=1;var p=v.play();if(p&&p.catch)p.catch(function(){});b.hidden=true;}
b.addEventListener('click',on);v.addEventListener('click',function(){if(v.muted)on();else if(v.paused)v.play();else v.pause();});
var p=v.play();if(p&&p.catch)p.catch(function(){});})();
