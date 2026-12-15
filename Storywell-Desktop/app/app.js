import {manuscript} from './docx.js'
import {templates, categories, statuses, uid, scenes, count, newScene, create, sample, restore, googleTarget} from './model.js'
import {icon as i} from './icons.js'

const $ = s=>document.querySelector(s)
const esc = s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const button=(action,symbol,label,id='',cls='icon',size=17)=>`<button type="button" class="${cls}" data-do="${action}" data-id="${id}" title="${esc(label)}" aria-label="${esc(label)}">${i(symbol,size)}${cls.includes('icon')?'':esc(label)}</button>`
const number=n=>String(n).padStart(2,'0')
const total=(n,noun)=>n+' '+noun+(n===1?'':'s')
const dialog=$('dialog')
const bridge = window.storywell
const loaded=bridge.read()
if(loaded.error) throw Error(loaded.error)
let library=loaded.value ? JSON.parse(loaded.value) : {projects:[sample()]}
let saveTimer, pending=false, editingForm=false
let collapsed=false
let page='Outline',selected,folded=new Set(),query='',kind='',filter=''
let p,items,scene,group,position,dirty=false,drag,timer,submitHandler
function sync(){
  p=library.projects.find(x=>x.id===library.active)||library.projects[0]
  items=scenes(p)
  scene=items.find(s=>s.id===selected)||items[0]
  selected=scene.id
  position=items.indexOf(scene)+1
  group=p.groups.find(g=>g.scenes.includes(scene))
}
function toast(msg){
  clearTimeout(timer)
  if(dialog.open) dialog.append($('#toast'))
  $('#toast').hidden=false
  $('#toast').textContent=msg
  timer=setTimeout(()=>$('#toast').hidden=true,3600)
}
function save(){
  clearTimeout(saveTimer)
  pending=false
  const result=bridge.save(JSON.stringify(library))
  dirty=Boolean(result.error)
  if(dirty) toast('Save failed. Back up the project before closing. '+result.error)
  document.body.classList.toggle('unsaved',dirty)
  if($('#saved')) $('#saved').innerHTML=saveLabel()
}
function update(){
  save()
  render()
}
function saveLabel(){
  if(pending) return 'Saving…'
  return dirty ? i('triangle-alert')+' Unsaved' : i('circle-check',16)+' Saved locally'
}
window.addEventListener('beforeunload',event=>{
  if(pending || dirty) save()
  if(dirty || (dialog.open && editingForm)){
    event.preventDefault()
    event.returnValue=true
  }
})
window.addEventListener('blur',()=>{if(pending) save()})
function resetSaveTimer(){
  pending=true
  $('#saved').textContent='Saving…'
  clearTimeout(saveTimer)
  saveTimer=setTimeout(save,300)
}
function resetView(){
  page='Outline'
  selected=query=kind=filter=''
  folded.clear()
  collapsed=false
}
function choose(project,add=false){
  if(add) library.projects.push(project)
  library.active=project.id
  resetView()
  update()
  window.scrollTo(0,0)
}

