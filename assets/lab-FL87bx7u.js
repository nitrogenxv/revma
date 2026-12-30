import{At as e,Ot as t,kt as n}from"./index-DZMdiuEA.js";var r=`revma-lab`,i=Object.keys(n),a=()=>i.filter(t=>e[t]!==n[t].def);function o(){try{localStorage.setItem(r,JSON.stringify(Object.fromEntries(a().map(t=>[t,e[t]]))))}catch{}}var s=e=>{let{min:r,max:i,step:a}=n[e];return`
    <label for="lab-${e}">${t.lab.dials[e]}</label>
    <output id="lab-${e}-value" for="lab-${e}"></output>
    <input id="lab-${e}" type="range" min="${String(r)}" max="${String(i)}" step="${String(a)}">`};function c(c,l){(function(){try{let t=JSON.parse(localStorage.getItem(r)??`null`);if(typeof t!=`object`||!t)return;for(let r of i){let i=Object.hasOwn(t,r)?t[r]:void 0;typeof i==`number`&&i>=n[r].min&&i<=n[r].max&&(e[r]=i)}}catch{}})();let u=document.createElement(`section`);u.id=`lab`,u.setAttribute(`aria-label`,t.lab.title),u.innerHTML=`
    <button type="button" id="lab-open" class="text">${t.lab.title}</button>
    <div id="lab-sheet" hidden>
      <div class="row">
        <button type="button" id="lab-replay" class="text">${t.lab.replay}</button>
        <button type="button" id="lab-fold" class="text">${t.lab.fold}</button>
      </div>
      <div class="dials">${i.map(s).join(``)}</div>
      <label class="switch"><input type="checkbox" id="lab-reduced"> ${t.lab.reduced}</label>
      <div class="row">
        <button type="button" id="lab-reset" class="text">${t.lab.reset}</button>
        <button type="button" id="lab-copy" class="text">${t.lab.copy}</button>
      </div>
      <p id="lab-copied" role="status"></p>
      <textarea id="lab-text" readonly rows="4" aria-label="${t.lab.copy}" hidden></textarea>
    </div>`,c.append(u);let d=e=>{let t=u.querySelector(`#${e}`);if(!t)throw Error(`missing #${e}`);return t},f=d(`lab-open`),p=d(`lab-sheet`),m=d(`lab-reduced`),h=d(`lab-copied`),g=d(`lab-text`),_=()=>{for(let t of i)d(`lab-${t}`).value=String(e[t]),d(`lab-${t}-value`).textContent=String(e[t])},v=e=>{p.hidden=e,f.hidden=!e,m.checked=l.reduced()};for(let t of i){let n=d(`lab-${t}`);n.addEventListener(`input`,()=>{e[t]=n.valueAsNumber,d(`lab-${t}-value`).textContent=String(e[t]),o(),l.draw()})}f.addEventListener(`click`,()=>{v(!1)}),d(`lab-fold`).addEventListener(`click`,()=>{v(!0)}),d(`lab-replay`).addEventListener(`click`,()=>{v(!0),l.replayWin()}),d(`lab-reset`).addEventListener(`click`,()=>{for(let t of i)e[t]=n[t].def;o(),_(),h.textContent=``,g.hidden=!0,l.draw()}),m.addEventListener(`change`,()=>{l.setReduced(m.checked)}),d(`lab-copy`).addEventListener(`click`,()=>{let n=a().map(t=>`${t}=${String(e[t])}`);g.value=n.length?n.join(`
`):t.lab.unchanged,g.hidden=!1,g.select(),Promise.resolve().then(()=>navigator.clipboard.writeText(g.value)).then(()=>h.textContent=t.lab.copied,()=>h.textContent=t.lab.copyByHand).finally(()=>{g.scrollIntoView({block:`nearest`})})}),_(),l.draw()}export{c as createLab};