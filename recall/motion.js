/* Motion 15.0.3 spring generator · MIT · licenses/motion.txt */
var RecallMotion=(()=>{var I=Object.defineProperty;var Y=Object.getOwnPropertyDescriptor;var ee=Object.getOwnPropertyNames;var re=Object.prototype.hasOwnProperty;var oe=(e,o)=>{for(var t in o)I(e,t,{get:o[t],enumerable:!0})},te=(e,o,t,n)=>{if(o&&typeof o=="object"||typeof o=="function")for(let r of ee(o))!re.call(e,r)&&r!==t&&I(e,r,{get:()=>o[r],enumerable:!(n=Y(o,r))||n.enumerable});return e};var ae=e=>te(I({},"__esModule",{value:!0}),e);var ge={};oe(ge,{spring:()=>L});var O=(e,o,t)=>t>o?o:t<e?e:t;var T=e=>e*1e3,D=e=>e/1e3;var K=(e,o,t=10)=>{let n="",r=Math.max(Math.round(o/t),2);for(let m=0;m<r;m++)n+=Math.round(e(m/(r-1))*1e4)/1e4+", ";return`linear(${n.substring(0,n.length-2)})`};function C(e,o=50,t=2e4,n){let r=0,m=e.next(r);for(n?.push(m.value);!m.done&&r<t;)r+=o,m=e.next(r),n?.push(m.value);return r>=t?1/0:r}function q(e,o=100,t){let{keyframes:n,velocity:r}=e,m=n&&n[n.length-1]-n[0],f=t({...e,velocity:r&&m?r*o/m:r,keyframes:[0,o]}),S=Math.min(C(f),2e4);return{type:"keyframes",ease:h=>f.next(S*h).value/o,duration:D(S)}}var z=100,H=10,ne=1,se=800,_=.3,ie=.3,me=.01,pe=2,fe=.005,le=.5,ce=.01,xe=10,U=.05,J=e=>e<0?1/Math.max(1+e,U):Math.max(1-e,U);function Q(e,o){if(!(e>1))return 1;let t=Math.sqrt(e*e-1),n=e-t,r=e+t,m=2*t*Math.exp(-o)*(1+o);return $(f=>r*Math.exp(-n*f)-n*Math.exp(-r*f)-m,f=>Math.exp(-r*f)-Math.exp(-n*f),o)/o}function k(e,o){return e*Math.sqrt(1-o*o)}var ue=12;function $(e,o,t){let n=t;for(let r=1;r<ue;r++)n=n-e(n)/o(n);return n}var N=.001;function de({duration:e=se,bounce:o=_}){let t,n,r=J(o);e=O(ce,xe,D(e)),r<1?(t=p=>{let c=p*r,y=c*e,v=k(p,r),u=Math.exp(-y);return N-c/v*u},n=p=>{let y=p*r*e,v=r*r*p*p*e,u=Math.exp(-y),V=k(p*p,r);return(-t(p)+N>0?-1:1)*-v*u/V}):(t=p=>{let c=Math.exp(-p*e),y=p*e+1;return-N+c*y},n=p=>{let c=Math.exp(-p*e),y=-p*(e*e);return c*y});let m=5/e,f=$(t,n,m),S=f*Q(r,f*e),h=S*S;return{stiffness:h,damping:r*2*Math.sqrt(h),duration:T(e)}}var w=(e,o)=>(o?e>=0:e>0)&&e<1/0;function F(e,o){if(w(e,o))return e}function X(e){let o=F(e.stiffness),t=F(e.damping,!0),n=F(e.mass),r={...e,stiffness:o??z,damping:t??H,mass:n??ne,isResolvedFromDuration:!1,isTimeDefined:(o??t??n)===void 0&&(e.duration!==void 0||e.bounce!==void 0)};if(r.isTimeDefined){if(e.visualDuration){let m=J(e.bounce||0),f=2*Math.PI/(e.visualDuration*1.2)*Q(m,2*Math.PI/1.2);r.stiffness=f*f,r.damping=2*m*Math.sqrt(r.stiffness)}else Object.assign(r,de(r)),r.isResolvedFromDuration=!0;(!w(r.stiffness)||!w(r.damping,!0))&&(r.stiffness=z,r.damping=H)}return r}function Z(e=ie,o=_){let t=typeof e!="object"?{visualDuration:e,keyframes:[0,1],bounce:o}:e,n=t.keyframes[0],r=t.keyframes[t.keyframes.length-1],m={done:!1,value:n},{stiffness:f,damping:S,mass:h,duration:p,isResolvedFromDuration:c,isTimeDefined:y}=X(t),v=s=>c?0:-D(s),u=S/(2*Math.sqrt(f*h)),V=D(Math.sqrt(f/h)),d=u*V,i={target:r,delta:r-n,velocity:v(t.velocity)||0,restSpeed:0,restDelta:0},j=()=>{let s=Math.abs(i.delta)<5;i.restSpeed=t.restSpeed||(s?me:pe),i.restDelta=t.restDelta||(s?fe:le)};j();let A,b,E;if(u<1){let s=k(V,u),a={A:0,sinC:0,cosC:0,t:-1,env:0,sin:0,cos:0};E=()=>{a.A=(i.velocity+d*i.delta)/s,a.sinC=d*a.A+i.delta*s,a.cosC=d*i.delta-a.A*s};let g=l=>{l!==a.t&&(a.t=l,a.env=Math.exp(-d*l),a.sin=Math.sin(s*l),a.cos=Math.cos(s*l))};A=l=>(g(l),i.target-a.env*(a.A*a.sin+i.delta*a.cos)),b=l=>(g(l),a.env*(a.sinC*a.sin+a.cosC*a.cos))}else if(u===1){let s={C:0};E=()=>{s.C=i.velocity+V*i.delta},A=a=>i.target-Math.exp(-V*a)*(i.delta+s.C*a),b=a=>Math.exp(-V*a)*(V*s.C*a-i.velocity)}else{let s=V*Math.sqrt(u*u-1),a=d-s,g=d+s,l=s<1||y?1/0:300/s,G=(x,B)=>Math.exp(B>l?(d-x)*l-d*B:-x*B),M={S:0,F:0};E=()=>{let x=(i.velocity+d*i.delta)/s;M.S=(i.delta+x)/2,M.F=(i.delta-x)/2},A=x=>i.target-M.S*G(a,x)-M.F*G(g,x),b=x=>a*M.S*G(a,x)+g*M.F*G(g,x)}E();let W=c&&p||null,P={calculatedDuration:W,retarget:(s,a)=>{i.target=s[s.length-1],i.delta=i.target-s[0],i.velocity=v(a),t.restSpeed&&t.restDelta||j(),P.calculatedDuration=W,m.done=!1,E()},velocity:s=>T(b(s)),next:s=>{let a=A(s);if(c)m.done=s>=p;else{let g=T(b(s));m.done=Math.abs(g)<=i.restSpeed&&Math.abs(i.target-a)<=i.restDelta}return m.value=m.done?i.target:a,m},toString:()=>{let s=Math.min(C(P),2e4),a=K(g=>P.next(s*g).value,s,30);return s+"ms "+a}};return P}var L=Object.assign(Z,{applyToOptions:e=>{let o=q(e,100,Z);return e.ease=o.ease,e.duration=T(o.duration),e.type="keyframes",e}});return ae(ge);})();
// Motion's spring samples drive the sliding glass, with the physical lens
// and the DOM selection sharing a clock. No animation runs when idle.
const reducedByOS = matchMedia("(prefers-reduced-motion: reduce)");
const reduceMotion = {
  get matches() {
    return (
      reducedByOS.matches ||
      document.documentElement.classList.contains("quiet")
    );
  },
};
const springPath = (steps = 32, stiffness = 384, damping = 27) => {
  const s = RecallMotion.spring({
    keyframes: [0, 1],
    stiffness,
    damping,
    restDelta: 0.0001,
    restSpeed: 0.001,
  });
  return Array.from({ length: steps + 1 }, (_, i) =>
    i === steps ? 1 : s.next(i * 16).value,
  );
};
const liquidPath = springPath();
const lensMotion = new WeakMap();
function wave(node, t = 0, bias = 0) {
  if (
    !node ||
    reduceMotion.matches ||
    document.body.dataset.renderer !== "webgl"
  )
    return;
  const start = performance.now(),
    token = { amount: 0, bias };
  lensMotion.set(node, token);
  function step(now) {
    if (!node.isConnected || lensMotion.get(node) !== token) return;
    const f = Math.min(1, (now - start) / 425);
    token.amount = Math.sin(Math.PI * f) * Math.exp(-2.6 * f) * 3;
    if (t)
      token.bias =
        bias + (t - bias) * liquidPath[Math.min(32, Math.round(f * 27))];
    if (f >= 1 || reduceMotion.matches) lensMotion.delete(node);
    else requestAnimationFrame(step);
    queueGlass();
  }
  requestAnimationFrame(step);
}
function liquidSelection(b, from) {
  if (!from || !from.width || !b || reduceMotion.matches || !b.animate) return;
  const to = b.getBoundingClientRect();
  if (!to.width) return;
  const dx = from.left - to.left + (from.width - to.width) / 2;
  const dy = from.top - to.top + (from.height - to.height) / 2;
  if (Math.abs(dx) + Math.abs(dy) < 2) return;
  const vertical = Math.abs(dx) < Math.abs(dy);
  const root = b.parentElement;
  const c = root.getBoundingClientRect();
  if (Math.abs(dy) > c.height || Math.abs(dx) > c.width) return;
  if (root.matches(".tools nav"))
    wave(
      root,
      to.left + to.width / 2 - c.left,
      from.left + from.width / 2 - c.left,
    );
  root.querySelectorAll(".flowPill").forEach((x) => x.remove());
  root
    .querySelectorAll(".flowing")
    .forEach((x) => x.classList.remove("flowing"));
  const slide = document.createElement("span");
  slide.className = "flowPill";
  slide.setAttribute("aria-hidden", "true");
  const style = getComputedStyle(b);
  Object.assign(slide.style, {
    borderRadius: style.borderRadius,
    background: style.background,
    boxShadow: style.boxShadow,
    width: to.width + "px",
    height: to.height + "px",
    left: b.offsetLeft + "px",
    top: b.offsetTop + "px",
  });
  root.append(slide);
  b.classList.add("flowing");
  const frames = liquidPath.map((v, i) => {
    const tt = i / (liquidPath.length - 1);
    const stretch = Math.sin(Math.min(1, tt * 2.65) * Math.PI) * 0.205;
    const x = dx * (1 - v),
      y = dy * (1 - v);
    const sx =
      1 +
      (from.width / to.width - 1) * (1 - v) +
      (vertical ? -stretch * 0.28 : stretch);
    const sy =
      1 +
      (from.height / to.height - 1) * (1 - v) +
      (vertical ? stretch : -stretch * 0.3);
    return {
      transform:
        "translate3d(" + x + "px," + y + "px,0) scale(" + sx + "," + sy + ")",
    };
  });
  const cleanup = () => {
    if (slide.parentElement) {
      slide.remove();
      b.classList.remove("flowing");
    }
  };
  const action = slide.animate(frames, { duration: 490, easing: "linear" });
  action.onfinish = cleanup;
  action.oncancel = cleanup;
}
function currentTabs() {
  return [".tools nav", ".sideNav", "#mobileNav"].map((selector) => {
    const active = $(selector + " .active");
    return [
      selector,
      active?.getAttribute("aria-label"),
      active?.getBoundingClientRect(),
    ];
  });
}
function shiftTabs(oldTabs) {
  for (const [sel, name, prev] of oldTabs) {
    const next = $(sel + " .active");
    if (name && name !== next?.getAttribute("aria-label"))
      liquidSelection(next, prev);
  }
}
function pulse(el, scale = 1.08) {
  if (lite || !el?.animate || reduceMotion.matches) return;
  el.animate(
    [
      { transform: "scale(.94)" },
      { transform: "scale(" + scale + ")", offset: 0.44 },
      { transform: "scale(1)" },
    ],
    { duration: 360, easing: "cubic-bezier(.18,.65,.22,1)" },
  );
}
// The desktop dock travels in the right gutter and can never cover the answer.
let movingDock = null,
  dockJob = 0;
