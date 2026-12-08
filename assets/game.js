/* Promethia site: XP, badges, haptics, sounds, confetti and small surprises.
   Progress is stored only in this browser (localStorage). No tracking. */
(function(){
  "use strict";
  var doc=document, root=doc.documentElement;
  var reduce=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer=window.matchMedia&&window.matchMedia("(pointer: fine)").matches;
  var PAGE=doc.body.getAttribute("data-page")||"home";

  /* ---------- state ---------- */
  var KEY="promethia_play_v1";
  var S={xp:0,badges:{},seen:{},pages:{},sound:false,flips:{},faqs:{},path:null};
  try{var raw=localStorage.getItem(KEY); if(raw){var o=JSON.parse(raw); for(var k in o) S[k]=o[k];}}catch(e){}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}

  var BADGES=[
    ["first-spark","🔥","First Spark","Arrived at Promethia"],
    ["path-picker","🧭","Path Picker","Chose your path"],
    ["rote-breaker","🧱","Rote Breaker","Switched on Promethia mode"],
    ["world-explorer","🌍","World Explorer","Flipped all five worlds"],
    ["boss-level","🎤","Boss Level","Found the best part of a session"],
    ["value-keeper","💎","Value Keeper","Maxed out three values"],
    ["portfolio-peek","📒","Portfolio Peek","Peeked at a sample portfolio"],
    ["smart-planner","🧮","Smart Planner","Checked the plans"],
    ["curious-mind","❓","Curious Mind","Opened three questions"],
    ["page-hopper","🗺️","Page Hopper","Visited Students, Parents and Schools"],
    ["big-thinker","💡","Big Thinker","Finished the Spark Challenge"],
    ["message-sent","📨","Message Sent","Wrote to the team"],
    ["scroll-champ","🏁","Scroll Champion","Reached the end of a page"],
    ["tap-master","🎯","Tap Master","Found the logo trick"],
    ["secret-spark","✨","Secret Spark","Found a hidden spell (hint: a fiery word)"]
  ];
  var LEVELS=["Spark","Ember","Flame","Torch","Beacon","Supernova"];

  /* ---------- sound (muted by default) ---------- */
  var actx=null;
  function tone(freq,dur,type,vol,delay){
    if(!S.sound) return;
    try{
      actx=actx||new (window.AudioContext||window.webkitAudioContext)();
      var t=actx.currentTime+(delay||0), o=actx.createOscillator(), g=actx.createGain();
      o.type=type||"square"; o.frequency.setValueAtTime(freq,t);
      g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol||0.05,t+0.01); g.gain.exponentialRampToValueAtTime(0.0001,t+(dur||0.08));
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t+(dur||0.08)+0.02);
    }catch(e){}
  }
  var sfx={
    click:function(){tone(520,0.05,"square",0.03)},
    flip:function(){tone(380,0.06,"triangle",0.05);tone(640,0.07,"triangle",0.05,0.05)},
    xp:function(){tone(880,0.06,"square",0.03)},
    badge:function(){[523,659,784,1046].forEach(function(f,i){tone(f,0.12,"square",0.04,i*0.08)})},
    level:function(){[392,523,659,784,1046,1318].forEach(function(f,i){tone(f,0.14,"triangle",0.06,i*0.07)})},
    oops:function(){tone(200,0.12,"sawtooth",0.03)}
  };

  /* ---------- haptics ---------- */
  var acted=false; ["pointerdown","keydown","touchstart"].forEach(function(t){addEventListener(t,function(){acted=true},{capture:true,passive:true})});
  function buzz(p){ try{ var ua=navigator.userActivation; if(!(ua?ua.hasBeenActive:acted)) return; if(navigator.vibrate) navigator.vibrate(p); }catch(e){} }

  /* ---------- HUD ---------- */
  var lvlEl=doc.getElementById("hud-lvl"), barEl=doc.getElementById("hud-bar"), xpEl=doc.getElementById("hud-xp"), cntEl=doc.getElementById("badge-count");
  function level(){return Math.floor(S.xp/100)+1}
  function hud(){
    var l=level(), name=LEVELS[Math.min(l-1,LEVELS.length-1)];
    if(lvlEl) lvlEl.textContent="Lv "+l+" · "+name;
    if(barEl) barEl.style.transform="scaleX("+((S.xp%100)/100)+")";
    if(xpEl) xpEl.textContent=(S.xp%100)+" / 100 XP";
    var n=Object.keys(S.badges).length;
    if(cntEl){cntEl.textContent=n; cntEl.hidden=n===0;}
  }

  /* ---------- toasts / xp pop ---------- */
  var toastBox=doc.createElement("div"); toastBox.className="toasts"; toastBox.setAttribute("aria-live","polite"); doc.body.appendChild(toastBox);
  function toast(icon,small,text){
    var t=doc.createElement("div"); t.className="toast";
    t.innerHTML='<div class="tb">'+icon+'</div><div><small>'+small+'</small>'+text+'</div>';
    toastBox.appendChild(t); while(toastBox.children.length>2) toastBox.firstChild.remove();
    setTimeout(function(){t.classList.add("out"); setTimeout(function(){t.remove()},400)},2800);
  }
  function pop(n,x,y){
    if(reduce||x==null) return;
    var p=doc.createElement("div"); p.className="xp-pop"; p.textContent="+"+n+" XP";
    p.style.left=x+"px"; p.style.top=(y-10)+"px"; doc.body.appendChild(p); setTimeout(function(){p.remove()},1000);
  }
  function addXP(n,x,y){
    var before=level(); S.xp+=n; save(); hud(); pop(n,x,y); sfx.xp();
    if(level()>before){
      var name=LEVELS[Math.min(level()-1,LEVELS.length-1)];
      setTimeout(function(){toast("⬆️","Level up!","You're now Lv "+level()+" · "+name); sfx.level(); buzz([20,60,20,60,40]); confetti(window.innerWidth/2,window.innerHeight/3,120);},350);
    }
  }
  function unlock(id){
    if(S.badges[id]) return false;
    var b=BADGES.filter(function(x){return x[0]===id})[0]; if(!b) return false;
    S.badges[id]=Date.now(); save();
    setTimeout(function(){toast(b[1],"Badge unlocked",b[2]); sfx.badge(); buzz([15,40,15]); addXP(25); renderBadges();},250);
    return true;
  }
  window.PromethiaPlay={addXP:addXP,unlock:unlock,buzz:buzz,sfx:sfx};

  /* ---------- confetti ---------- */
  var cv=null,cx=null,parts=[],raf=null;
  function confetti(x,y,count){
    if(reduce) return;
    if(!cv){cv=doc.createElement("canvas"); cv.id="confetti"; doc.body.appendChild(cv); cx=cv.getContext("2d");}
    var dpr=window.devicePixelRatio||1; cv.width=innerWidth*dpr; cv.height=innerHeight*dpr; cx.setTransform(dpr,0,0,dpr,0,0);
    var cols=["#f26b21","#f5b82e","#3d9a40","#2f7fc8","#d8437c","#7b5cd6","#1a2a4f"];
    for(var i=0;i<(count||80);i++){
      var a=Math.random()*Math.PI*2, s=4+Math.random()*8;
      parts.push({x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-6,w:6+Math.random()*7,h:6+Math.random()*7,c:cols[i%cols.length],r:Math.random()*6,vr:(Math.random()-.5)*.4,life:0});
    }
    if(!raf) raf=requestAnimationFrame(tick);
  }
  function tick(){
    cx.clearRect(0,0,innerWidth,innerHeight);
    parts=parts.filter(function(p){return p.life<160&&p.y<innerHeight+40});
    parts.forEach(function(p){p.life++;p.vy+=0.28;p.vx*=0.985;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;
      cx.save();cx.translate(p.x,p.y);cx.rotate(p.r);cx.fillStyle=p.c;cx.fillRect(-p.w/2,-p.h/2,p.w,p.h);cx.strokeStyle="rgba(26,42,79,.6)";cx.lineWidth=1;cx.strokeRect(-p.w/2,-p.h/2,p.w,p.h);cx.restore();});
    if(parts.length) raf=requestAnimationFrame(tick); else {raf=null; cx.clearRect(0,0,innerWidth,innerHeight);}
  }
  window.PromethiaPlay.confetti=confetti;

  /* ---------- universal tap feedback ---------- */
  doc.addEventListener("pointerdown",function(e){
    var el=e.target.closest(".btn,.path,.icon-btn,.tab,.value,.mg-opt,.switch button,.role-pick label,.flip,.faq summary,.nav a,.pg");
    if(!el) return; buzz(8); sfx.click();
  },{passive:true});
  doc.addEventListener("click",function(e){
    var c=e.target.closest("[data-confetti]"); if(c){confetti(e.clientX||innerWidth/2,e.clientY||innerHeight/2,70); buzz([10,30,10]);}
  });

  /* ---------- sound toggle ---------- */
  var sb=doc.getElementById("sound-btn");
  function soundUI(){ if(!sb) return; sb.textContent=S.sound?"🔊":"🔇"; sb.setAttribute("aria-pressed",S.sound?"true":"false"); sb.title=S.sound?"Sounds on":"Sounds off"; sb.setAttribute("aria-label",S.sound?"Turn sounds off":"Turn sounds on"); }
  if(sb) sb.addEventListener("click",function(){S.sound=!S.sound; save(); soundUI(); sfx.badge();});
  soundUI();

  /* ---------- mobile menu ---------- */
  var mb=doc.getElementById("menu-btn"), nav=doc.getElementById("nav");
  if(mb&&nav){mb.addEventListener("click",function(){var o=nav.classList.toggle("open"); mb.setAttribute("aria-expanded",o?"true":"false"); mb.textContent=o?"✕":"☰";});
    nav.addEventListener("click",function(e){if(e.target.closest("a")){nav.classList.remove("open"); mb.setAttribute("aria-expanded","false"); mb.textContent="☰";}});}

  /* ---------- scroll progress ---------- */
  var sbar=doc.querySelector(".scrollbar"), champ=false;
  function onScroll(){
    var h=root.scrollHeight-innerHeight, p=h>0?Math.min(1,scrollY/h):0;
    if(sbar) sbar.style.transform="scaleX("+p+")";
    if(p>0.97&&!champ){champ=true; unlock("scroll-champ");}
  }
  addEventListener("scroll",onScroll,{passive:true}); onScroll();

  /* ---------- section quests + reveals ---------- */
  if("IntersectionObserver" in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(en){
      if(!en.isIntersecting) return;
      var el=en.target;
      if(el.classList.contains("reveal")){el.classList.add("in"); io.unobserve(el); return;}
      var key=PAGE+"#"+(el.id||"x"); io.unobserve(el);
      if(!S.seen[key]){S.seen[key]=1; save(); addXP(10);}
      var b=el.getAttribute("data-badge"); if(b) unlock(b);
      if(el.hasAttribute("data-promo")) currentHint=el.getAttribute("data-promo");
    })},{threshold:0.35});
    doc.querySelectorAll("[data-quest]").forEach(function(s){io.observe(s)});
    doc.querySelectorAll(".reveal").forEach(function(s){io.observe(s)});
    var hintIO=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting) currentHint=en.target.getAttribute("data-promo");})},{threshold:0.5});
    doc.querySelectorAll("[data-promo]").forEach(function(s){hintIO.observe(s)});
  } else { doc.querySelectorAll(".reveal").forEach(function(s){s.classList.add("in")}); }

  /* ---------- counters (real numbers only) ---------- */
  function countUp(el){
    var to=+el.getAttribute("data-count"), pre=el.getAttribute("data-pre")||"", suf=el.getAttribute("data-suf")||"", fmt=el.hasAttribute("data-inr");
    function f(n){return pre+(fmt?n.toLocaleString("en-IN"):n)+suf}
    if(reduce){el.textContent=f(to);return}
    var t0=null,d=1100; function st(ts){t0=t0||ts; var k=Math.min(1,(ts-t0)/d), e=1-Math.pow(1-k,3); el.textContent=f(Math.round(to*e)); if(k<1) requestAnimationFrame(st);} requestAnimationFrame(st);
  }
  if("IntersectionObserver" in window){
    var cio=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){countUp(en.target);cio.unobserve(en.target)}})},{threshold:.6});
    doc.querySelectorAll("[data-count]").forEach(function(c){cio.observe(c)});
  }

  /* ---------- tilt ---------- */
  if(finePointer&&!reduce){
    doc.querySelectorAll(".tilt").forEach(function(c){
      c.addEventListener("pointermove",function(e){var r=c.getBoundingClientRect(), x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5;
        c.style.transform="perspective(700px) rotateY("+(x*10)+"deg) rotateX("+(-y*10)+"deg) translateY(-3px)";});
      c.addEventListener("pointerleave",function(){c.style.transform=""});
    });
  }

  /* ---------- path chooser ---------- */
  doc.querySelectorAll("[data-path]").forEach(function(a){
    if(S.path===a.getAttribute("data-path")) a.classList.add("picked");
    a.addEventListener("click",function(e){
      var href=a.getAttribute("href"); S.path=a.getAttribute("data-path"); save();
      var first=unlock("path-picker");
      confetti(e.clientX||innerWidth/2,e.clientY||innerHeight/2,60);
      if(first&&href&&href.charAt(0)!=="#"){e.preventDefault(); setTimeout(function(){location.href=href},700);}
    });
  });

  /* ---------- page visits ---------- */
  S.pages[PAGE]=1; save();
  if(S.pages.students&&S.pages.parents&&S.pages.schools) unlock("page-hopper");

  /* ---------- flip cards ---------- */
  doc.querySelectorAll(".flip").forEach(function(f){
    f.addEventListener("click",function(e){
      if(e.target.closest("a")) return;
      var on=f.classList.toggle("on"); f.setAttribute("aria-pressed",on?"true":"false"); sfx.flip();
      var id=f.getAttribute("data-world");
      if(id&&!S.flips[id]){S.flips[id]=1; save(); addXP(5,e.clientX,e.clientY);}
      var need=["make","biz","ai","research","design"];
      if(need.every(function(k){return S.flips[k]})) unlock("world-explorer");
    });
  });

  /* ---------- rote vs real ---------- */
  var rvr=doc.querySelector(".rvr");
  if(rvr){
    var btns=rvr.querySelectorAll(".switch button");
    function setMode(m){
      rvr.classList.toggle("is-rote",m==="rote");
      btns.forEach(function(b){b.setAttribute("aria-pressed",b.getAttribute("data-mode")===m?"true":"false")});
      rvr.querySelectorAll("[data-rote]").forEach(function(li){
        li.querySelector(".t").textContent=li.getAttribute(m==="rote"?"data-rote":"data-real");
        li.querySelector(".ic").textContent=li.getAttribute(m==="rote"?"data-ri":"data-ei");
      });
      var cap=rvr.querySelector(".rvr-caption"); if(cap) cap.textContent=m==="rote"?"Rote mode: zzz… Try the other button! 😴":"Promethia mode: kids think, make, speak and grow. 🚀";
    }
    btns.forEach(function(b){b.addEventListener("click",function(e){var m=b.getAttribute("data-mode"); setMode(m); if(m==="rote"){sfx.oops(); buzz(40); rvr.classList.add("shake"); setTimeout(function(){rvr.classList.remove("shake")},420);} else {confetti(e.clientX,e.clientY,50); unlock("rote-breaker");}})});
    setMode("rote");
  }

  /* ---------- values skill tree ---------- */
  doc.querySelectorAll(".value").forEach(function(v){
    v.addEventListener("click",function(e){
      var pips=v.querySelectorAll(".pips i"), n=v.querySelectorAll(".pips i.on").length;
      if(n<pips.length){pips[n].classList.add("on"); addXP(3,e.clientX,e.clientY); if(n+1===pips.length){v.classList.add("maxed"); confetti(e.clientX,e.clientY,40);}}
      else {v.classList.add("shake"); setTimeout(function(){v.classList.remove("shake")},420);}
      if(doc.querySelectorAll(".value.maxed").length>=3) unlock("value-keeper");
    });
  });

  /* ---------- tabs (portfolio) ---------- */
  doc.querySelectorAll("[role=tablist]").forEach(function(list){
    var tabs=list.querySelectorAll("[role=tab]");
    tabs.forEach(function(t,i){
      t.addEventListener("click",function(){
        tabs.forEach(function(x){x.setAttribute("aria-selected","false"); x.tabIndex=-1; var p=doc.getElementById(x.getAttribute("aria-controls")); if(p) p.hidden=true;});
        t.setAttribute("aria-selected","true"); t.tabIndex=0; var p=doc.getElementById(t.getAttribute("aria-controls")); if(p) p.hidden=false;
        unlock("portfolio-peek");
      });
      t.addEventListener("keydown",function(e){var d=e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0; if(d){var n=tabs[(i+d+tabs.length)%tabs.length]; n.focus(); n.click();}});
    });
  });
  if("IntersectionObserver" in window){
    var bio=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.querySelectorAll("[data-w]").forEach(function(b){b.style.width=b.getAttribute("data-w")}); bio.unobserve(en.target);}})},{threshold:.4});
    doc.querySelectorAll(".player").forEach(function(p){bio.observe(p)});
  }

  /* ---------- FAQ ---------- */
  doc.querySelectorAll(".faq details").forEach(function(d,i){
    d.addEventListener("toggle",function(){
      if(!d.open) return; var k=PAGE+i;
      if(!S.faqs[k]){S.faqs[k]=1; save(); addXP(5);}
      if(Object.keys(S.faqs).length>=3) unlock("curious-mind");
    });
  });

  /* ---------- Spark Challenge (no right answers) ---------- */
  var mg=doc.getElementById("spark-game");
  if(mg){
    var Q=JSON.parse(doc.getElementById("spark-data").textContent), qi=0;
    var qEl=mg.querySelector(".mg-q"), oEl=mg.querySelector(".mg-opts"), rEl=mg.querySelector(".mg-reply"), rt=mg.querySelector(".mg-reply p"), nx=mg.querySelector(".mg-next"), pg=mg.querySelector(".mg-prog");
    pg.innerHTML=Q.map(function(){return "<i></i>"}).join("");
    function show(){
      var q=Q[qi]; qEl.textContent=q.q; rEl.classList.remove("show"); nx.hidden=true;
      oEl.innerHTML=""; q.o.forEach(function(o){var b=doc.createElement("button"); b.type="button"; b.className="mg-opt"; b.textContent=o; oEl.appendChild(b);
        b.addEventListener("click",function(e){oEl.querySelectorAll(".mg-opt").forEach(function(x){x.classList.remove("chosen")}); b.classList.add("chosen");
          rt.textContent=q.r; rEl.classList.add("show"); addXP(5,e.clientX,e.clientY); pg.children[qi].classList.add("on");
          if(qi<Q.length-1){nx.hidden=false; nx.textContent="Next question →";} else {nx.hidden=false; nx.textContent="Play again ↺"; unlock("big-thinker"); confetti(e.clientX,e.clientY,90);} });
      });
    }
    nx.addEventListener("click",function(){ if(qi<Q.length-1){qi++;} else {qi=0; Array.prototype.forEach.call(pg.children,function(c){c.classList.remove("on")});} show(); });
    show();
  }

  /* ---------- contact form -> opens email app ---------- */
  doc.querySelectorAll("form[data-mailto]").forEach(function(form){
    form.addEventListener("submit",function(e){
      e.preventDefault();
      if(!form.checkValidity()){form.reportValidity(); sfx.oops(); buzz([30,40,30]); form.classList.add("shake"); setTimeout(function(){form.classList.remove("shake")},420); return;}
      var fd=new FormData(form), lines=[], role=fd.get("role")||"Visitor";
      fd.forEach(function(v,k){ if(v&&k!=="role") lines.push(k+": "+v); });
      var subject="Promethia enquiry ("+role+")"+(fd.get("Organisation")?" - "+fd.get("Organisation"):"");
      var body="Hi Promethia team,\n\nI am a: "+role+"\n"+lines.join("\n")+"\n\nThanks!";
      var href="mailto:"+form.getAttribute("data-mailto")+"?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body);
      var r=form.getBoundingClientRect(); confetti(r.left+r.width/2,r.top+r.height/2,140); buzz([20,50,20,50,60]);
      unlock("message-sent");
      var done=doc.getElementById(form.getAttribute("data-done")); if(done){done.classList.add("show"); var a=done.querySelector("a.mail-again"); if(a) a.href=href;}
      setTimeout(function(){location.href=href},600);
    });
  });

  /* ---------- badges drawer ---------- */
  var dlg=doc.getElementById("badge-drawer");
  function renderBadges(){
    var g=doc.getElementById("badge-grid"); if(!g) return;
    g.innerHTML=BADGES.map(function(b){var got=!!S.badges[b[0]]; return '<div class="badge'+(got?'':' locked')+'"><div class="bi" aria-hidden="true">'+(got?b[1]:"🔒")+'</div><b>'+b[2]+'</b><span>'+b[3]+'</span><span class="sr">'+(got?"Unlocked":"Locked")+'</span></div>'}).join("");
    var s=doc.getElementById("badge-sum"); if(s) s.textContent=Object.keys(S.badges).length+" of "+BADGES.length+" badges · "+S.xp+" XP total";
  }
  var tb=doc.getElementById("trophy-btn");
  if(tb&&dlg){tb.addEventListener("click",function(){renderBadges(); if(dlg.showModal) dlg.showModal(); else dlg.setAttribute("open","");});
    dlg.querySelectorAll("[data-close]").forEach(function(c){c.addEventListener("click",function(){dlg.close()})});
    dlg.addEventListener("click",function(e){if(e.target===dlg) dlg.close()});}
  doc.querySelectorAll("[data-reset]").forEach(function(r){r.addEventListener("click",function(){ if(confirm("Reset your XP and badges on this device?")){S={xp:0,badges:{},seen:{},pages:{},sound:S.sound,flips:{},faqs:{},path:null}; save(); hud(); renderBadges(); toast("↺","Fresh start","Progress reset. Go explore!");}})});

  /* ---------- Promo guide (asks questions, never gives answers) ---------- */
  var currentHint=null;
  var pgBtn=doc.getElementById("promo-btn"), pgB=doc.getElementById("promo-bubble");
  var fallback=["What's one thing you'd love to build this year?","Which path will you pick: student, parent or school?","What would happen if mistakes counted as XP?"];
  function say(t){ if(!pgB) return; pgB.innerHTML='<small>Promo asks</small>'+t; pgB.classList.remove("show"); void pgB.offsetWidth; pgB.classList.add("show"); clearTimeout(say.t); say.t=setTimeout(function(){pgB.classList.remove("show")},7000); }
  if(pgBtn){pgBtn.addEventListener("click",function(e){ say(currentHint||fallback[Math.floor(Math.random()*fallback.length)]); addXP(2,e.clientX,e.clientY); });}
  if(!S.badges["first-spark"]){ setTimeout(function(){ unlock("first-spark"); say("Hi, I'm Promo! I won't give you answers, but I'll ask good questions. Ready to explore?"); },1600); }
  var heroPromo=doc.querySelector(".hero-art .promo");
  if(heroPromo){heroPromo.addEventListener("click",function(e){heroPromo.classList.add("shake"); setTimeout(function(){heroPromo.classList.remove("shake")},420); confetti(e.clientX,e.clientY,30); say("Why do you think we learn faster when we try things ourselves?");});}

  /* ---------- easter eggs ---------- */
  var taps=0,tapT=null, logo=doc.querySelector(".site-head .brand");
  if(logo){logo.addEventListener("click",function(e){ taps++; clearTimeout(tapT); tapT=setTimeout(function(){taps=0},1200);
    if(taps>=5){ e.preventDefault(); taps=0; confetti(e.clientX,e.clientY,100); say("You found the logo trick! What other secrets could this page be hiding?"); unlock("tap-master"); } else if(PAGE==="home") { e.preventDefault(); } });}
  var buf="", konami="ArrowUpArrowUpArrowDownArrowDownArrowLeftArrowRightArrowLeftArrowRightba";
  doc.addEventListener("keydown",function(e){
    if(e.target.closest&&e.target.closest("input,textarea,select")) return;
    buf=(buf+(e.key.length===1?e.key.toLowerCase():e.key)).slice(-60);
    if(/spark$/.test(buf)||buf.slice(-konami.length)===konami){ buf=""; doc.body.classList.toggle("spark-mode"); confetti(innerWidth/2,innerHeight/2,160); unlock("secret-spark"); say("Spark mode! What colour would your own invention be?"); }
  });

  /* ---------- HUD tips ---------- */
  var tips=["Explore sections to earn XP","Flip the world cards","Tap the 🏆 to see your badges","Sound is off. Tap 🔇 to turn it on","Psst… try typing a fiery word"], ti=0, tipEl=doc.getElementById("hud-tip");
  if(tipEl&&!reduce){ setInterval(function(){ti=(ti+1)%tips.length; tipEl.textContent=tips[ti];},6000); }

  hud(); renderBadges();
})();
