export const chaptered = p => p.template === 'Chapters'
export const templates = {
  'Chapters': [['Chapter 1','','First scene']],
  'Three-act structure': [
    ['Act I', 'Setup', 'Opening image', 'Inciting incident', 'Crossing the threshold'],
    ['Act II', 'Confrontation', 'First obstacle', 'Midpoint reversal', 'All is lost'],
    ['Act III', 'Resolution', 'A new plan', 'Climax', 'Closing image']
  ],
  'Five-act structure': [
    ['Act I', 'Exposition', 'The ordinary world', 'The disruption'],
    ['Act II', 'Rising action', 'A difficult choice', 'Complications'],
    ['Act III', 'Climax', 'Turning point'],
    ['Act IV', 'Falling action', 'Consequences'],
    ['Act V', 'Resolution', 'The new normal']
  ],
  'Hero’s journey': [
    ['Part I','Departure','Ordinary world','Call to adventure','Refusal','Meeting the mentor','First threshold'],
    ['Part II','Initiation','Tests, allies and enemies','Approach','Ordeal','Reward'],
    ['Part III','Return','The road back','Resurrection','Return with the elixir']
  ],
  'Short story': [['Part I','Short story','Hook','Complication','Crisis','Choice','Aftermath']],
  'Mystery': [['Part I','The puzzle','Discovery','The suspects'],['Part II','Investigation','First clue','Red herring','Breakthrough'],['Part III','Revelation','Confrontation','The truth']],
  'Character arc': [['Part I','Transformation','A false belief','What they want','A test','The cost','What they need','A changed choice']],
  '3-paragraph essay': [['Part I','Essay','Introduction','Body','Conclusion']],
  '5-paragraph essay': [['Part I','Essay','Introduction','First point','Second point','Third point','Conclusion']],
  'Book report': [['Part I','Book report','Introduction','Setting and characters','Plot summary','Themes','Personal response']],
  'Biography': [['Part I','Biography','Early life','Formative experiences','Key achievements','Legacy']],
  'Blank outline': [['Part I','Untitled','First scene']]
}
export const categories = {Character:'user-round',Setting:'map-pin',Plot:'git-fork',Dialogue:'message-circle',Research:'book-open',Idea:'lightbulb'}
export const statuses = ['Planned','In progress','Complete']
export const uid = () => crypto.randomUUID()
export const scenes = p => p.groups.flatMap(g=>g.scenes)
export const count = s => (s.match(/\S+/gu)||[]).length
export const newScene = title => ({id:uid(),title,body:'',status:0})
export function newChapter(title='',draft=''){
  return {id:uid(),label:'Chapter 1',title,summary:'',authorNotes:'',draft,scenes:[newScene('First scene')]}
}
export function numberChapters(p){
  p.groups.forEach((g,index)=>{g.label='Chapter '+(index+1)})
}
export const heading = g => g.label + (g.title?' · '+g.title:'')
export const storyText = p => chaptered(p)
  ? p.groups.map(g=>heading(g)+'\n\n'+g.draft).join('\n\n')
  : p.draft
export const wordCount = p => chaptered(p)
  ? p.groups.reduce((sum,g)=>sum+count(g.draft),0)
  : count(p.draft)