function render(){
  const oldId=p?.id
  const scroll=$('.tree')?.scrollTop||0
  sync()
  document.title=p.name+' · Storywell'
  document.body.dataset.page=page
  $('#projects').innerHTML=i('folder',17)+'Projects'+i('chevron-down',14)
  $('nav').innerHTML=['Outline','Notes','Draft'].map((tab,n)=>`<button data-do="tab" data-id="${tab}" aria-current="${page===tab?'page':'false'}">${i(['list-tree','sticky-note','pen-line'][n],19)}${tab}</button>`).join('')
  $('.tools').innerHTML=`<span id="saved">${saveLabel()}</span><button class="primary" data-do="export">${i('upload',16)}Export ${i('chevron-down',15)}</button>`
  $('#cover').innerHTML=`<div class="title"><h1>${esc(p.name)}</h1>${button('rename','pencil','Rename project')}</div>
    <div class="stats"><button data-do="templates">${i('layers',16)}${esc(p.template)}${i('chevron-down',14)}</button>
    <span>${i('list-tree',16)}${total(items.length,'scene')}</span><span>${i('sticky-note',16)}${total(p.notes.length,'note')}</span><span class="wc">${total(count(p.draft),'word')}</span></div>`
  $('#view').innerHTML=page==='Outline'?outline():page==='Notes'?notes():draft()
  if(page==='Draft') $('#draft').value=p.draft
  if(page==='Outline' && oldId===p.id) $('.tree').scrollTop=scroll
}
function clips(id){return p.notes.filter(n=>n.scene===id)}
function sceneRow(s){
  const n=clips(s.id).length
  return `<button class="row ${s===scene?'active':''}" draggable="true" data-piece="scene" data-do="scene" data-id="${s.id}">
  <span class="num">${number(items.indexOf(s)+1)}</span><span>${esc(s.title)}</span>${n?`<small>${i('paperclip',13)}${n}</small>`:''}</button>`
}
function outline(){
  return `<div class="split">
  <aside class="panel outline ${collapsed?'collapsed':''}">
    <div class="line"><h2>Story outline</h2>${button('collapse',collapsed?'chevron-right':'chevron-down',collapsed?'Show outline':'Hide outline','','icon collapse')}${button('addScene','plus','Add scene','','icon bordered',19)}</div>
    <div class="tree">${p.groups.map(g=>`<div class="group">
    <div class="group-title"><button data-do="fold" data-id="${g.id}" aria-expanded="${!folded.has(g.id)}">${i(folded.has(g.id)?'chevron-right':'chevron-down',16)}<span>${esc(g.label)} <b>·</b> ${esc(g.title)}</span></button>${button('group','ellipsis','Edit section',g.id,'icon',18)}</div>
    ${folded.has(g.id)?'':`<div class="branch">${g.scenes.map(sceneRow).join('')||button('addScene','plus','Add scene',g.id,'text')}</div>`}
    </div>`).join('')}</div>
    ${button('addGroup','plus','Add section','','text')}
  </aside>
  <article class="panel detail">
    <div class="line"><div class="eyebrow">Scene ${number(position)}</div>
    <div class="actions"><button class="status s${scene.status}" data-do="status"><b></b>${statuses[scene.status]}${i('chevron-down',14)}</button>
    ${button('sceneMenu','ellipsis','Scene options','','icon',20)}</div></div>
    <div class="title"><h2 draggable="true" data-piece="scene" data-id="${scene.id}">${esc(scene.title)}</h2>${button('editScene','pencil','Edit scene')}</div>
    <button class="synopsis" data-do="editScene">${esc(scene.body)||'Add a scene summary…'}</button>
    <div class="line cliphead"><h3>${i('paperclip',19)}Clipped notes <span class="badge">${clips(scene.id).length}</span></h3>${button('addNote','plus','Add note','','bordered')}</div>
    <div class="grid">${clips(scene.id).map(card).join('')||empty('Clip character details, dialogue or ideas to this scene.')}</div>
    <div class="detail-footer">${button('clipExisting','paperclip','Clip existing note','','text')}${button('appendScene','pen-line','Add scene to draft','','text')}</div>
  </article></div>`
}
function empty(text){return `<div class="empty">${text}</div>`}
function card(note){
  const {id,kind,title,body}=note
  const linked=items.find(s=>s.id===note.scene)
  return `<div class="card ${kind}" data-id="${id}" draggable="true" data-piece="note">
    <button class="cardbody" data-do="editNote" data-id="${id}">
    <span class="label">${i(categories[kind],16)}${kind}${i('grip-vertical',18)}</span>
    <strong>${esc(title)}</strong><span class="excerpt">${esc(body)}</span></button>
    ${page==='Notes'?`<button class="clip" data-do="clip" data-id="${id}">${i('paperclip',14)}${linked?esc(linked.title):'Clip to scene'}</button>`:''}</div>`
}
function options(entries,current){
  return entries.map(([value,label])=>`<option value="${esc(value)}" ${value===current?'selected':''}>${esc(label)}</option>`).join('')
}
const sceneOptions=current=>options(items.map((s,j)=>[s.id,number(j+1)+' · '+s.title]),current)
const kindOptions=current=>options(Object.keys(categories).map(k=>[k,k]),current)
function notesGrid(){
  return p.notes.filter(n=>(!kind||n.kind===kind)&&(!filter||n.scene===filter||(filter==='none'&&!n.scene))&&
    (n.title+' '+n.body).toLowerCase().includes(query.toLowerCase())).map(card).join('')||empty('No notes here yet. Add a note or change your filters.')
}
function notes(){
  return `<section class="panel collection">
    <div class="line"><h2>Note cards</h2>${button('addNote','plus','Add note','','primary')}</div>
    <div class="filters"><label class="search">${i('search')}<input type="search" id="query" aria-label="Search notes" placeholder="Search notes" value="${esc(query)}"></label>
    <select id="kind" aria-label="Filter by category"><option value="">All categories</option>${kindOptions(kind)}</select>
    <select id="filter" aria-label="Filter by scene"><option value="">All scenes</option>${options([['none','Unclipped']],filter)}${sceneOptions(filter)}</select></div>
    <div class="grid">${notesGrid()}</div></section>`
}
function piece(s,type){
  const note=type==='note'
  return `<button draggable="true" class="piece ${note?s.kind:''}" data-do="insert" data-id="${s.id}" data-piece="${type}" title="Insert at cursor">${i('grip-vertical',16)}<span><strong>${esc(s.title)}</strong><small>${esc(s.body)}</small></span>${i('plus',16)}</button>`
}
function draft(){
  return `<div class="split drafting">
    <aside class="panel palette"><h2>Story pieces</h2><p>Drag a scene or note into the draft, or click to insert at the cursor.</p>
    <select id="source" aria-label="Browse scenes">${sceneOptions(selected)}</select>
    <div class="pieces">${piece(scene,'scene')}${clips(selected).map(n=>piece(n,'note')).join('')}
    ${clips('').length?'<h4>Unclipped notes</h4>'+clips('').map(n=>piece(n,'note')).join(''):''}</div></aside>
    <section class="panel manuscript"><div class="line"><h2>Draft</h2><div class="actions">
    ${button('undo','undo-2','Undo')}${button('redo','redo-2','Redo')}${button('copy','copy','Copy draft','','bordered')}</div></div>
    <textarea id="draft" aria-label="Story draft" placeholder="Start writing or drag a story piece here…" spellcheck="true"></textarea>
    <div class="line bottom"><span class="wc">${total(count(p.draft),'word')}</span>${button('docs','external-link','Copy & open Docs','','text')}</div></section></div>`
}

