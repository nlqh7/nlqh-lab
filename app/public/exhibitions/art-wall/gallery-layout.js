
// Pure gallery geometry independent of the renderer, pointer handlers, and artwork content.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), wrap=(v,n)=>(v%n+n)%n;
export function buildLayout(items,config){
  const n=items.length,rows=n<5?Math.max(1,Math.ceil(Math.sqrt(n))):n<30?3:n<120?6:10,cols=Math.max(1,Math.ceil(n/rows));
  // Spread the remainder across real columns. A ragged final column used to expose
  // nonexistent rows precisely at the cyclic seam, especially on a narrow viewport.
  const columnHeights=Array.from({length:cols},(_,col)=>Math.floor(n/cols)+(col<n%cols?1:0)),columnOffsets=[];
  let at=0;for(const h of columnHeights){columnOffsets.push(at);at+=h}
  const cells=[];for(let col=0;col<cols;col++)for(let row=0;row<columnHeights[col];row++){
    const i=columnOffsets[col]+row;cells.push({w:items[i],i,col,row,dx:0,dy:0,mw:config.maxW,mh:config.maxH})
  }
  const columnDates=Array.from({length:cols},(_,col)=>{
    const block=cells.slice(columnOffsets[col],columnOffsets[col]+columnHeights[col]),list=block.filter(c=>Number.isFinite(c.w.year));
    const center=list[Math.floor(list.length/2)]||block[0];
    return {year:list.length?list.reduce((n,c)=>n+c.w.year,0)/list.length:null,min:list.length?Math.min(...list.map(c=>c.w.year)):null,max:list.length?Math.max(...list.map(c=>c.w.year)):null,period:center?.w.periodLabel||''}
  });
  const slots=cells.slice(),known=new Map(cells.map(c=>[c.w.id,c])),room=config.opening?.room||[],midPoint=room.find(([x,y])=>!x&&!y);let opening=null;
  if(midPoint&&cols>=6&&rows>=3&&room.every(([,,id])=>known.has(id))){
    const mid=known.get(midPoint[2]),centerColumn=clamp(mid.col,2,cols-4),centerRow=mid.row;
    for(const[dx,dy,id]of room){
      const art=known.get(id),destCol=centerColumn+dx,height=columnHeights[destCol],di=columnOffsets[destCol]+wrap(centerRow+dy,height),prev=slots[di];if(!prev)continue;
      const ai=columnOffsets[art.col]+art.row;slots[ai]=prev;slots[di]=art;
      [art.col,prev.col]=[prev.col,art.col];[art.row,prev.row]=[prev.row,art.row];
    }opening=mid;
  }
  return {cells,slots,rows,cols,columnDates,columnHeights,columnOffsets,opening};
}
export function openingCell(items,settings,layout){
  if(layout.opening)return layout.opening;
  for(const h of settings.opening?.fallbackHints||[]){const i=items.findIndex(w=>w.id===h);if(i>=0)return layout.cells[i]}
  const hint=items.findIndex(w=>w.id===settings.opening?.centerHint);
  return layout.cells[hint>=0?hint:Math.floor(layout.cells.length/2)];
}
export function artworkSize(c){
  const a=c.w.image,ar=a.width>0&&a.height>0?a.width/a.height:1.06;
  return {width:Math.min(c.mw,c.mh*ar),height:Math.min(c.mh,c.mw/ar)};
}
export function visibleCells(layout,config,view,marginPx){
  const {x:cx,y:cy,z,W,H}=view,CW=config.cellW,CH=config.cellH;
  const halfW=W/2/z,halfH=H/2/z,margin=marginPx/z,visible=new Map();let nearest=Infinity,index=-1;
  for(let x=Math.floor((cx-halfW-margin-160)/CW);x<=Math.ceil((cx+halfW+margin+160)/CW);x++){
    const col=config.horizontalWrap?wrap(x,layout.cols):x;if(col<0||col>=layout.cols)continue;
    for(let y=Math.floor((cy-halfH-margin-125)/CH);y<=Math.ceil((cy+halfH+margin+125)/CH);y++){
      const height=layout.columnHeights?.[col]??0;if(height<1)continue;const ry=config.verticalWrap?wrap(y,height):y;if(ry<0||ry>=height)continue;
      const c=layout.slots[layout.columnOffsets[col]+ry];if(!c)continue;
      const X=x*CW+c.dx,Y=y*CH+c.dy,sz=artworkSize(c),dist=(X-cx)**2+(Y-cy)**2;
      if(Math.abs(X-cx)>halfW+margin+sz.width/2||Math.abs(Y-cy)>halfH+margin+sz.height/2)continue;
      if(!visible.has(c.i)||visible.get(c.i).dist>dist)visible.set(c.i,{X,Y,c,sz,dist,col:x,row:y});
      if(dist<nearest){nearest=dist;index=c.i}
    }
  }
  return {visible,index};
}
