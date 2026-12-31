import './discovery-painting-detail.css';

export function createPaintingDetails(root) {
  const dialog=document.createElement('dialog');
  dialog.className='painting-detail';
  dialog.setAttribute('aria-labelledby','painting-dialog-title');
  dialog.innerHTML='<button type="button" class="painting-detail-close" aria-label="关闭作品详情" autofocus>×</button><div class="painting-detail-shell"><div class="painting-detail-art"><img alt="" decoding="async"><span class="painting-detail-loading" role="status"></span></div><article class="painting-detail-info"><span class="painting-detail-kicker">THE PAINTING FOLIO <span data-folio></span></span><h2 id="painting-dialog-title"></h2><p class="painting-original"></p><p class="painting-author"></p><p class="painting-observe"></p><dl class="painting-facts"><dt>时期</dt><dd data-period></dd><dt>年代</dt><dd data-date></dd><dt>材质</dt><dd data-medium></dd><dt>现藏</dt><dd data-museum></dd></dl><aside class="painting-rights"><p data-credit></p><a data-museum-source target="_blank" rel="noopener noreferrer">馆方资料 ↗</a><a data-image-source target="_blank" rel="noopener noreferrer">图像出处 ↗</a><a data-license-source target="_blank" rel="noopener noreferrer">图像许可 ↗</a></aside></article></div>';
  root.append(dialog);
  const q=sel=>dialog.querySelector(sel);
  const label=(sel,value)=>{q(sel).textContent=value||'未注明';};
  const source=(sel,value)=>{const a=q(sel);a.hidden=!value;if(value)a.href=value;else a.removeAttribute('href');};
  const img=q('img'), load=q('.painting-detail-loading');
  let generation=0, trigger=null, backdropPress=false, index;
  function setImage(src, fallback, id){
    img.onload=()=>{if(id!==generation)return;load.textContent='';};
    img.onerror=()=>{if(id!==generation)return;if(fallback && !img.src.endsWith(fallback)){img.src=fallback;}else{load.textContent='图像暂时无法载入，仍可查看馆藏信息。';}};
    img.src=src;
  }
  async function open(item, card){
    if(dialog.open)return;
    const id=++generation;trigger=card;
    dialog.dataset.workId=item.id;
    q('.painting-detail-info').scrollTop=0;
    q('.painting-detail-shell').scrollTop=0;
    label('[data-folio]',item.folio+' / 12');
    label('#painting-dialog-title',item.title);
    label('.painting-original','');
    label('.painting-author',item.subtitle);
    label('.painting-observe',item.detail);
    q('.painting-original').textContent='';
    q('.painting-facts').hidden=true;
    q('.painting-rights').hidden=true;
    load.textContent='正在加载馆藏详情…';
    img.alt=item.title;
    img.src=item.image;
    dialog.showModal();
    try{
      index ||= import('./discovery-painting-index.js').then(m=>m.paintingIndex).catch(error=>{index=null;throw error;});
      const work=(await index)[item.id];
      if(id!==generation||!dialog.open)return;
      if(!work)throw new Error('Missing painting '+item.id);
      q('.painting-original').textContent=work.title;
      label('.painting-author',item.subtitle+' · '+work.artist);
      label('[data-period]',work.periodLabel);label('[data-date]',work.date);
      label('[data-medium]',work.medium);label('[data-museum]',work.museum);
      label('[data-credit]',[work.license,work.credit].filter(Boolean).join(' · '));
      source('[data-museum-source]',work.museumUrl);
      source('[data-image-source]',work.sourceUrl);source('[data-license-source]',work.licenseUrl);
      q('.painting-facts').hidden=false;q('.painting-rights').hidden=false;
      img.alt=item.title+' · '+work.artist;
      if(work.detail===item.image&&img.complete&&img.naturalWidth)load.textContent='';
      else setImage(work.detail,item.image,id);
    }catch{
      if(id!==generation||!dialog.open)return;
      load.textContent='暂时无法读取完整馆藏，可稍后重试。';
      source('[data-museum-source]',item.source);
      source('[data-image-source]',null);source('[data-license-source]',null);
      q('[data-credit]').textContent='';q('.painting-rights').hidden=false;
    }
  }
  q('.painting-detail-close').onclick=()=>dialog.close();
  dialog.addEventListener('pointerdown',event=>{backdropPress=event.target===dialog;});
  dialog.addEventListener('click',event=>{if(backdropPress&&event.target===dialog)dialog.close();backdropPress=false;});
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    generation++;img.onload=null;img.onerror=null;img.removeAttribute('src');
    if(trigger?.isConnected)trigger.focus({preventScroll:true});
    trigger=null;
  });
  return {open,destroy(){generation++;if(dialog.open)dialog.close();dialog.remove();}};
}