function modal(title,html,ok='',handler=null,extra=''){
  editingForm=false
  submitHandler=handler
  document.body.append($('#toast'))
  dialog.innerHTML=`<form><div class="line"><h2>${esc(title)}</h2>${button('close','x','Close')}</div>${html}
    ${ok?`<footer>${extra}${button('close','x','Cancel','','cancel')}<button class="primary">${esc(ok)}</button></footer>`:''}</form>`
  if(!dialog.open) dialog.showModal()
  dialog.scrollTop=0
  dialog.querySelector('input,textarea,select')?.focus()
}
dialog.addEventListener('submit',e=>{
  e.preventDefault()
  if(!submitHandler) return
  const form=e.target
  for(const el of form.querySelectorAll('[required]')){
    if(!el.value.trim()){el.focus();return}
  }
  const data=Object.fromEntries(new FormData(form))
  if('doc' in data){
    for(const type of ['doc','folder']){
      const url=data[type].trim()
      if(url && googleTarget(url)?.type!==type){
        toast('Check the '+type+' link.')
        form.elements[type].focus()
        return
      }
    }
  }
  dialog.close()
  submitHandler(data)
})
dialog.addEventListener('close',()=>{
  if(!dialog.open){
    document.body.append($('#toast'))
    editingForm=false
  }
})
const field=(name,label,value='',required=true)=>`<label>${label}<input name="${name}" value="${esc(value)}" ${required?'required':''} maxlength="${required?160:2048}"></label>`
const area=(label,value)=>`<label>${label}<textarea rows="5" name="body">${esc(value)}</textarea></label>`
const select=(name,label,html)=>`<label>${label}<select name="${name}">${html}</select></label>`
const action=(name,img,label,id='')=>button(name,img,label,id,'menu')
function confirmDelete(message,callback){
  modal('Delete permanently?',`<p>${esc(message)}</p>`,'Delete',()=>{callback();update()})
  dialog.querySelector('footer .primary').classList.add('danger')
}
function projectDialog(){
  modal('Projects',library.projects.map(x=>`<div class="project">${action('choose',x.id===p.id?'check':'book-open',x.name,x.id)}${library.projects.length>1?button('deleteProject','trash-2','Delete project',x.id):''}</div>`).join('')+
    '<hr>'+action('templates','plus','New project')+action('import','file-up','Restore from backup')+action('links','link-2','Google Docs & Drive links')+action('help','circle-help','How to use Storywell'))
}
function newProject(){
  modal('New project',field('name','Project title')+
    select('template','Structure',options(Object.keys(templates).map(t=>[t,t]),p.template))+
    '<div id="preview"></div><p>Your current project stays in Projects.</p>','Create project',d=>choose(create(d.name.trim(),d.template),true))
  const preview=()=>$('#preview').innerHTML=templates[$('[name=template]').value].map(([label,title,...list])=>`<b>${label} · ${title}</b><p>${list.join(' · ')}</p>`).join('')
  $('[name=template]').onchange=preview
  preview()
}
function sceneDialog(adding,id){
  const s=adding?newScene(''):scene
  modal(adding?'Add scene':'Edit scene',field('title','Scene title',s.title)+
    select('group','Section',options(p.groups.map(g=>[g.id,g.label+' · '+g.title]),id||group.id))+
    area('Summary',s.body)+select('status','Status',options(statuses.map((t,j)=>[j,t]),s.status)),adding?'Add scene':'Save scene',d=>{
      const dest=p.groups.find(g=>g.id===d.group)
      if(!adding && dest!==group) group.scenes.splice(group.scenes.indexOf(s),1)
      Object.assign(s,{title:d.title.trim(),body:d.body,status:Number(d.status)})
      if(adding || dest!==group) dest.scenes.push(s)
      folded.delete(dest.id)
      selected=s.id
      update()
    })
}
function groupDialog(id){
  const g=p.groups.find(x=>x.id===id)
  modal(g?'Edit section':'Add section',field('label','Label',g?.label||'Part '+(p.groups.length+1))+field('title','Section title',g?.title),g?'Save':'Add section',d=>{
    if(g) Object.assign(g,d)
    else p.groups.push({...d,id:uid(),scenes:[]})
    update()
  },g&&!g.scenes.length?button('removeGroup','trash-2','Delete empty section',id,'icon danger'):g?button('addScene','plus','Add scene',id,'text'):'')
}
const clipSelect=id=>select('scene','Clip to scene','<option value="">Unclipped</option>'+sceneOptions(id))
function noteDialog(id){
  const n=p.notes.find(n=>n.id===id)
  modal(n?'Edit note':'Add note',field('title','Note title',n?.title)+
    select('kind','Category',kindOptions(n?.kind||kind))+area('Note',n?.body||'')+
    clipSelect(n?n.scene:page==='Outline'?selected:filter),n?'Save note':'Add note',d=>{
      if(n) Object.assign(n,d)
      else p.notes.unshift({id:uid(),...d})
      query=kind=filter=''
      update()
    },n?button('deleteNote','trash-2','Delete note',n.id,'icon danger')+button('appendNote','pen-line','Add to draft',n.id,'text'):'')
}
function moveScene(offset){
  const other=items[position-1+offset]
  if(!other) return
  const dest=p.groups.find(g=>g.scenes.includes(other))
  group.scenes.splice(group.scenes.indexOf(scene),1)
  dest.scenes.splice(dest.scenes.indexOf(other)+(offset>0?1:0),0,scene)
  folded.delete(dest.id)
  update()
}
function sceneMenu(){
  modal('Scene options',action('editScene','pencil','Edit scene')+action('appendScene','pen-line','Add scene to draft')+
    (position>1?action('up','arrow-up','Move earlier'):'')+(position<items.length?action('down','arrow-down','Move later'):'')+
    (items.length>1?action('deleteScene','trash-2','Delete scene'):''))
}

