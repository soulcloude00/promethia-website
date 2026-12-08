/* My Promethia Profile: everything stays in this browser (localStorage). Nothing is uploaded. */
(function(){
  "use strict";
  var d=document, KEY="promethia_profile_v1", EMAIL="founder@promethia.live";
  var reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  var form=d.getElementById("pf"); if(!form) return;

  function blank(){return {photo:"",avatar:"🦊",name:"",grade:"",school:"",city:"",interests:[],customInterests:[],domains:[],goodAt:"",betterAt:"",dream:"",sessions:[]}}
  var P=blank();
  try{var raw=localStorage.getItem(KEY); if(raw){var o=JSON.parse(raw); for(var k in P) if(o[k]!==undefined) P[k]=o[k];}}catch(e){}
  var saveT=null;
  function save(){
    clearTimeout(saveT);
    saveT=setTimeout(function(){
      var st=d.getElementById("save-state");
      try{localStorage.setItem(KEY,JSON.stringify(P)); if(st) st.textContent="✓ Saved on this device";}
      catch(e){ if(st) st.textContent="Couldn't save: storage is full. Try removing a session photo."; }
    },200);
  }

  /* ---------- image resize (client-side) ---------- */
  function loadImg(file){return new Promise(function(res,rej){ if(!file||!/^image\//.test(file.type)) return rej();
    var url=URL.createObjectURL(file), im=new Image(); im.onload=function(){URL.revokeObjectURL(url);res(im)}; im.onerror=rej; im.src=url;})}
  function shrink(img,max,q){var w=img.naturalWidth||img.width,h=img.naturalHeight||img.height,s=Math.min(1,max/Math.max(w,h));
    var c=d.createElement("canvas"); c.width=Math.max(1,Math.round(w*s)); c.height=Math.max(1,Math.round(h*s));
    c.getContext("2d").drawImage(img,0,0,c.width,c.height); return c.toDataURL("image/jpeg",q||0.82);}

  /* ---------- step navigation ---------- */
  var step=1, NS=4;
  function showStep(n){
    step=Math.max(1,Math.min(NS,n));
    d.querySelectorAll(".step").forEach(function(s){s.hidden=+s.getAttribute("data-step")!==step});
    d.querySelectorAll(".stepper li").forEach(function(li){var i=+li.getAttribute("data-step"); li.classList.toggle("done",i<step); if(i===step) li.setAttribute("aria-current","step"); else li.removeAttribute("aria-current")});
    d.getElementById("prev").disabled=step===1;
    var nx=d.getElementById("next"); nx.textContent=step===NS?"✓ Done":"Next →"; nx.hidden=step===NS;
    if(step===4) renderCard(d.getElementById("pcard-wrap"),P,false);
    var h=d.querySelector(".step:not([hidden]) h2"); if(h){h.setAttribute("tabindex","-1"); try{h.focus({preventScroll:true})}catch(e){}}
    window.scrollTo({top:0,behavior:reduce?"auto":"smooth"});
  }
  d.getElementById("next").addEventListener("click",function(){showStep(step+1)});
  d.getElementById("prev").addEventListener("click",function(){showStep(step-1)});
  d.querySelectorAll(".stepper button").forEach(function(b){b.addEventListener("click",function(){showStep(+b.parentElement.getAttribute("data-step"))})});

  /* ---------- simple fields ---------- */
  ["name","grade","school","city","goodAt","betterAt","dream"].forEach(function(k){
    var el=d.getElementById(k); el.value=P[k]||"";
    el.addEventListener("input",function(){P[k]=el.value; save()});
    el.addEventListener("change",function(){P[k]=el.value; save()});
  });

  /* ---------- chips ---------- */
  function chip(name,val){var l=d.createElement("label"); l.className="ch"; var i=d.createElement("input"); i.type="checkbox"; i.name=name; i.value=val; var s=d.createElement("span"); s.textContent=val; l.appendChild(i); l.appendChild(s); return l}
  var intBox=form.querySelector('[name=interests]').closest(".chips");
  function syncChips(){
    (P.customInterests||[]).forEach(function(v){ if(![].some.call(intBox.querySelectorAll("input"),function(x){return x.value===v})) intBox.appendChild(chip("interests",v)) });
    form.querySelectorAll("[name=interests]").forEach(function(x){x.checked=P.interests.indexOf(x.value)>-1});
    form.querySelectorAll("[name=domains]").forEach(function(x){x.checked=P.domains.indexOf(x.value)>-1});
  }
  form.addEventListener("change",function(e){
    var t=e.target; if(t.type!=="checkbox") return;
    var arr=t.name==="interests"?P.interests:t.name==="domains"?P.domains:null; if(!arr) return;
    var i=arr.indexOf(t.value); if(t.checked&&i<0) arr.push(t.value); if(!t.checked&&i>-1) arr.splice(i,1); save();
  });
  function addInterest(){
    var inp=d.getElementById("int-add"), v=inp.value.trim(); if(!v) return;
    if(P.interests.indexOf(v)<0) P.interests.push(v);
    if(![].some.call(intBox.querySelectorAll("input"),function(x){return x.value===v})) P.customInterests.push(v);
    syncChips(); inp.value=""; save();
  }
  d.getElementById("int-btn").addEventListener("click",addInterest);
  d.getElementById("int-add").addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();addInterest()}});

  /* ---------- avatar + photo ---------- */
  var prev=d.getElementById("photo-preview"), emo=d.getElementById("avatar-emoji"), rmPhoto=d.getElementById("remove-photo");
  function showPhoto(){
    prev.querySelectorAll("img").forEach(function(i){i.remove()});
    if(P.photo){var im=d.createElement("img"); im.src=P.photo; im.alt="My photo"; prev.insertBefore(im,emo); emo.hidden=true; rmPhoto.hidden=false}
    else{emo.hidden=false; emo.textContent=P.avatar||"🦊"; rmPhoto.hidden=true}
    d.querySelectorAll(".av").forEach(function(b){b.setAttribute("aria-pressed",(!P.photo&&b.getAttribute("data-av")===P.avatar)?"true":"false")});
  }
  d.querySelectorAll(".av").forEach(function(b){b.addEventListener("click",function(){P.avatar=b.getAttribute("data-av"); P.photo=""; showPhoto(); save()})});
  rmPhoto.addEventListener("click",function(){P.photo=""; showPhoto(); save()});

  /* crop dialog */
  var dlg=d.getElementById("crop"), cc=d.getElementById("crop-canvas"), zoom=d.getElementById("crop-zoom"), stage=d.getElementById("crop-stage");
  var crop={img:null,zoom:1,x:0,y:0};
  function drawCrop(){
    var ctx=cc.getContext("2d"), S=cc.width; ctx.clearRect(0,0,S,S);
    var im=crop.img, base=Math.max(S/im.naturalWidth,S/im.naturalHeight), sc=base*crop.zoom;
    var w=im.naturalWidth*sc,h=im.naturalHeight*sc;
    crop.x=Math.min(0,Math.max(S-w,crop.x)); crop.y=Math.min(0,Math.max(S-h,crop.y));
    ctx.drawImage(im,crop.x,crop.y,w,h);
    ctx.fillStyle="rgba(15,26,51,.55)"; ctx.beginPath(); ctx.rect(0,0,S,S); ctx.arc(S/2,S/2,S/2-6,0,Math.PI*2,true); ctx.fill();
    ctx.strokeStyle="#fff"; ctx.lineWidth=4; ctx.beginPath(); ctx.arc(S/2,S/2,S/2-6,0,Math.PI*2); ctx.stroke();
  }
  d.getElementById("photo-file").addEventListener("change",function(e){
    var f=e.target.files[0]; e.target.value=""; if(!f) return;
    loadImg(f).then(function(im){crop={img:im,zoom:1,x:0,y:0}; zoom.value=1;
      var S=cc.width, base=Math.max(S/im.naturalWidth,S/im.naturalHeight);
      crop.x=(S-im.naturalWidth*base)/2; crop.y=(S-im.naturalHeight*base)/2; drawCrop();
      if(dlg.showModal) dlg.showModal(); else dlg.setAttribute("open","");
    }).catch(function(){toast("Please choose an image file.")});
  });
  zoom.addEventListener("input",function(){var S=cc.width, old=crop.zoom; crop.zoom=+zoom.value; var k=crop.zoom/old;
    crop.x=S/2-(S/2-crop.x)*k; crop.y=S/2-(S/2-crop.y)*k; drawCrop()});
  var drag=null;
  stage.addEventListener("pointerdown",function(e){drag={x:e.clientX,y:e.clientY,cx:crop.x,cy:crop.y}; stage.setPointerCapture(e.pointerId)});
  stage.addEventListener("pointermove",function(e){if(!drag)return; var r=cc.width/stage.getBoundingClientRect().width; crop.x=drag.cx+(e.clientX-drag.x)*r; crop.y=drag.cy+(e.clientY-drag.y)*r; drawCrop()});
  stage.addEventListener("pointerup",function(){drag=null}); stage.addEventListener("pointercancel",function(){drag=null});
  function closeCrop(){ if(dlg.close) dlg.close(); else dlg.removeAttribute("open") }
  d.getElementById("crop-cancel").addEventListener("click",closeCrop);
  d.getElementById("crop-ok").addEventListener("click",function(){
    var S=cc.width, out=d.createElement("canvas"); out.width=400; out.height=400; var o=out.getContext("2d");
    o.fillStyle="#fff"; o.fillRect(0,0,400,400);
    var im=crop.img, base=Math.max(S/im.naturalWidth,S/im.naturalHeight), sc=base*crop.zoom, k=400/S;
    o.drawImage(im,crop.x*k,crop.y*k,im.naturalWidth*sc*k,im.naturalHeight*sc*k);
    P.photo=out.toDataURL("image/jpeg",0.85); closeCrop(); showPhoto(); save();
  });

  /* ---------- sessions ---------- */
  var list=d.getElementById("sess-list"), tpl=d.getElementById("sess-tpl");
  function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
  function renderSessions(){
    list.innerHTML="";
    if(!P.sessions.length){var p=d.createElement("p"); p.className="note"; p.textContent="No sessions yet. Tap “Add a session” after your next session."; list.appendChild(p); return}
    P.sessions.forEach(function(s,i){
      var node=tpl.content.cloneNode(true), box=node.querySelector(".sess"); box.setAttribute("data-id",s.id);
      box.querySelector(".sess-title").textContent="Session "+(i+1);
      box.querySelectorAll("[data-f]").forEach(function(el){var f=el.getAttribute("data-f"); el.value=s[f]||"";
        var id="s-"+s.id+"-"+f; el.id=id; el.closest(".f").querySelector("label").setAttribute("for",id);
        el.addEventListener("input",function(){s[f]=el.value; save()})});
      var pf=box.querySelector(".sess-photo-file"), img=box.querySelector(".sess-photo"), del=box.querySelector(".sess-photo-del"), lab=pf.previousElementSibling;
      pf.id="s-"+s.id+"-photo"; lab.setAttribute("for",pf.id);
      if(s.photo){img.src=s.photo; img.hidden=false; del.hidden=false}
      pf.addEventListener("change",function(){var f=pf.files[0]; pf.value=""; if(!f)return;
        loadImg(f).then(function(im){s.photo=shrink(im,400,0.8); img.src=s.photo; img.hidden=false; del.hidden=false; save()}).catch(function(){toast("Please choose an image file.")})});
      del.addEventListener("click",function(){s.photo=""; img.hidden=true; del.hidden=true; save()});
      box.querySelector(".del").addEventListener("click",function(){ if(!confirm("Remove this session?")) return; P.sessions=P.sessions.filter(function(x){return x.id!==s.id}); renderSessions(); save() });
      list.appendChild(node);
    });
  }
  d.getElementById("add-sess").addEventListener("click",function(){
    var today=new Date(), iso=new Date(today.getTime()-today.getTimezoneOffset()*6e4).toISOString().slice(0,10);
    P.sessions.push({id:uid(),date:iso,did:"",learned:"",link:"",photo:""}); renderSessions(); save();
    var last=list.querySelector(".sess:last-child [data-f=did]"); if(last) last.focus();
  });

  /* ---------- profile card ---------- */
  function esc(s){return String(s||"").replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function fmtDate(s){if(!s)return ""; var dt=new Date(s+"T00:00:00"); if(isNaN(dt)) return s; return dt.toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}
  function safeLink(u){return /^https?:\/\//i.test(u||"")?u:""}
  function cardHTML(p,sample){
    var av=p.photo?'<img src="'+p.photo+'" alt="">':'<span>'+esc(p.avatar||"🦊")+'</span>';
    var meta=[]; if(p.grade) meta.push("🎓 Grade "+esc(p.grade)); if(p.school) meta.push("🏫 "+esc(p.school)); if(p.city) meta.push("📍 "+esc(p.city));
    var pills=function(a){return a&&a.length?'<div class="pc-pills">'+a.map(function(x){return "<span>"+esc(x)+"</span>"}).join("")+"</div>":'<p class="note" style="margin:0">Not added yet</p>'};
    var doms=p.domains&&p.domains.length?'<div class="pc-pills navy">'+p.domains.map(function(x){return "<span>"+esc(x)+"</span>"}).join("")+"</div>":'<p class="note" style="margin:0">Not added yet</p>';
    var txt=function(v){return v?'<p class="pc-text">'+esc(v)+"</p>":'<p class="note" style="margin:0">Not added yet</p>'};
    var sess=(p.sessions||[]).slice().sort(function(a,b){return (a.date||"").localeCompare(b.date||"")});
    var tl=sess.length?'<ol class="tl">'+sess.map(function(s,i){var l=safeLink(s.link);
      return '<li><span class="d">'+esc(fmtDate(s.date))+'</span><b>'+esc(s.did||("Session "+(i+1)))+"</b>"+(s.learned?'<p>'+esc(s.learned)+"</p>":"")+(l?'<p><a href="'+esc(l)+'" target="_blank" rel="noopener">🔗 View my work ↗</a></p>':"")+(s.photo?'<img src="'+s.photo+'" alt="">':"")+"</li>"}).join("")+"</ol>"
      :'<p class="note" style="margin:0">No sessions yet. Add them in Step 3.</p>';
    return '<article class="pcard" aria-label="Profile card">'+(sample?'<div class="pc-head" style="flex-direction:column"><span class="pc-sample">Sample · not a real student</span>':"")+(sample?"":'<div class="pc-head">')
      +'<div class="avatar-circle">'+av+'</div><div><h2>'+esc(p.name||"My Promethia Profile")+"</h2><div class=\"meta\">"+meta.map(function(m){return "<span>"+m+"</span>"}).join("")+"</div></div></div>"
      +'<div class="pc-body"><div class="pc-sec"><h3>✨ My interests</h3>'+pills(p.interests)+'</div>'
      +'<div class="pc-sec"><h3>🌍 My favourite Promethia worlds</h3>'+doms+'</div>'
      +'<div class="pc-two"><div class="pc-sec"><h3>💪 I\'m good at…</h3>'+txt(p.goodAt)+'</div><div class="pc-sec"><h3>🪜 I want to get better at…</h3>'+txt(p.betterAt)+'</div></div>'
      +'<div class="pc-sec"><h3>🚀 My dream / what I want to build</h3>'+txt(p.dream)+'</div>'
      +'<div class="pc-sec"><h3>🗓️ My sessions</h3>'+tl+'</div></div>'
      +'<div class="pc-foot"><span><img src="assets/logo-mark.webp" alt="">Promethia · Learn by doing, shine on stage</span><span>'+sess.length+' session'+(sess.length===1?"":"s")+'</span></div></article>';
  }
  function renderCard(el,p,sample){el.innerHTML=cardHTML(p,sample)}

  /* ---------- sample ---------- */
  var SAMPLE={photo:"",avatar:"🐼",name:"Sample Student",grade:"7",school:"",city:"Bangalore",
    interests:["Building","Drawing","Space"],domains:["🛠️ Making & Engineering","🎤 Public Speaking"],
    goodAt:"Coming up with ideas and working in a team.",betterAt:"Explaining my ideas out loud.",dream:"Build a small robot that helps people carry things.",
    sessions:[{id:"a",date:"",did:"Session 1 · Team challenge",learned:"Planned first, then built.",link:"",photo:""},{id:"b",date:"",did:"Session 2 · 60-second talk",learned:"Practised speaking slowly and clearly.",link:"",photo:""}]};

  /* ---------- toast ---------- */
  var tt=null;
  function toast(msg){var t=d.getElementById("toastp"); if(!t){t=d.createElement("div"); t.id="toastp"; t.className="toastp"; t.setAttribute("role","status"); d.body.appendChild(t)} t.textContent=msg; clearTimeout(tt); tt=setTimeout(function(){t.remove()},3200)}

  /* ---------- download / print / export / import / send ---------- */
  var h2cPromise=null;
  function loadH2C(){ if(window.html2canvas) return Promise.resolve(); if(h2cPromise) return h2cPromise;
    h2cPromise=new Promise(function(res,rej){var s=d.createElement("script"); s.src="https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js"; s.onload=res; s.onerror=function(){h2cPromise=null;rej()}; d.head.appendChild(s)}); return h2cPromise}
  function fileName(ext){var n=(P.name||"promethia-profile").trim().toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"promethia-profile"; return n+"-profile."+ext}
  d.getElementById("dl-img").addEventListener("click",function(){
    var btn=this; btn.disabled=true; toast("Making your image…");
    loadH2C().then(function(){return html2canvas(d.querySelector("#pcard-wrap .pcard"),{scale:2,backgroundColor:"#ffffff",useCORS:true})}).then(function(c){
      c.toBlob(function(b){var a=d.createElement("a"); a.href=URL.createObjectURL(b); a.download=fileName("png"); d.body.appendChild(a); a.click(); setTimeout(function(){URL.revokeObjectURL(a.href); a.remove()},1500); toast("Image downloaded ✓")}, "image/png");
    }).catch(function(){toast("Couldn't load the image tool. Try Print / Save PDF instead.")}).then(function(){btn.disabled=false});
  });
  d.getElementById("print").addEventListener("click",function(){window.print()});
  d.getElementById("edit").addEventListener("click",function(){showStep(1)});
  d.getElementById("export").addEventListener("click",function(){
    var data=JSON.stringify({app:"Promethia Profile",version:1,profile:P},null,2);
    var b=new Blob([data],{type:"application/json"}), a=d.createElement("a"); a.href=URL.createObjectURL(b); a.download=fileName("json"); d.body.appendChild(a); a.click(); setTimeout(function(){URL.revokeObjectURL(a.href); a.remove()},1500); toast("Profile file downloaded ✓");
  });
  d.getElementById("import-btn").addEventListener("click",function(){d.getElementById("import-file").click()});
  d.getElementById("import-file").addEventListener("change",function(e){
    var f=e.target.files[0]; e.target.value=""; if(!f) return;
    var r=new FileReader(); r.onload=function(){
      try{var o=JSON.parse(r.result); var p=o.profile||o; if(typeof p!=="object"||!p) throw 0;
        if(!confirm("Import this profile? It will replace the profile saved on this device.")) return;
        var n=blank(); for(var k in n) if(p[k]!==undefined) n[k]=p[k];
        if(!Array.isArray(n.sessions)) n.sessions=[]; if(!Array.isArray(n.interests)) n.interests=[]; if(!Array.isArray(n.customInterests)) n.customInterests=[]; if(!Array.isArray(n.domains)) n.domains=[];
        n.sessions=n.sessions.map(function(s){return {id:s.id||uid(),date:s.date||"",did:s.did||"",learned:s.learned||"",link:s.link||"",photo:typeof s.photo==="string"&&s.photo.indexOf("data:image/")===0?s.photo:""}});
        if(typeof n.photo!=="string"||n.photo.indexOf("data:image/")!==0) n.photo="";
        P=n; showStep(4); fillAll(); save(); toast("Profile imported ✓");
      }catch(err){toast("That file isn't a Promethia profile.")}
    }; r.readAsText(f);
  });
  function summary(){
    var L=["Hi Promethia team,","","Here is my Promethia profile:","",
      "Name: "+(P.name||"-"),"Grade: "+(P.grade||"-"),"School: "+(P.school||"-"),"City: "+(P.city||"-"),"",
      "Interests: "+(P.interests.join(", ")||"-"),"Favourite worlds: "+(P.domains.join(", ")||"-"),"",
      "I'm good at: "+(P.goodAt||"-"),"I want to get better at: "+(P.betterAt||"-"),"My dream: "+(P.dream||"-"),""];
    if(P.sessions.length){L.push("My sessions:"); P.sessions.slice().sort(function(a,b){return (a.date||"").localeCompare(b.date||"")}).forEach(function(s,i){
      L.push((i+1)+". "+(fmtDate(s.date)||"")+" · "+(s.did||"Session")); if(s.learned) L.push("   Learned: "+s.learned); var l=safeLink(s.link); if(l) L.push("   Link: "+l);}); L.push("")}
    L.push("(I'll attach my downloaded profile card.)","","Thanks!");
    return L.join("\n");
  }
  d.getElementById("send").addEventListener("click",function(){
    location.href="mailto:"+EMAIL+"?subject="+encodeURIComponent("My Promethia Profile"+(P.name?" - "+P.name:""))+"&body="+encodeURIComponent(summary());
    toast("Your email app should open. Attach the downloaded card before sending.");
  });

  /* sample view */
  d.getElementById("see-sample").addEventListener("click",function(){
    showStep(4);
    var w=d.getElementById("pcard-wrap"); renderCard(w,SAMPLE,true);
    var note=d.createElement("p"); note.className="note center-note"; note.textContent="This is only a sample layout. Use “Edit” to build your own profile."; w.appendChild(note);
  });

  function fillAll(){
    ["name","grade","school","city","goodAt","betterAt","dream"].forEach(function(k){d.getElementById(k).value=P[k]||""});
    syncChips(); showPhoto(); renderSessions(); if(step===4) renderCard(d.getElementById("pcard-wrap"),P,false);
  }
  fillAll();
  var hasData=P.name||P.sessions.length;
  showStep(hasData?4:1);
})();
