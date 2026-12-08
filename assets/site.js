(function(){
  "use strict";
  var d=document, reduce=matchMedia("(prefers-reduced-motion: reduce)").matches, fine=matchMedia("(pointer: fine)").matches;
  var hd=d.querySelector("header.site");
  function sc(){hd.classList.toggle("scrolled",scrollY>8)} addEventListener("scroll",sc,{passive:true}); sc();
  var m=d.getElementById("menu"), nav=d.getElementById("nav");
  if(m){m.addEventListener("click",function(){var o=nav.classList.toggle("open");m.setAttribute("aria-expanded",o);m.textContent=o?"✕":"☰"});
    nav.addEventListener("click",function(e){if(e.target.closest("a")){nav.classList.remove("open");m.setAttribute("aria-expanded","false");m.textContent="☰"}})}
  /* smooth reveals */
  var rv=d.querySelectorAll(".reveal");
  if("IntersectionObserver" in window&&!reduce){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}})},{threshold:.12});rv.forEach(function(x){io.observe(x)})}
  else rv.forEach(function(x){x.classList.add("in")});
  /* portfolio bars */
  var pl=d.querySelector(".player");
  if(pl){var fill=function(){pl.querySelectorAll("[data-w]").forEach(function(b){b.style.width=b.getAttribute("data-w")})};
    if("IntersectionObserver" in window){var bo=new IntersectionObserver(function(es){if(es[0].isIntersecting){fill();bo.disconnect()}},{threshold:.3});bo.observe(pl)}else fill()}
  /* audience tabs (also open from #students / #parents / #schools links) */
  var tabs=[].slice.call(d.querySelectorAll("[role=tab]"));
  function pick(t,focus){tabs.forEach(function(x){var on=x===t;x.setAttribute("aria-selected",on);x.tabIndex=on?0:-1;d.getElementById(x.getAttribute("aria-controls")).hidden=!on});if(focus)t.focus()}
  tabs.forEach(function(t,i){t.addEventListener("click",function(){pick(t)});
    t.addEventListener("keydown",function(e){var k=e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0;if(k)pick(tabs[(i+k+tabs.length)%tabs.length],true)})});
  function fromHash(){var h=location.hash.slice(1),t=d.getElementById("t-"+h);if(t){pick(t);var a=d.getElementById("audiences");if(a)setTimeout(function(){a.scrollIntoView({behavior:reduce?"auto":"smooth"})},30)}}
  addEventListener("hashchange",fromHash);fromHash();
  /* gentle card tilt (desktop only) */
  if(fine&&!reduce){d.querySelectorAll(".tilt").forEach(function(c){
    c.addEventListener("pointermove",function(e){var r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;c.style.transform="perspective(900px) rotateY("+(x*4)+"deg) rotateX("+(-y*4)+"deg) translateY(-3px)"});
    c.addEventListener("pointerleave",function(){c.style.transform=""})})}
  /* small confetti, form submit only */
  function confetti(x,y){if(reduce)return;var cv=d.createElement("canvas");cv.id="confetti";d.body.appendChild(cv);var c=cv.getContext("2d"),dpr=devicePixelRatio||1;cv.width=innerWidth*dpr;cv.height=innerHeight*dpr;c.setTransform(dpr,0,0,dpr,0,0);
    var cols=["#f26b21","#f5b82e","#2f9a55","#2f7fc8","#1a2a4f"],p=[];for(var i=0;i<70;i++){var a=Math.random()*6.28,s=3+Math.random()*7;p.push({x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-5,w:5+Math.random()*5,r:Math.random()*6,v:(Math.random()-.5)*.3,c:cols[i%5],l:0})}
    (function f(){c.clearRect(0,0,innerWidth,innerHeight);p.forEach(function(q){q.l++;q.vy+=.26;q.vx*=.985;q.x+=q.vx;q.y+=q.vy;q.r+=q.v;c.save();c.translate(q.x,q.y);c.rotate(q.r);c.fillStyle=q.c;c.fillRect(-q.w/2,-q.w/2,q.w,q.w*.6);c.restore()});
      if(p[0].l<110)requestAnimationFrame(f);else cv.remove()})()}
  var form=d.getElementById("cf");
  if(form)form.addEventListener("submit",function(e){e.preventDefault();
    if(!form.checkValidity()){form.reportValidity();return}
    var fd=new FormData(form),role=fd.get("role")||"Visitor",L=[];fd.forEach(function(v,k){if(v&&k!=="role")L.push(k+": "+v)});
    var sub="Promethia enquiry ("+role+")"+(fd.get("Organisation")?" - "+fd.get("Organisation"):""),body="Hi Promethia team,\n\nI am a: "+role+"\n"+L.join("\n")+"\n\nThanks!";
    var href="mailto:"+form.getAttribute("data-mailto")+"?subject="+encodeURIComponent(sub)+"&body="+encodeURIComponent(body);
    var r=form.getBoundingClientRect();confetti(r.left+r.width/2,r.top+r.height/2);
    d.getElementById("done").classList.add("show");d.getElementById("again").href=href;setTimeout(function(){location.href=href},600)});
})();