function exportDialog(){
  modal('Export & backup',`<p>${total(count(p.draft),'word')} in the draft. Copy it, then paste in Google Docs with Ctrl+V.</p>`+
    action('docs','external-link',p.doc?'Copy draft & open linked Doc':'Copy draft & open a new Doc')+
    action('copy','copy','Copy draft')+action('word','file-down','Save manuscript (.docx)')+action('text','file-text','Save draft (.txt)')+
    '<hr>'+action('backup','download','Back up this project (.json)')+action('drive','folder-open',p.folder?'Open linked Drive folder':'Open Google Drive')+action('links','link-2','Manage Google links')+
    '<p>Projects save on this computer. Upload a backup to Drive to keep a separate copy.</p>')
}
function linkDialog(){
  modal('Google Docs & Drive',field('doc','Google Doc URL',p.doc,false)+field('folder','Drive folder URL',p.folder,false)+
    '<p>These shortcuts open your files. Edits stay local until you paste a draft or upload a backup. Clear a field to remove its link.</p>','Save links',d=>{
    p.doc=googleTarget(d.doc.trim())?.url||''
    p.folder=googleTarget(d.folder.trim())?.url||''
    update()
  })
}
async function download(data,ext){
  const name=p.name
  try{
    const bytes=data instanceof Blob ? new Uint8Array(await data.arrayBuffer()) : new TextEncoder().encode(data)
    if(await bridge.export(name,ext,bytes)) toast(ext==='json'?'Project backup saved':'Draft exported')
  }catch(e){toast('Could not export. '+e.message)}
}
async function copyDraft(open){
  if(!p.draft.trim()){toast('Write something in Draft first.');return}
  try{
    if(bridge.copy(p.draft).error) throw Error('Clipboard unavailable')
  }catch{
    modal('Copy manually',area('Select all and copy this draft',p.draft)+(open?action('openDoc','external-link','Open Google Docs'):''))
    $('dialog textarea').select()
    return
  }
  toast(open?'Copied. Paste into Docs with Ctrl+V.':'Draft copied')
  if(open) openDoc()
}
function google(url){
  bridge.google(url).catch(()=>toast('Could not open this link. Check your default browser.'))
}
function openDoc(){google(p.doc||'https://docs.google.com/document/create')}
async function importBackup(){
  try{
    const text=await bridge.open()
    if(text===null) return
    const backup=restore(JSON.parse(text))
    choose(backup,true)
    toast('Restored as a separate project')
  }catch{toast('Choose a valid Storywell JSON project backup.')}
}
function pieceText(piece){
  return piece.body||piece.title
}
function insert(piece,append=false){
  if(page!=='Draft'){
    page='Draft'
    render()
    window.scrollTo(0,0)
  }
  const editor=$('#draft')
  editor.focus()
  if(append) editor.setSelectionRange(editor.value.length,editor.value.length)
  const pos=editor.selectionStart
  const before=editor.value.slice(0,pos),after=editor.value.slice(editor.selectionEnd)
  let value=pieceText(piece)
  if(before && !before.endsWith('\n')) value=(append?'\n\n':/\s$/.test(before)?'':' ')+value
  if(after && !/^\s/.test(after)) value+=' '
  // Native editing keeps inserted pieces in the editor's undo history.
  if(!document.execCommand('insertText',false,value)){
    editor.setRangeText(value,editor.selectionStart,editor.selectionEnd,'end')
    saveDraft()
  }
}
function saveDraft(){
  p.draft=$('#draft').value
  document.querySelectorAll('.wc').forEach(el=>el.textContent=total(count(p.draft),'word'))
  resetSaveTimer()
}
function switchTab(tab){
  if(tab===page) return
  page=tab
  render()
  window.scrollTo(0,0)
}
function source(el){
  const list=el.dataset.piece==='scene'?items:p.notes
  return list.find(x=>x.id===el.dataset.id)
}
const commands={
  projects:projectDialog,templates:newProject,export:exportDialog,links:linkDialog,
  close:()=>dialog.close(),
  tab:switchTab,
  choose:id=>choose(library.projects.find(x=>x.id===id)),
  rename:()=>modal('Rename project',field('name','Project title',p.name),'Save',d=>{p.name=d.name.trim();update()}),
  deleteProject:id=>confirmDelete('Delete “'+library.projects.find(x=>x.id===id).name+'” and all of its notes and writing?',()=>{
    library.projects=library.projects.filter(x=>x.id!==id)
    if(id===p.id){library.active=library.projects[0].id;resetView()}
  }),
  collapse:()=>{collapsed=!collapsed;render()},
  fold:id=>{if(folded.has(id)) folded.delete(id);else folded.add(id);render()},
  scene:id=>{selected=id;render();if(innerWidth<=760) $('.detail').scrollIntoView({block:'start'})},
  addScene:id=>{collapsed=false;sceneDialog(true,id)},editScene:()=>sceneDialog(false),
  addGroup:()=>groupDialog(),group:groupDialog,
  removeGroup:id=>{p.groups=p.groups.filter(g=>g.id!==id);update()},
  sceneMenu,up:()=>moveScene(-1),down:()=>moveScene(1),
  status:()=>modal('Scene status',statuses.map((s,j)=>action('setStatus',j===scene.status?'check':'circle-check',s,j)).join('')),
  setStatus:id=>{scene.status=Number(id);update()},
  deleteScene:()=>confirmDelete('Delete this scene? Its notes will stay in Notes, unclipped.',()=>{
    clips(selected).forEach(n=>n.scene='')
    group.scenes.splice(group.scenes.indexOf(scene),1)
  }),
  addNote:()=>noteDialog(),editNote:noteDialog,
  clip:id=>{
    const n=p.notes.find(x=>x.id===id)
    modal('Clip note',clipSelect(n.scene),'Save',d=>{n.scene=d.scene;update()})
  },
  clipExisting:()=>{
    const choices=p.notes.filter(n=>n.scene!==selected).map(n=>[n.id,n.title+' · '+(items.find(s=>s.id===n.scene)?.title||'Unclipped')])
    if(!choices.length){toast(p.notes.length?'All notes are already clipped here.':'Add a note first.');return}
    modal('Clip existing note',select('note','Move a note to this scene',options(choices)),'Clip note',d=>{
      p.notes.find(n=>n.id===d.note).scene=selected
      update()
    })
  },
  deleteNote:id=>confirmDelete('Delete this note card? Any text already in the draft will stay there.',()=>{p.notes=p.notes.filter(n=>n.id!==id)}),
  appendNote:id=>{
    const form=$('dialog form')
    if(!form.reportValidity()) return
    const n=p.notes.find(x=>x.id===id)
    const data=Object.fromEntries(new FormData(form))
    if(!data.title.trim())return
    Object.assign(n,data)
    dialog.close()
    save()
    insert(n,true)
  },
  appendScene:()=>insert(scene,true),insert:(_,el)=>insert(source(el)),
  undo:()=>{$('#draft').focus();document.execCommand('undo')},
  redo:()=>{$('#draft').focus();document.execCommand('redo')},
  docs:()=>copyDraft(true),copy:()=>copyDraft(false),openDoc,
  word:()=>download(manuscript(p),'docx'),
  text:()=>download(p.draft,'txt'),backup:()=>download(JSON.stringify({version:1,project:p},null,2),'json'),
  import:importBackup,
  drive:()=>google(p.folder||'https://drive.google.com/drive/my-drive'),
  help:()=>modal('Using Storywell',`<p>Start with Projects → New project. The Last Lightkeeper is an editable example.</p>
    <p>Use + to add scenes. Drag rows to reorder them or move cards onto a scene to clip them there. Click a card to edit it.</p>
    <p>Drop a card or scene on Draft to append its text. Within Draft, drag a piece to a specific spot or click it to insert at the cursor.</p>
    <p>Set shortcuts under Projects → Google Docs & Drive links. Use Export to copy a draft, save a Word document or make a backup.</p><p>Ctrl+1, 2 and 3 switch tabs. Ctrl+S saves locally. Ctrl+Shift+S backs up your project. Use Ctrl+O to restore a backup from any edition of Storywell.</p>`)
}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-do]')
  if(!el) return
  const {do:action,id}=el.dataset
  if(dialog.open && action!=='appendNote') dialog.close()
  commands[action](id,el)
})
document.addEventListener('input',e=>{
  if(dialog.open) editingForm=true
  if(e.target.id==='draft') saveDraft()
  if(e.target.id==='query'){query=e.target.value;$('.grid').innerHTML=notesGrid()}
})
document.addEventListener('change',e=>{
  const {id,value}=e.target
  if(id==='kind'||id==='filter'){
    if(id==='kind') kind=value
    else filter=value
    $('.grid').innerHTML=notesGrid()
  }
  if(id==='source'){
    selected=value
    sync()
    const wrapper=document.createElement('div')
    wrapper.innerHTML=draft()
    $('.pieces').replaceWith(wrapper.querySelector('.pieces'))
  }
})
document.addEventListener('dragstart',e=>{
  const el=e.target.closest('[data-piece]')
  if(!el)return
  drag={piece:source(el),type:el.dataset.piece}
  e.dataTransfer.effectAllowed='copyMove'
  e.dataTransfer.setData('text/plain',pieceText(drag.piece))
  document.body.classList.add('dragging')
})
function dropTarget(e){
  if(!drag) return
  return e.target.closest('.row,[data-do=tab][data-id=Draft]')
}
document.addEventListener('dragover',e=>{
  const dest=dropTarget(e)
  document.querySelectorAll('.over').forEach(el=>{if(el!==dest) el.classList.remove('over')})
  if(!dest)return // Textarea uses the native text drop caret and undo stack.
  e.preventDefault()
  e.dataTransfer.dropEffect=dest.matches('.row')?'move':'copy'
  dest.classList.add('over')
})
function finishDrag(){
  drag=null
  document.body.classList.remove('dragging')
  document.querySelectorAll('.over').forEach(el=>el.classList.remove('over'))
}
document.addEventListener('dragend',finishDrag)
document.addEventListener('drop',e=>{
  const dest=dropTarget(e)
  if(!dest){finishDrag();return}
  e.preventDefault()
  const {piece,type}=drag
  finishDrag()
  if(dest.dataset.do==='tab'){insert(piece,true);return}
  const id=dest.dataset.id
  if(type==='note'){
    piece.scene=id
    toast('Clipped to '+items.find(s=>s.id===id).title)
  }else if(id!==piece.id){
    const origin=p.groups.find(g=>g.scenes.includes(piece))
    const to=p.groups.find(g=>g.scenes.some(s=>s.id===id))
    const index=to.scenes.findIndex(s=>s.id===id)
    origin.scenes.splice(origin.scenes.indexOf(piece),1)
    to.scenes.splice(index,0,piece)
    selected=piece.id
  }
  update()
})
function runCommand(name){
  if(dialog.open){
    if(name==='save' && submitHandler) dialog.querySelector('form').requestSubmit()
    return
  }
  if(name==='save'){
    save()
    if(!dirty) toast('Saved on this computer')
  }else if(['Outline','Notes','Draft'].includes(name)) switchTab(name)
  else if(Object.hasOwn(commands,name)) commands[name]()
}
bridge.onCommand(runCommand)
document.addEventListener('keydown',event=>{
  if(!event.ctrlKey || event.altKey || event.metaKey) return
  const key=event.key.toLowerCase()
  const commands=event.shiftKey?{s:'backup'}:{1:'Outline',2:'Notes',3:'Draft',s:'save',n:'templates',p:'projects',o:'import',e:'export'}
  if(Object.hasOwn(commands,key)){
    event.preventDefault()
    if(!event.repeat) runCommand(commands[key])
  }
})
sync()
if(!loaded.value){library.active=p.id;save()}
render()
