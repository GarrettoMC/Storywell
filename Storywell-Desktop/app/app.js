import {manuscript} from './docx.js'
import {chaptered, newChapter, numberChapters, chapterCopy, heading, storyText, wordCount, templates, categories, statuses, uid, scenes, count, newScene, create, sample, restore, googleTarget} from './model.js'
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
let otherWords=0
const currentDraft=()=>chaptered(p)?group:p
function ensureScene(g){
  if(chaptered(p) && !g.scenes.length) g.scenes.push(newScene('First scene'))
}
function sync(){
  p=library.projects.find(x=>x.id===library.active)||library.projects[0]
  items=scenes(p)
  scene=items.find(s=>s.id===selected)||
    (chaptered(p) && p.groups.find(g=>g.id===p.activeChapter)?.scenes[0])||items[0]
  selected=scene.id
  position=items.indexOf(scene)+1
  group=p.groups.find(g=>g.scenes.includes(scene))
  if(chaptered(p)) p.activeChapter=group.id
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
  sync()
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
  $('.tools').innerHTML=`<button type="button" id="tutorial-toggle" data-do="tutorial" title="Interactive walkthrough (F2)" aria-label="Tutorial">${i('circle-help',17)}<span>Tutorial</span></button><span id="saved">${saveLabel()}</span><button class="primary" data-do="export">${i('upload',16)}Export ${i('chevron-down',15)}</button>`
  $('#cover').innerHTML=`<div class="title"><h1>${esc(p.name)}</h1>${button('rename','pencil','Rename project')}</div>
    <div class="stats"><button data-do="templates">${i('layers',16)}${esc(p.template)}${i('chevron-down',14)}</button>
    ${chaptered(p)?`<span>${i('book-open',16)}${total(p.groups.length,'chapter')}</span>`:''}
    <span>${i('list-tree',16)}${total(items.length,'scene')}</span><span>${i('sticky-note',16)}${total(p.notes.length,'note')}</span><span class="wc">${total(wordCount(p),'word')}</span></div>`
  $('#view').innerHTML=page==='Outline'?outline():page==='Notes'?notes():draft()
  if(page==='Draft'){
    $('#draft').value=currentDraft().draft
    otherWords=chaptered(p)?wordCount(p)-count(group.draft):0
  }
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
    <div class="group-title"><button data-do="fold" data-id="${g.id}" aria-expanded="${!folded.has(g.id)}">${i(folded.has(g.id)?'chevron-right':'chevron-down',16)}<span>${esc(heading(g))}</span></button>${button('group','ellipsis',chaptered(p)?'Edit '+g.label:'Edit section',g.id,'icon',18)}</div>
    ${folded.has(g.id)?'':`<div class="branch">${g.scenes.map(sceneRow).join('')||button('addScene','plus','Add scene',g.id,'text')}</div>`}
    </div>`).join('')}</div>
    ${button('addGroup','plus',chaptered(p)?'Add chapter':'Add section','','text')}
  </aside>
  <article class="panel detail">
    ${chaptered(p)?`<div class="chapter-info"><div class="line"><h3>${esc(heading(group))}</h3>
    ${button('writeChapter','pen-line','Write chapter','','bordered')}</div>
    <button class="synopsis" data-do="group" data-id="${group.id}">${esc(group.summary)||'Add a chapter summary'}</button></div>`:''}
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
const sceneOptions=current=>options(items.map((s,j)=>[s.id,(chaptered(p)?p.groups.find(g=>g.scenes.includes(s)).label+' · ':'')+number(j+1)+' · '+s.title]),current)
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
function chapterBar(){
  const n=p.groups.indexOf(group)
  return `<div class="chapter-bar">
    <div class="line">
    ${n?button('previous','arrow-left','Previous chapter'):''}
    <select id="chapter" aria-label="Choose chapter">${options(p.groups.map(g=>[g.id,heading(g)]),group.id)}</select>
    ${n<p.groups.length-1?button('next','arrow-right','Next chapter'):''}
    ${button('group','pencil','Edit chapter',group.id)}
    ${button('addGroup','plus','Add chapter','','bordered')}</div>
    <div class="line"><span>Chapter ${n+1} of ${p.groups.length}</span>
    ${button('split','list-ordered','Split at cursor','','text')}
    ${button('readStory','book-open','Entire story','','text')}</div>
    ${group.summary?`<details><summary>Chapter summary</summary><p>${esc(group.summary)}</p></details>`:''}
    </div>`
}
function draft(){
  return `<div class="split drafting">
    <aside class="panel palette"><h2>Story pieces</h2><p>Drag a scene or note into the draft, or click to insert at the cursor.</p>
    <select id="source" aria-label="Browse scenes">${sceneOptions(selected)}</select>
    <div class="pieces">${piece(scene,'scene')}${clips(selected).map(n=>piece(n,'note')).join('')}
    ${clips('').length?'<h4>Unclipped notes</h4>'+clips('').map(n=>piece(n,'note')).join(''):''}</div></aside>
    <section class="panel manuscript">${chaptered(p)?chapterBar():''}<div class="line draft-header"><h2>Draft</h2><div class="actions">
    ${button('undo','undo-2','Undo')}${button('redo','redo-2','Redo')}${button(chaptered(p)?'copyCurrent':'copy','copy',chaptered(p)?'Copy chapter':'Copy draft','','bordered')}</div></div>
    <textarea id="draft" aria-label="Story draft" placeholder="Start writing or drag a story piece here…" spellcheck="true"></textarea>
    <div class="line bottom"><span id="draftCount">${total(count(currentDraft().draft),'word')}</span>${button(chaptered(p)?'docsCurrent':'docs','external-link','Copy & open Docs','','text')}</div>
    ${chaptered(p)&&group.authorNotes?`<details class="end-notes"><summary>Author’s notes</summary><p>${esc(group.authorNotes)}</p></details>`:''}</section></div>`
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
const area=(label,value,name='body')=>`<label>${label}<textarea rows="5" name="${name}">${esc(value)}</textarea></label>`
const select=(name,label,html)=>`<label>${label}<select name="${name}">${html}</select></label>`
const action=(name,img,label,id='')=>button(name,img,label,id,'menu')
function confirmDelete(message,callback){
  modal('Delete permanently?',`<p>${esc(message)}</p>`,'Delete',()=>{callback();update()})
  dialog.querySelector('footer .primary').classList.add('danger')
}
function projectDialog(){
  modal('Projects',library.projects.map(x=>`<div class="project">${action('choose',x.id===p.id?'check':'book-open',x.name,x.id)}${library.projects.length>1?button('deleteProject','trash-2','Delete project',x.id):''}</div>`).join('')+
    '<hr>'+action('templates','plus','New project')+
    (chaptered(p)?'':action('convert','book-open','Make a chaptered copy'))+action('import','file-up','Restore from backup')+action('links','link-2','Google Docs & Drive links')+action('help','circle-help','How to use Storywell'))
}
function newProject(){
  modal('New project',field('name','Project title')+
    select('template','Structure',options(Object.keys(templates).map(t=>[t,t]),p.template))+
    '<div id="preview"></div><p>Your current project stays in Projects.</p>','Create project',d=>choose(create(d.name.trim(),d.template),true))
  const preview=()=>{
    const t=$('[name=template]').value
    $('#preview').innerHTML=t==='Chapters'
      ? '<b>Chapter 1</b><p>Start with one scene. Add chapters as you write, each with its own title, summary, draft and author’s notes.</p>'
      : templates[t].map(([label,title,...list])=>`<b>${label} · ${title}</b><p>${list.join(' · ')}</p>`).join('')
  }
  $('[name=template]').onchange=preview
  preview()
}
function sceneDialog(adding,id){
  const s=adding?newScene(''):scene
  modal(adding?'Add scene':'Edit scene',field('title','Scene title',s.title)+
    select('group',chaptered(p)?'Chapter':'Section',options(p.groups.map(g=>[g.id,heading(g)]),id||group.id))+
    area('Summary',s.body)+select('status','Status',options(statuses.map((t,j)=>[j,t]),s.status)),adding?'Add scene':'Save scene',d=>{
      const dest=p.groups.find(g=>g.id===d.group)
      if(!adding && dest!==group) group.scenes.splice(group.scenes.indexOf(s),1)
      Object.assign(s,{title:d.title.trim(),body:d.body,status:Number(d.status)})
      if(adding || dest!==group) dest.scenes.push(s)
      ensureScene(group)
      folded.delete(dest.id)
      selected=s.id
      update()
    })
}
function selectChapter(g){
  selected=g.scenes[0].id
  folded.delete(g.id)
  update()
  if(page==='Draft' && $('.chapter-bar').getBoundingClientRect().top<$('header').offsetHeight)
    $('.manuscript').scrollIntoView({block:'start'})
  if(page==='Outline') $('.row.active')?.scrollIntoView({block:'nearest'})
}
function chapterDialog(id,splitAt=null){
  const g=p.groups.find(x=>x.id===id)
  const splitting=splitAt!==null
  const index=g?p.groups.indexOf(g):splitting?p.groups.indexOf(group)+1:p.groups.length
  const positions=Array.from({length:p.groups.length+(g?0:1)},(_,j)=>[j,'Chapter '+(j+1)])
  modal(g?'Edit '+g.label:splitting?'Split chapter':'Add chapter',
    (splitting?'<p>Text after the cursor will move into the new chapter. The original outline stays in place.</p>':'')+
    field('title','Chapter title (optional)',g?.title,false)+
    (splitting?'':select('position','Position',options(positions,index)))+
    area('Chapter summary',g?.summary||'','summary')+
    area('Author’s notes',g?.authorNotes||'','authorNotes'),
    g?'Save chapter':splitting?'Split chapter':'Add chapter',d=>{
      const item=g||newChapter()
      if(g) p.groups.splice(index,1)
      if(splitting){
        // Textarea offsets use LF even for imported Windows manuscripts.
        const text=$('#draft').value
        item.draft=text.slice(splitAt)
        group.draft=text.slice(0,splitAt)
      }
      Object.assign(item,{title:d.title.trim(),summary:d.summary,authorNotes:d.authorNotes})
      p.groups.splice(splitting?index:Number(d.position),0,item)
      numberChapters(p)
      if(g===group) update()
      else selectChapter(item)
    },g&&p.groups.length>1?button('deleteChapter','trash-2','Delete chapter',g.id,'icon danger'):'')
}
function readStory(){
  modal(p.name,p.groups.map(g=>`<article class="reading"><h3>${esc(heading(g))}</h3>
    ${g.summary?`<p>${esc(g.summary)}</p>`:''}
    <div>${esc(g.draft)}</div>
    ${g.authorNotes?`<p><strong>Author’s notes</strong><br>${esc(g.authorNotes)}</p>`:''}</article>`).join(''))
}
function groupDialog(id){
  if(chaptered(p)) return chapterDialog(id)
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
  ensureScene(group)
  folded.delete(dest.id)
  update()
}
function sceneMenu(){
  modal('Scene options',action('editScene','pencil','Edit scene')+action('appendScene','pen-line','Add scene to draft')+
    (position>1?action('up','arrow-up','Move earlier'):'')+(position<items.length?action('down','arrow-down','Move later'):'')+
    (items.length>1?action('deleteScene','trash-2','Delete scene'):''))
}

function exportDialog(){
  modal('Export & backup',(chaptered(p)
    ? `<p>${total(wordCount(p),'word')} across ${total(p.groups.length,'chapter')}. Whole-story exports include chapter headings and prose. Summaries and author’s notes stay in the project backup.</p>`+
      action('copyCurrent','copy','Copy '+group.label+' text')+action('chapterText','file-text','Save '+group.label+' (.txt)')+'<hr>'
    : `<p>${total(wordCount(p),'word')} in the draft. Copy it, then paste in Google Docs with Ctrl+V.</p>`)+
    action('docs','external-link',p.doc?'Copy draft & open linked Doc':'Copy draft & open a new Doc')+
    action('copy','copy',chaptered(p)?'Copy entire story':'Copy draft')+action('word','file-down','Save manuscript (.docx)')+action('text','file-text',chaptered(p)?'Save entire story (.txt)':'Save draft (.txt)')+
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
async function download(data,ext,name=p.name){
  try{
    const bytes=data instanceof Blob ? new Uint8Array(await data.arrayBuffer()) : new TextEncoder().encode(data)
    if(await bridge.export(name,ext,bytes)) toast(ext==='json'?'Project backup saved':'Draft exported')
  }catch(e){toast('Could not export. '+e.message)}
}
async function copyDraft(open,current=false){
  const text=current?currentDraft().draft:storyText(p)
  if(!text.trim()){toast('Write something in Draft first.');return}
  try{
    if(bridge.copy(text).error) throw Error('Clipboard unavailable')
  }catch{
    modal('Copy manually',area('Select all and copy this draft',text)+(open?action('openDoc','external-link','Open Google Docs'):''))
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
  currentDraft().draft=$('#draft').value
  const words=count(currentDraft().draft)
  $('#draftCount').textContent=total(words,'word')
  $('.wc').textContent=total(otherWords+words,'word')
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
const guide=$('#walkthrough')
const lessons=guide.querySelector('iframe')
let lastFocus
function toggleTutorial(){
  if(guide.open){ guide.close(); return }
  if(pending) save()
  lastFocus=document.activeElement
  if(!lessons.hasAttribute('src')) lessons.src='Storywell-Walkthrough.html'
  guide.showModal()
  if(!lessons.hidden) lessons.contentWindow.focus()
}
$('#return-editor').onclick=()=>guide.close()
guide.addEventListener('close',()=>{
  lessons.contentWindow.postMessage('storywell:pause','*')
  if(lastFocus?.isConnected) lastFocus.focus({preventScroll:true})
})
window.addEventListener('message',event=>{
  if(event.source!==lessons.contentWindow)return
  if(event.data==='storywell:ready'){
    $('#guide-loading').hidden=true
    lessons.hidden=false
    if(guide.open) lessons.contentWindow.focus()
  }
  if(event.data==='storywell:return' && guide.open) guide.close()
})
const commands={
  tutorial:toggleTutorial,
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
  writeChapter:()=>switchTab('Draft'),
  previous:()=>selectChapter(p.groups[p.groups.indexOf(group)-1]),
  next:()=>selectChapter(p.groups[p.groups.indexOf(group)+1]),
  readStory,
  convert:()=>modal('Make a chaptered copy',field('name','Project title',p.name+' (Chapters)')+
    '<p>Each section becomes a chapter. Your entire draft starts in Chapter 1. Use Split at cursor to divide the text. Your original project stays in Projects.</p>',
    'Create copy',d=>choose(chapterCopy(p,d.name.trim()),true)),
  split:()=>{
    const editor=$('#draft')
    const pos=editor.selectionStart
    if(pos===0||pos===editor.value.length||pos!==editor.selectionEnd){
      toast('Place the cursor between two passages in your draft.')
      editor.focus()
      return
    }
    chapterDialog(null,pos)
  },
  deleteChapter:id=>{
    const g=p.groups.find(x=>x.id===id)
    if(!g||p.groups.length<2) return
    confirmDelete('Delete '+heading(g)+' with '+total(count(g.draft),'word')+', its scenes, summary and author’s notes? Note cards will remain unclipped.',()=>{
      const removed=new Set(g.scenes.map(s=>s.id))
      for(const n of p.notes) if(removed.has(n.scene)) n.scene=''
      const index=p.groups.indexOf(g)
      p.groups.splice(index,1)
      numberChapters(p)
      if(group===g) selected=(p.groups[index]||p.groups.at(-1)).scenes[0].id
    })
  },
  removeGroup:id=>{p.groups=p.groups.filter(g=>g.id!==id);update()},
  sceneMenu,up:()=>moveScene(-1),down:()=>moveScene(1),
  status:()=>modal('Scene status',statuses.map((s,j)=>action('setStatus',j===scene.status?'check':'circle-check',s,j)).join('')),
  setStatus:id=>{scene.status=Number(id);update()},
  deleteScene:()=>confirmDelete('Delete this scene? Its notes will stay in Notes, unclipped.',()=>{
    clips(selected).forEach(n=>n.scene='')
    group.scenes.splice(group.scenes.indexOf(scene),1)
    ensureScene(group)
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
  copyCurrent:()=>copyDraft(false,true),docsCurrent:()=>copyDraft(true,true),
  docs:()=>copyDraft(true),copy:()=>copyDraft(false),openDoc,
  word:()=>download(manuscript(p),'docx'),
  chapterText:()=>download(group.draft,'txt',p.name+' - '+group.label),
  text:()=>download(storyText(p),'txt'),backup:()=>download(JSON.stringify({version:1,project:p},null,2),'json'),
  import:importBackup,
  drive:()=>google(p.folder||'https://drive.google.com/drive/my-drive'),
  help:()=>modal('Using Storywell',`${action('tutorial','book-open','Interactive walkthrough (F2)')}<p>Start with Projects → New project. The Last Lightkeeper is an editable example.</p>
    <p>Choose Chapters in New project, or make a chaptered copy from Projects. Use the pencil in Draft to edit the title, position, summary and author’s notes. Split at cursor starts a new chapter with the text that follows.</p>
    <p>Copy chapter copies just the prose. Entire story previews all chapters with summaries and notes. Export saves the manuscript with chapter headings.</p>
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
  if(id==='chapter') selectChapter(p.groups.find(g=>g.id===value))
  if(id==='source'){
    if(chaptered(p) && !group.scenes.some(s=>s.id===value)){
      selected=value
      update()
      return
    }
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
    ensureScene(origin)
    selected=piece.id
  }
  update()
})
function runCommand(name){
  if(name==='tutorial') return toggleTutorial()
  if(guide.open) return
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
