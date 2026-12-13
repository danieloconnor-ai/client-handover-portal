const areas=['Reception','East meeting room','West stairwell'];
let view, draft, note, report, site, dirty;
function reset(){
  view='Supervisor';draft=[true,false,false];note='';report=null;site='Alder House';dirty=true;render();
}
function el(tag,text,parent,cls){
  const node=document.createElement(tag);node.textContent=text;if(cls)node.className=cls;parent.append(node);return node;
}
function render(){
  document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
  const panel=document.querySelector('#work'), side=document.querySelector('#aside');panel.replaceChildren();side.replaceChildren();
  const supervisor=view==='Supervisor', selected=supervisor?'Alder House':site;
  const visible=selected==='Alder House'?report:null;
  el('p',supervisor?'Supervisor · Draft':'Client · Published updates',panel,'eyebrow');el('h2',selected,panel);
  document.querySelector('#guide').textContent = supervisor
    ? 'Tick the finished areas, leave a note for the client, then choose Publish client update.'
    : visible ? 'Published. You’re seeing the client’s copy. Compare the area statuses and note with what you entered.'
    : 'This client has no published update. Choose Supervisor to prepare an Alder House handover.';
  if(supervisor){
    areas.forEach((name,i)=>{const row=el('label',name,panel,'area');const box=document.createElement('input');box.type='checkbox';box.checked=draft[i];row.append(box);box.onchange=()=>{draft[i]=box.checked;dirty=true;publish.disabled=false;};});
    const label=el('label','Handover note for the client',panel);const field=document.createElement('textarea');label.append(field);field.maxLength=500;field.placeholder='For example, west stairwell reopens tomorrow at 08:00.';field.value=note;
    const publish=el('button','Publish client update',panel,'primary');publish.disabled=!dirty;
    field.oninput=()=>{note=field.value;dirty=true;publish.disabled=false;};
    publish.onclick=()=>{report={checked:[...draft],note:note.trim(),time:new Date(),version:(report?.version??0)+1};dirty=false;view='Client';site='Alder House';render();const heading=panel.querySelector('h2');heading.tabIndex=-1;heading.focus();};
  }else{
    const label=el('label','Fictional client account ',panel);const select=document.createElement('select');label.append(select);
    for(const name of ['Alder House','Wren Court']){const o=el('option',name,select);o.selected=name===site;}
    select.onchange=()=>{site=select.value;render();panel.querySelector('select').focus();};
    if(visible){
      el('p','Published '+visible.time.toLocaleString('en-GB')+' · Update '+visible.version,panel,'state');
      areas.forEach((name,i)=>{const row=el('div',name,panel,'area');el('strong',visible.checked[i]?'Complete':'Outstanding',row);});
      if(visible.note){el('h3','Supervisor’s note',panel);el('p',visible.note,panel);}
    }else el('p','No update has been published for this site yet.',panel,'state');
  }
  el('p','Daily progress',side,'eyebrow');el('h2',visible?visible.checked.filter(Boolean).length+' of 3 areas complete':'Awaiting a report',side);
  el('p',supervisor?(dirty?'Draft changes reach the client only when you publish.':'The client has this version. Change an area or note to publish an amendment.'): 'Only the latest published handover for this site appears here.',side);
  el('small','Public walkthrough with fictional records. Reset clears this session.',side);
  document.querySelector('#feedback').textContent=view+' view · '+selected;
}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;render();});
document.querySelector('#reset').onclick=reset;
reset();