function dockTop(rail, fraction) {
  const space = innerHeight - rail.offsetHeight - 32;
  return Math.round(16 + Math.max(0, space) * fraction);
}
function placeDock(rail, fraction) {
  const f = Math.min(1, Math.max(0, fraction));
  rail.style.setProperty("--dock-top", dockTop(rail, f) + "px");
  rail
    .querySelector(".dockGrip")
    ?.setAttribute("aria-valuenow", Math.round(f * 100));
}
function prepareDock() {
  const rail = $(".quick");
  if (movingDock?.source && !movingDock.source.isConnected) movingDock = null;
  if (!rail || innerWidth <= 850 || movingDock) return;
  if (!rail.querySelector(".dockGrip")) {
    const handle = document.createElement("span");
    handle.className = "dockGrip";
    handle.tabIndex = 0;
    handle.role = "slider";
    handle.setAttribute("aria-label", "Move tool dock");
    handle.setAttribute("aria-orientation", "vertical");
    handle.setAttribute("aria-valuemin", "0");
    handle.setAttribute("aria-valuemax", "100");
    handle.title = "Drag to reposition · Double-click to center";
    rail.prepend(handle);
    handle.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      cancelAnimationFrame(dockJob);
      const r = rail.getBoundingClientRect();
      movingDock = {
        source: handle,
        id: e.pointerId,
        start: e.clientY,
        y: r.top,
        v: 0,
        last: e.timeStamp,
        previous: e.clientY,
      };
      handle.setPointerCapture(e.pointerId);
      rail.classList.add("held");
      wave(rail);
    });
    handle.addEventListener("pointermove", (e) => {
      const d = movingDock;
      if (!d || d.id !== e.pointerId) return;
      const travel = Math.max(1, innerHeight - rail.offsetHeight - 32);
      const value = (d.y - 16 + e.clientY - d.start) / travel;
      d.v = (e.clientY - d.previous) / Math.max(10, e.timeStamp - d.last);
      d.last = e.timeStamp;
      d.previous = e.clientY;
      placeDock(rail, value);
      queueGlass();
    });
    function release(e) {
      const d = movingDock;
      if (!d || d.id !== e.pointerId) return;
      const v = e.timeStamp - d.last < 70 ? d.v : 0;
      const travel = Math.max(1, innerHeight - rail.offsetHeight - 32);
      const from = (rail.getBoundingClientRect().top - 16) / travel;
      movingDock = null;
      rail.classList.remove("held");
      settleDock(
        rail,
        from,
        from + Math.min(0.16, Math.max(-0.16, (v * 62) / travel)),
      );
    }
    handle.addEventListener("lostpointercapture", release);
    handle.addEventListener("dblclick", () =>
      settleDock(rail, db.dock ?? 0.5, 0.5),
    );
    handle.addEventListener("keydown", (e) => {
      const current = db.dock ?? 0.5;
      const end = {
        ArrowDown: current + 0.08,
        ArrowUp: current - 0.08,
        Home: 0,
        End: 1,
        Enter: 0.5,
      }[e.key];
      if (end === undefined) return;
      e.preventDefault();
      e.stopPropagation();
      settleDock(rail, current, end);
    });
  }
  placeDock(rail, db.dock ?? 0.5);
}
function settleDock(rail, from, to) {
  cancelAnimationFrame(dockJob);
  const target = Math.max(0, Math.min(1, to));
  db.dock = Math.round(target * 1000) / 1000;
  save();
  const start = performance.now();
  movingDock = { settling: true };
  function go(now) {
    const i =
      reduceMotion.matches || !rail.isConnected
        ? 32
        : Math.min(32, Math.round((now - start) / 15));
    placeDock(rail, from + (target - from) * liquidPath[i]);
    if (i < 32) dockJob = requestAnimationFrame(go);
    else movingDock = null;
    queueGlass();
  }
  dockJob = requestAnimationFrame(go);
}
document.addEventListener(
  "pointerdown",
  (event) => {
    if (lite || reduceMotion.matches || event.button !== 0) return;
    const b = event.target.closest("button:not(:disabled)");
    if (!b) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty("--press-x", event.clientX - r.left + "px");
    b.style.setProperty("--press-y", event.clientY - r.top + "px");
    b.classList.add("touched");
    clearTimeout(b._release);
    b._release = setTimeout(() => b.classList.remove("touched"), 430);
    const dock = b.closest(".quick");
    if (dock) wave(dock);
  },
  { passive: true },
);
function revealFeedback(end) {
  if (!end || !phoneLayout.matches) return;
  // Scroll only when new content would be underneath the bottom bar.
  requestAnimationFrame(() => {
    if (!end.isConnected || dlg.open) return;
    const feedback = $(".feedback") || $(".flash") || end;
    const top = ($(".quick")?.offsetHeight || 0) + 16;
    const limit =
      Math.min(innerHeight, $("#mobileNav").getBoundingClientRect().top) - 10;
    const footerEnd = end.getBoundingClientRect().bottom;
    const controls = $(".deckControls")?.getBoundingClientRect();
    const fits =
      controls &&
      controls.bottom - feedback.getBoundingClientRect().top <= limit - top;
    const need = (fits ? controls.bottom : footerEnd) - limit;
    const move = Math.min(need, feedback.getBoundingClientRect().top - top);
    if (move > 1)
      window.scrollBy({
        top: move,
        behavior: reduceMotion.matches ? "instant" : "smooth",
      });
  });
}

