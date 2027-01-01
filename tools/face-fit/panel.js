// Inlined into the pinned Shijo viewer by stage.cjs.
const decode=s=>new Float32Array(Uint8Array.fromBase64(s).buffer)
const upload=[],empty=()=>controls.map(()=>0)
const state=window.fitStudy={
 rows,mode:'param',gray:false,values:empty(),index:6,
 bind(k,gl,buffer,verts,indices){
  const base=new Float32Array(verts)
  const row=rows[k],flat=decode(row.uv),refined=row.refined?decode(row.refined):flat,tri=new Uint16Array(indices)
  const jaw=jawStream&&decode(jawStream)
  const shapes={param:decode(row.param),free:decode(row.free)}
  if(base.length!==flat.length*6||flat.length!==refined.length||jaw&&jaw.length*3!==base.length)throw Error('Fit storage')
  upload[k]=()=>{
   const v=base.slice(),src=shapes[state.mode]||shapes.param
   const uv=state.mode==='free'?refined:flat
   for(let i=0;i<v.length/12;i++){
    v.set(src.subarray(6*i,6*i+6),12*i)
    v[12*i+6]=uv[2*i]
    v[12*i+7]=uv[2*i+1]
    if(jaw){
     v.set(jaw.subarray(i*4,i*4+4),12*i+8)
     // Mark the recessed fold of the template. Its nearest target UV may
     // be on the cheek, especially for donors with separate oral solids.
     const z=base[i*12+2]-1.541,y=base[i*12+1],x=Math.abs(base[i*12])
     const lining=base[i*12+7]>.84||Math.abs(base[i*12+7]-.5)<.0046
     if(lining&&Math.abs(z+.079)<.019&&x<.024&&y>.045&&y<.118-16*x*x)
      v[i*12+10]=-2
    }
   }
   const active=k===state.index&&state.mode==='edit'
   const output=active?sculpt(v,row.shape,state.values):v
   if(active)updateNormals(output,v,tri)
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
   gl.bufferSubData(gl.ARRAY_BUFFER,0,output)
  }
  upload[k]()
 },
 mount({pick,actor,mood,sim,view,sync,toggle}){
  const box=document.createElement('div')
  box.id='fitting'
  box.innerHTML=`<style>
   #fitting{position:fixed;z-index:99;left:16px;top:16px;width:226px;max-height:72vh;overflow:auto;color:#f3eee0;background:#152421f2;border:1px solid #d2bc8950;border-radius:10px;padding:14px;font:13px/1.6 "Microsoft YaHei",sans-serif;box-shadow:0 8px 30px #10181238}
   #fitting b{font:600 17px serif;letter-spacing:2px}
   #fitting button,#fitting select,#fitting input[type=number]{color:inherit;background:#ffffff10;padding:6px;border:1px solid #c5ae8052;border-radius:5px;cursor:pointer}
   #fitting select{width:100%;margin:10px 0}#fitting option{background:#1e302d}
   #fitting nav{position:static;transform:none;display:flex;gap:4px;margin:0 0 8px;padding:0;background:none;border:0;width:100%}#fitting nav button{flex:1;font-size:12px}
   #fitting section{width:100%}#fitting small{letter-spacing:0}
   #fitting small,#fitting b{pointer-events:none}
   #fitting button.on{background:#e8cc90;color:#1e302d}#fitting input{accent-color:#e8cc90;vertical-align:middle}
   #fitting input[type=range]{width:117px}#fitting label{display:flex;align-items:center;justify-content:space-between;margin:5px 0}
   #fitting output{width:30px;text-align:right}#fitting small{display:block;color:#dac69b;margin-top:6px}
   #fitting input[type=number]{width:85px}
  </style><b>四条市　面部研究</b><select aria-label="拟合样本"></select>
  <nav><button>原件</button><button>精修</button><button>参数</button><button>捏脸</button></nav>
  <label>灰模对照<input type="checkbox"></label><section></section><small></small>`
  document.body.append(box)
  const select=box.querySelector('select'),note=box.querySelector('small')
  const gray=box.querySelector('input'),section=box.querySelector('section')
  const labels=['成年男','成年女','老年男','老年女','男童','女童','蒂法 · 独立挑战']
  rows.forEach((r,i)=>select.add(new Option(labels[i]+'  /  '+r.id)))
  const modes=['original','free','param','edit']
  const buttons=[...box.querySelectorAll('nav button')]
  buttons.forEach((b,i)=>b.onclick=()=>{state.mode=modes[i];refresh()})
  const sliders=controls.map((label,i)=>{
   const item=document.createElement('label')
   item.innerHTML=label+'<input type="range" min="-100" max="100" value="0"><output>0</output>'
   section.append(item)
   const input=item.querySelector('input')
   input.oninput=()=>{state.values[i]=+input.value;refresh()}
   return input
  })
  const random=document.createElement('div')
  random.innerHTML='<input aria-label="身份种子" type="number" min="0" max="4294967295" value="417"> <button>生成</button> <button>重置</button>'
  section.append(random)
  const seed=random.querySelector('input'),[generate,reset]=random.querySelectorAll('button')
  generate.onclick=()=>{
   if(!seed.value||!seed.reportValidity()||state.index===6)return
   state.values=sample(+seed.value);refresh()
  }
  reset.onclick=()=>{state.values=empty();refresh()}
  gray.onchange=()=>{state.gray=gray.checked}
  function refresh(){
   const i=state.index
   select.selectedIndex=i
   if(i===6&&state.mode==='edit')state.mode='param'
   buttons[3].disabled=i===6
   buttons[3].hidden=i===6
   buttons.forEach((b,j)=>b.classList.toggle('on',modes[j]===state.mode))
   section.hidden=state.mode!=='edit'
   sliders.forEach((s,j)=>{s.value=state.values[j];s.nextSibling.value=s.value})
   note.textContent=(i===6?'独立留出 · 禁用随机':'仅改变脸部 · 衣装独立')+'　'+
    (state.mode==='original'?'原始绑定':'统一网格 5,414 点')+' · 待评'
   upload.forEach(fn=>fn())
  }
  function choose(i){
   state.index=i;select.selectedIndex=i;state.values=empty()
   pick.selectedIndex=i===6?1:i
   change()
   if(pick.selectedIndex===1&&actor().faceId!==rows[i].target)toggle.onclick()
   if(actor().faceId!==rows[i].target)throw Error('Unexpected street actor')
   mood.selectedIndex=1;mood.onchange()
   view('portrait');sync(sim.camera)
   refresh()
  }
  select.onchange=()=>choose(select.selectedIndex)
  const change=pick.onchange
  pick.onchange=()=>{
   change()
   const i=rows.findIndex(r=>r.target===actor().faceId)
   if(i>=0){state.index=i;state.values=empty();refresh()}
   else {select.selectedIndex=-1;section.hidden=true;note.textContent='名单外 · 原件'}
  }
  state.choose=choose
  state.refresh=refresh
  state.actor=actor
  state.sim=sim
  refresh()
 }
}
function updateNormals(out,base,tri){
 function normals(v){
  const n=new Float32Array(v.length)
  for(let i=0;i<tri.length;i+=3){
   const a=12*tri[i],b=12*tri[i+1],c=12*tri[i+2]
   const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2]
   const u=v[c]-v[a],w=v[c+1]-v[a+1],t=v[c+2]-v[a+2]
   for(const j of [a,b,c]){n[j]+=y*t-z*w;n[j+1]+=z*u-x*t;n[j+2]+=x*w-y*u}
  }
  for(let i=0;i<n.length;i+=12){
   const length=Math.hypot(n[i],n[i+1],n[i+2])||1
   for(let j=i;j<i+3;j++)n[j]/=length
  }
  return n
 }
 const a=normals(base),b=normals(out)
 for(let i=0;i<out.length;i+=12){
  for(let j=i;j<i+3;j++)out[j+3]+=b[j]-a[j]
  const l=Math.hypot(out[i+3],out[i+4],out[i+5])||1
  for(let j=i+3;j<i+6;j++)out[j]/=l
 }
}