// Keep the original project intact. A continuous manuscript has no reliable
// scene boundaries, so leave it together until the writer chooses a split.
export function chapterCopy(source,name){
  const p=restore({version:1,project:source})
  p.name=name
  p.template='Chapters'
  p.groups=p.groups.map((g,n)=>({
    ...newChapter(heading(g),n===0?p.draft:''),
    scenes:g.scenes.length?g.scenes:[newScene('First scene')]
  }))
  p.draft=''
  numberChapters(p)
  return p
}
export function create(name,template){
  return {id:uid(),name,template,draft:'',doc:'',folder:'',notes:[],groups:template==='Chapters'?[newChapter()]:templates[template].map(
    ([label,title,...items])=>({id:uid(),label,title,scenes:items.map(newScene)}))}
}
export function sample(){
  const p=create('The Last Lightkeeper','Three-act structure')
  const list=scenes(p)
  const parts=[
    ['The Arrival','Mara returns to the island after twelve years away. As the ferry pulls into the harbor, she sees the old lighthouse cutting through the fog. Its lamp is burning, even though her father disappeared three weeks ago.'],
    ['An Empty House','Mara finds two cups on the kitchen table. One is still warm.'],
    ['The Hidden Logbook','A loose floorboard hides a record of ships that never made port.'],
    ['Signals in the Dark','Three short flashes come from the cliffs across the bay.'],
    ['The Keeper’s Secret','Mara decodes a message in her father’s hand.'],
    ['Into the Storm','The light goes out just as the first squall hits the island.'],
    ['A Reckoning','Mara has to choose between the rescue boat and the tower.'],
    ['Relighting the Beacon','The missing ships answer, one after another.'],
    ['First Light','At dawn a familiar silhouette walks up the path.']
  ]
  parts.forEach(([title,body],i)=>Object.assign(list[i],{title,body,status:i===0?1:0}))
  const notes=[
    [0,'Character','Mara Venn','Thirty-two, a cartographer. She still counts the steps from the pier to the cottage.'],
    [0,'Setting','Greyhaven Island','Salt on the windows, gulls overhead, and a fog so thick it swallows the horizon.'],
    [0,'Dialogue','The ferryman’s warning','“Funny thing about that light. It hasn’t missed a night since he vanished.”'],
    [0,'Plot','The impossible light','The lamp needs winding every six hours. Who’s been climbing the tower?'],
    [1,'Setting','The kitchen','A clock with no hands hangs above the stove.'],
    [1,'Idea','A second visitor','Leave a single muddy footprint by the back door.'],
    [2,'Plot','The final entry','The last ship in the ledger is named after Mara.'],
    [3,'Research','Signal code','Three short flashes could be the beginning of an SOS.'],
    [4,'Character','Elias Venn','He spent forty years tending a light he never trusted.'],
    [5,'Setting','The causeway','In a spring tide the path disappears in minutes.'],
    [7,'Dialogue','An answer','“You took your time.”'],
    [8,'Idea','Closing image','The two of them count the steps home together.']
  ]
  p.notes=notes.map(([i,kind,title,body])=>({id:uid(),scene:list[i].id,kind,title,body}))
  p.draft='By the time Mara saw the island, the fog had erased everything else.\n\nShe stood at the rail with her father’s last letter folded into the pocket of her coat. Once every twelve seconds, a blade of light swept across the water.'
  return p
}

// Imports get new project and item IDs, so restoring a backup never overwrites work.
export function restore(input){
  const check = ok=>{if(!ok) throw Error('Invalid Storywell backup')}
  const str = x=>{check(typeof x==='string');return x}
  const title = x=>{check(str(x).trim());return x}
  check(input.version===1)
  const raw=input.project
  check(Object.hasOwn(templates,raw.template))
  const p=create(title(raw.name),raw.template), ids=new Map()
  p.draft=str(raw.draft)
  p.groups=raw.groups.map(g=>({id:uid(),label:title(g.label),title:chaptered(p)?str(g.title):title(g.title),scenes:g.scenes.map(s=>{
    check(!ids.has(title(s.id)) && Number.isInteger(s.status) && statuses[s.status])
    const item=newScene(title(s.title))
    ids.set(s.id,item.id)
    return {...item,body:str(s.body),status:s.status}
  })}))
  check(ids.size)
  if(chaptered(p)){
    check(p.draft==='')
    p.groups.forEach((g,n)=>{
      const source=raw.groups[n]
      check(g.scenes.length)
      g.draft=str(source.draft)
      g.summary=str(source.summary)
      g.authorNotes=str(source.authorNotes)
    })
    numberChapters(p)
    if(raw.activeChapter) p.activeChapter=p.groups[raw.groups.findIndex(g=>g.id===raw.activeChapter)]?.id
  }
  p.notes=raw.notes.map(n=>{
    check(Object.hasOwn(categories,n.kind) && (n.scene===''||ids.has(n.scene)))
    return {id:uid(),title:title(n.title),kind:n.kind,body:str(n.body),scene:ids.get(n.scene)||''}
  })
  for(const type of ['doc','folder']) if(raw[type]){
    const target=googleTarget(raw[type])
    check(target?.type===type)
    p[type]=target.url
  }
  return p
}
export function googleTarget(url){
  const doc=/^https:\/\/docs\.google\.com\/document\/(?:u\/\d+\/)?d\/([\w-]+)/.exec(url)
  const folder=/^https:\/\/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([\w-]+)/.exec(url)
  if(doc) return {type:'doc',url:'https://docs.google.com/document/d/'+doc[1]+'/edit'}
  if(folder) return {type:'folder',url:'https://drive.google.com/drive/folders/'+folder[1]}
  return null
}
