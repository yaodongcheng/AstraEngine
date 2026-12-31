// A read-only view. Pass live inspect() snapshots or a recorded replay.
// No render loop, DOM globals or audio/game callbacks are owned by the viewer.
export function createAnimationInspector(host,definition,{labels={}}={}){
  const doc=host.ownerDocument
  const el=(tag,cls,parent,text)=>{
    const e=doc.createElement(tag)
    if(cls)e.className=cls
    if(text!=null)e.textContent=text
    parent.append(e)
    return e
  }
  const root=el('div','astra-graph',host)
  el('style','',root,`
.astra-graph{font:14px/1.46 system-ui;color:#e4edf5;background:#151d27;border:1px solid #344251;border-radius:12px;padding:14px;min-width:0}
.astra-graph *{box-sizing:border-box}
.astra-graph .tabs{display:flex;gap:6px;flex-wrap:wrap}
.astra-graph button{text-align:left;border:1px solid #435266;background:#202b38;color:inherit;border-radius:6px;font:inherit;cursor:pointer;padding:7px 10px;min-width:0;overflow-wrap:anywhere}
.astra-graph button:hover,.astra-graph button:focus-visible,.astra-graph button[aria-pressed=true]{border-color:#efbf81;color:#ffda9b}
.astra-graph .path{margin:14px 0 5px;font-size:15px;overflow-wrap:anywhere}
.astra-graph .bar{background:#364556;height:4px;border-radius:2px;overflow:hidden}
.astra-graph .progress{height:100%;background:#70dbc0}
.astra-graph .legend,.astra-graph .meta{font-size:12px;color:#afc0d2;letter-spacing:.03em;margin:6px 0;overflow-wrap:anywhere}
.astra-graph .detail{border-left:3px solid #dda95e;padding:6px 10px;background:#222d39;margin:10px 0;overflow-wrap:anywhere;white-space:pre-wrap}
.astra-graph .tree{display:grid;grid-template-columns:1fr 1fr;gap:7px 24px;position:relative}
.astra-graph .tree:before{content:"";position:absolute;left:50%;top:0;bottom:24px;border-left:1px solid #647285}
.astra-graph .node{position:relative;display:grid;align-content:center;min-height:54px;padding:5px 9px}
.astra-graph .node:after{content:"";position:absolute;top:50%;width:13px;border-top:1px solid #647285}
.astra-graph .node:nth-child(odd):after{left:100%}
.astra-graph .node:nth-child(even):after{right:100%}
.astra-graph .node[data-live=current]{background:#143d38;color:#91ffe2;border-color:#59d9ba}
.astra-graph .node[data-live=previous]{color:#ffd38b;border-color:#edb874}
.astra-graph .node[aria-pressed=true]{outline:1px dashed #eec78a;outline-offset:2px}
.astra-graph .small{font:11px/1.45 ui-monospace,monospace;color:#aec1cf}
.astra-graph .fork{text-align:center;font-size:12px;color:#b1c0d3;margin:11px 0 6px}
`)
  const keys=Object.keys(definition)
  if(!keys.length)throw RangeError('Empty graph')
  const tabs=el('div','tabs',root),path=el('div','path',root)
  const progress=el('div','progress',el('div','bar',root))
  const meta=el('div','meta',root),detail=el('div','detail',root)
  el('div','fork',root,'任意状态  ↓  按优先级选择')
  const tree=el('div','tree',root)
  el('div','legend',root,'绿色为当前状态，金色为过渡来源。点选节点查看条件。')
  let key=keys[0],selected=null,snapshot=null
  const buttons=new Map(),nodes=new Map()
  function draw(){
    const layer=snapshot?.[key]
    for(const [id,b] of buttons)b.setAttribute('aria-pressed',String(key===id))
    if(!layer)return
    const previous=layer.previous?.state
    const current=layer.state
    const pct=Math.round(layer.weight*100)
    path.textContent=(previous?previous+' → ':'')+current+'　'+pct+'%'
    progress.style.width=pct+'%'
    meta.textContent=[layer.time!=null?layer.time.toFixed(3)+' s':'',layer.cycle!=null?'循环 '+layer.cycle:'',
      layer.instance?'实例 '+layer.instance:'',layer.override?'临时动作':'',layer.ended?'结束':''].filter(Boolean).join('　')
    for(const [name,b] of nodes){
      b.dataset.live=name===current?'current':name===previous?'previous':''
      b.setAttribute('aria-pressed',String(name===selected))
    }
    const rule=definition[key].find(r=>r.name===(selected??current))
    detail.textContent=rule?[rule.name+'   ·   '+Math.round(rule.fade*1000)+' ms',
      rule.condition,rule.clip==null?'':'片段 '+rule.clip,rule.rate==null?'':'倍率 '+rule.rate].filter(Boolean).join('\n'):'未记录状态'
  }
  function select(id){
    if(!Object.hasOwn(definition,id))throw RangeError('Unknown layer')
    key=id;selected=null;nodes.clear();tree.replaceChildren()
    for(const [i,r] of definition[id].entries()){
      const button=el('button','node',tree)
      button.type='button'
      el('span','',button,(i+1)+'  '+(r.label??r.name))
      el('span','small',button,r.name)
      button.onclick=()=>{selected=selected===r.name?null:r.name;draw()}
      nodes.set(r.name,button)
    }
    draw()
  }
  for(const id of keys){
    const button=el('button','',tabs,labels[id]??id)
    button.type='button';button.onclick=()=>select(id)
    buttons.set(id,button)
  }
  select(key)
  return {select,update(value){snapshot=value;draw()},dispose(){root.remove()}}
}
