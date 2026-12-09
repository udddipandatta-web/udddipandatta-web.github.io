(function(){
  // split hero letters
  document.querySelectorAll('.hero h1 .w').forEach(function(w,wi){
    var t=w.textContent; w.textContent='';
    t.split('').forEach(function(c,i){var s=document.createElement('span');s.textContent=c;s.style.transform='translateY(105%)';s.style.transition='transform 1.1s cubic-bezier(.2,.8,.2,1) '+(0.7+(wi*5+i)*0.045)+'s';w.appendChild(s);});
  });
  requestAnimationFrame(function(){requestAnimationFrame(function(){document.querySelectorAll('.hero h1 .w>span').forEach(function(s){s.style.transform='none'})})});
  // story words
  var line=document.querySelector('.story .line'),words=[];
  (function wrap(node){
    Array.prototype.slice.call(node.childNodes).forEach(function(n){
      if(n.nodeType===3){var f=document.createDocumentFragment();n.textContent.split(/(\s+)/).forEach(function(p){if(!p)return;if(/^\s+$/.test(p)){f.appendChild(document.createTextNode(p));return}var s=document.createElement('span');s.className='wd';s.textContent=p;words.push(s);f.appendChild(s)});node.replaceChild(f,n)}
      else wrap(n);
    });
  })(line);
  // stagger delays inside each container
  document.querySelectorAll('.dish,.index,.end,.story').forEach(function(sec){
    sec.querySelectorAll('.rv').forEach(function(el,i){el.style.transitionDelay=(0.12+i*0.1)+'s'});
  });
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');var fr=e.target.querySelector&&e.target.querySelector(':scope>.frame');if(fr)fr.classList.add('in');
    if(e.target===line){words.forEach(function(w,i){setTimeout(function(){w.classList.add('on')},150+i*75)})}
    io.unobserve(e.target)}})},{threshold:.18,rootMargin:'0px 0px -6% 0px'});
  document.querySelectorAll('.rv,.dish').forEach(function(el){io.observe(el)});io.observe(line);
  // river progress + parallax
  var fill=document.querySelector('#nav .fill'),dishes=document.querySelectorAll('.dish'),imgs=document.querySelectorAll('.frame img'),ticking=false;
  function onScroll(){ticking=false;
    var first=dishes[0].offsetTop-innerHeight*.6,last=dishes[dishes.length-1].offsetTop;
    var p=Math.max(0,Math.min(1,(scrollY-first)/(last-first)));fill.style.width=(p*100)+'%';
    imgs.forEach(function(im){var r=im.parentNode.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;var c=(r.top+r.height/2-innerHeight/2);im.style.setProperty('--py',(-7-c*0.04)+'%')});
  }
  addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(onScroll)}},{passive:true});onScroll();
})();
