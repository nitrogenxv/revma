import{At as e,Mt as t,Ot as n,jt as r,kt as i}from"./index-CTTK0OwB.js";var a=`revma-lab`,o=Object.keys(e),s=()=>o.filter(t=>r[t]!==e[t].def);function c(){try{localStorage.setItem(a,JSON.stringify(Object.fromEntries(s().map(e=>[e,r[e]]))))}catch{}}var l=t=>{let{min:n,max:r,step:a}=e[t];return`
    <label for="lab-${t}">${i.lab.dials[t]}</label>
    <output id="lab-${t}-value" for="lab-${t}"></output>
    <input id="lab-${t}" type="range" min="${String(n)}" max="${String(r)}" step="${String(a)}">`};function u(u,d){(function(){try{let t=JSON.parse(localStorage.getItem(a)??`null`);if(typeof t!=`object`||!t)return;for(let n of o){let i=Object.hasOwn(t,n)?t[n]:void 0;typeof i==`number`&&i>=e[n].min&&i<=e[n].max&&(r[n]=i)}}catch{}})();let f=document.createElement(`section`);f.id=`lab`,f.setAttribute(`aria-label`,i.lab.title),f.innerHTML=`
    <button type="button" id="lab-open" class="text">${i.lab.title}</button>
    <div id="lab-sheet" hidden>
      <div class="row">
        <button type="button" id="lab-replay" class="text">${i.lab.replay}</button>
        <button type="button" id="lab-fold" class="text">${i.lab.fold}</button>
      </div>
      <div class="dials">${o.map(l).join(``)}</div>
      <label class="switch"><input type="checkbox" id="lab-reduced"> ${i.lab.reduced}</label>
      <label class="switch">${i.lab.palette}
        <select id="lab-palette">
          <option value="">${i.lab.ownPalette}</option>
          ${t.map(e=>`<option value="${e.id}">${n(e.id)}</option>`).join(``)}
        </select>
      </label>
      <div class="row">
        <button type="button" id="lab-reset" class="text">${i.lab.reset}</button>
        <button type="button" id="lab-copy" class="text">${i.lab.copy}</button>
      </div>
      <p id="lab-copied" role="status"></p>
      <textarea id="lab-text" readonly rows="4" aria-label="${i.lab.copy}" hidden></textarea>
    </div>`,u.append(f);let p=e=>{let t=f.querySelector(`#${e}`);if(!t)throw Error(`missing #${e}`);return t},m=p(`lab-open`),h=p(`lab-sheet`),g=p(`lab-reduced`),_=p(`lab-palette`),v=p(`lab-copied`),y=p(`lab-text`),b=()=>{for(let e of o)p(`lab-${e}`).value=String(r[e]),p(`lab-${e}-value`).textContent=String(r[e])},x=e=>{h.hidden=e,m.hidden=!e,g.checked=d.reduced(),_.value=d.tried()};for(let e of o){let t=p(`lab-${e}`);t.addEventListener(`input`,()=>{r[e]=t.valueAsNumber,p(`lab-${e}-value`).textContent=String(r[e]),c(),d.draw()})}m.addEventListener(`click`,()=>{x(!1)}),p(`lab-fold`).addEventListener(`click`,()=>{x(!0)}),p(`lab-replay`).addEventListener(`click`,()=>{x(!0),d.replayWin()}),p(`lab-reset`).addEventListener(`click`,()=>{for(let t of o)r[t]=e[t].def;c(),b(),v.textContent=``,y.hidden=!0,d.draw()}),g.addEventListener(`change`,()=>{d.setReduced(g.checked)}),_.addEventListener(`change`,()=>{d.tryPalette(_.value)}),p(`lab-copy`).addEventListener(`click`,()=>{let e=s().map(e=>`${e}=${String(r[e])}`);y.value=e.length?e.join(`
`):i.lab.unchanged,y.hidden=!1,y.select(),Promise.resolve().then(()=>navigator.clipboard.writeText(y.value)).then(()=>v.textContent=i.lab.copied,()=>v.textContent=i.lab.copyByHand).finally(()=>{y.scrollIntoView({block:`nearest`})})}),b(),d.draw()}export{u as createLab};