const {Cam, fit, proj, facing, rings, prism, solid, put, disposer, pointer, register, tween, tset, tval, tdone} = HL;

function mount({stage,svg,read}, value) {
  const bag=disposer(), C=Cam(45,.5,1.92);
  fit(C,[[0,0,90],[120,88,0]],200,165);
  const P=proj(C), front=facing(C);
  const blocks=[];
  function piece(group,x,y,w,d,z,h,r){
    const el=solid(svg), shape=rings(x,y,x+w,y+d,r,1);
    blocks.push({el,group,draw(lift){
      put(el,prism(P,front,...shape,z+lift,z+h+lift));
    }});
  }
  for(const x of [8,104]) for(const y of [7,73]) piece(0,x,y,8,8,0,24,3);
  piece(0,0,0,120,88,23,6,3);
  piece(0,4,4,10,76,29,25,5);
  piece(2,12,2,96,17,30,45,8);
  piece(1,15,20,90,66,29,14,7);
  piece(0,106,4,10,76,29,25,5);
  let active=-1, height=value;
  const lifts=[tween(0),tween(0),tween(0)];
  const loop=register(stage,(_,now)=>{
    for(const part of blocks){
      const z=tval(lifts[part.group],now);
      if(z!==part.last) part.draw(z);
      part.last=z;
    }
    return lifts.some(t=>!tdone(t,now));
  });
  bag.add(loop.unregister);
  function choose(index){
    active=index;
    lifts.forEach((t,i)=>tset(t,i===index&&i?height:0,performance.now(),Math.abs(i-index)*35));
    blocks.forEach(({el,group})=>el.sil.classList.toggle("hi",group===(index<0?1:index)));
    read.textContent=["frame","seat","back"][index]||"rest";
    loop.wake();
  }
  choose(-1);
  bag.add(pointer(stage,{move:([x,y])=>{
    const i=x<64||x>335||y<45||y>285?-1:y<153+(x-200)*.35?2:y<218+(x-200)*.3?1:0;
    if(i!==active)choose(i);
  },leave:()=>choose(-1)}));
  bag.add(()=>svg.replaceChildren());
  return {set(v){height=v;choose(active)},destroy:bag.dispose};
}
hairline({
 name:"lounge",
 means:"Move over the chair to lift the cushion or backrest away from its frame.",
 rules:[1,4,7,8,9],
 range:[6,14,22],
 tour:[[200,180],[236,118],[212,246],null],
 mount,
});