// Pre-sampled Motion springs are composited as transforms only. No idle loop,
// screenshots, cloned cards or re-rendering the quiz to animate a selection.
const entryCurve = springPath(28, 410, 30);
function springSurface(node, x = 0, y = 0, angle = 0, scale = 1) {
  if (!node?.animate || reduceMotion.matches) return;
  node._arrival?.cancel();
  const path = lite ? entryCurve.filter((_, i) => i % 2 === 0) : entryCurve;
  const frames = path.map((v) => {
    const rest = 1 - v;
    return {
      transform:
        "translate3d(" +
        x * rest +
        "px," +
        y * rest +
        "px,0) rotate(" +
        angle * rest +
        "deg) scale(" +
        (1 + (scale - 1) * rest) +
        ")",
    };
  });
  node._arrival = node.animate(frames, {
    duration: lite ? 250 : 430,
    easing: "linear",
  });
}
function arriveCard(delta) {
  const card = $(".studyCard");
  if (!card) return;
  if (lite) springSurface(card, delta * 21, 6, delta * 0.9, 0.975);
  else {
    // On desktop keep the optical layer in the correct place as the card settles.
    for (const el of card.querySelectorAll(
      ":scope > :is(.question,.flash,.answer,.feedback,.ratings)",
    )) {
      springSurface(el, delta * 26, 4, delta * 0.25, 0.987);
    }
    wave(card);
  }
  springSurface($(".underCards"), -delta * 6, 5, -delta * 0.5, 0.985);
}
