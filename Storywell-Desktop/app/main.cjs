const {app,BrowserWindow,Menu,session,dialog,ipcMain,shell,clipboard} = require('electron')
const {join,resolve,extname} = require('node:path')
const {pathToFileURL} = require('node:url')
const fs = require('node:fs')
const {openLibrary,replace} = require('./library.cjs')

app.setName('Storywell')
app.setPath('userData',join(app.getPath('appData'),'Storywell'))
if (process.platform==='win32') app.setAppUserModelId('Storywell.Desktop')
const directory = join(app.getPath('userData'),'Writing')
const page = join(__dirname,'index.html')
const icon = join(__dirname,'assets','storywell.png')
let win
let tutorial

async function openWalkthrough() {
  if (tutorial && !tutorial.isDestroyed()) {
    if (tutorial.isMinimized()) tutorial.restore()
    tutorial.show()
    tutorial.focus()
    return
  }
  const guide = new BrowserWindow({
    title:'Storywell walkthrough', width:1280, height:840, minWidth:420, minHeight:480,
    parent:win, modal:false, show:false, icon, backgroundColor:'#fcfbf6',
    webPreferences:{sandbox:true, contextIsolation:true, nodeIntegration:false, webviewTag:false}
  })
  tutorial=guide
  guide.removeMenu()
  guide.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  guide.webContents.on('will-navigate',event=>event.preventDefault())
  guide.on('closed',()=>{if(tutorial===guide) tutorial=null})
  guide.webContents.on('before-input-event',(event,input)=>{
    if(input.type!=='keyDown') return
    if(input.control && input.key.toLowerCase()==='w'){event.preventDefault();guide.close()}
    else if(input.key==='F11'){event.preventDefault();guide.setFullScreen(!guide.isFullScreen())}
  })
  try {
    await guide.loadFile(join(__dirname,'Storywell-Walkthrough.html'))
    if(!guide.isDestroyed()) guide.show()
  } catch(error) {
    if(guide.isDestroyed()) return
    guide.destroy()
    if(!win.isDestroyed()) dialog.showMessageBox(win,{type:'error',message:'Could not open the Storywell walkthrough.',detail:error.message})
  }
}

function command(name) {
  return () => win.webContents.send('command',name)
}
function menu() {
  const item = (label, accelerator, name) => ({label, accelerator, click:command(name)})
  const sep = {type:'separator'}
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {label:'&File', submenu:[
      item('New project…','Ctrl+N','templates'),item('Projects…','Ctrl+P','projects'),
      item('Restore project backup…','Ctrl+O','import'), sep,
      item('Save','Ctrl+S','save'),item('Back up project…','Ctrl+Shift+S','backup'),
      item('Export…','Ctrl+E','export'),sep,
      {label:'Show writing folder', click:()=>shell.openPath(directory)},
      {role:'quit', accelerator:'Ctrl+Q'}]},
    {label:'&Edit', submenu:[{role:'undo'},{role:'redo'},sep,{role:'cut'},{role:'copy'},{role:'paste'},{role:'selectAll'}]},
    {label:'&View',submenu:[
      item('Outline','Ctrl+1','Outline'), item('Notes','Ctrl+2','Notes'),item('Draft','Ctrl+3','Draft'),
      sep,{role:'resetZoom'},{role:'zoomIn'},{role:'zoomOut'},{role:'togglefullscreen',accelerator:'F11'}]},
    {label:'&Help',submenu:[{label:'Interactive walkthrough',accelerator:'F2',click:openWalkthrough},
      item('Using Storywell','F1','help'),sep,{label:'About Storywell',click:()=>dialog.showMessageBox(win,{
      title:'About Storywell',message:'Storywell '+app.getVersion(),icon,
      detail:'Outline, Notes and Draft\n\nWriting is saved on this computer. Make regular project backups under File. Google links open in your default browser.'
    })}]}
  ]))
}
function register(library, googleTarget) {
  function trusted(event) {
    return event.sender===win.webContents && event.senderFrame===win.webContents.mainFrame &&
      event.senderFrame.url===pathToFileURL(page).href
  }
  function sync(channel, action) {
    ipcMain.on(channel,(event,value)=>{
      if(!trusted(event)) {event.returnValue={error:'Unavailable'};return}
      try {event.returnValue={value:action(value)}} catch(e){event.returnValue={error:e.message}}
    })
  }
  function handle(channel, action) {
    ipcMain.handle(channel,async(event,...args)=>{
      if(!trusted(event)) throw Error('Unavailable')
      return action(...args)
    })
  }
  sync('library:get',()=>library.text)
  sync('library:save',text=>{library.save(text);return true})
  sync('draft:copy',text=>{clipboard.writeText(text);return true})
  handle('google:open',async url=>{
    if(typeof url!=='string' || (url!==googleTarget(url)?.url &&
       !['https://docs.google.com/document/create','https://drive.google.com/drive/my-drive'].includes(url))) {
      throw Error('Invalid Google address')
    }
    await shell.openExternal(url)
  })
  handle('project:open',async()=>{
    const {filePaths,canceled}=await dialog.showOpenDialog(win,{
      title:'Restore a Storywell project',properties:['openFile'],filters:[{name:'Storywell project backup',extensions:['json']}]
    })
    if(canceled) return null
    if(extname(filePaths[0]).toLowerCase()!=='.json') throw Error('Choose a JSON backup.')
    return fs.promises.readFile(filePaths[0],'utf8')
  })
  handle('project:export',async(name,ext,bytes)=>{
    const types={docx:'Word manuscript',json:'Storywell project backup',txt:'Plain text draft'}
    if(!Object.hasOwn(types,ext)|| !(bytes instanceof Uint8Array)) throw Error('Invalid export')
    let base=name.replace(/[\x00-\x1f<>:"/\\|?*]/g,'-').trim().slice(0,120).replace(/[. ]+$/,'')||'Storywell'
    if(/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(base)) base='_'+base
    const result=await dialog.showSaveDialog(win,{title:'Save '+types[ext],
      defaultPath:join(app.getPath('documents'),base+'.'+ext),
      filters:[{name:types[ext],extensions:[ext]}]})
    if(result.canceled) return false
    const file=resolve(result.filePath)
    if(extname(file).toLowerCase()!=='.'+ext) throw Error('Use the .'+ext+' extension for this file.')
    const destination=fs.realpathSync(require('node:path').dirname(file))
    if(destination===fs.realpathSync(directory)) throw Error('Choose a folder outside Storywell’s writing folder.')
    replace(file,bytes)
    return true
  })
}
async function start() {
  const {restore,googleTarget}=await import('./model.js')
  const library=openLibrary(directory, text=>{
    const data=JSON.parse(text)
    if(!Array.isArray(data.projects)||!data.projects.length) throw Error('The library is empty.')
    for(const project of data.projects) restore({version:1,project})
  })
  session.defaultSession.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false))
  session.defaultSession.setPermissionCheckHandler(()=>false)
  session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(_info,done)=>done({cancel:true}))
  win=new BrowserWindow({title:'Storywell',width:1320,height:940,minWidth:760,minHeight:580,
    backgroundColor:'#f7f8f5',icon,show:false,
    webPreferences:{preload:join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,
      webviewTag:false,spellcheck:true}})
  register(library,googleTarget)
  menu()
  const web=win.webContents
  web.setWindowOpenHandler(()=>({action:'deny'}))
  web.on('will-navigate',event=>event.preventDefault())
  web.on('will-prevent-unload',event=>{
    if(dialog.showMessageBoxSync(win,{type:'warning',buttons:['Keep writing','Discard unsaved changes'],
        defaultId:0,cancelId:0,message:'Your latest edits are unsaved. Close Storywell anyway?'})===1) event.preventDefault()
  })
  web.on('context-menu',(_event,params)=>{
    if(!params.isEditable && !params.selectionText) return
    const words=params.dictionarySuggestions.slice(0,5).map(word=>({label:word,click:()=>web.replaceMisspelling(word)}))
    const commands=params.isEditable?[{role:'undo'},{role:'redo'},{type:'separator'},{role:'cut'},{role:'copy'},{role:'paste'},{role:'selectAll'}]:[{role:'copy'}]
    Menu.buildFromTemplate([...words,...commands]).popup({window:win})
  })
  await win.loadFile(page)
  win.show()
  if(library.recovered) dialog.showMessageBox(win,{type:'warning',message:'Storywell recovered the previous session.',
    detail:'Check your most recent edits. The last readable session is open. You can also restore a project backup from File.'})
}
if(!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance',()=>{if(win){if(win.isMinimized()) win.restore();win.focus()}})
  app.on('window-all-closed',()=>app.quit())
  app.whenReady().then(start).catch(error=>{
    dialog.showErrorBox('Storywell could not start',error.message+'\n\nWriting folder: '+directory)
    app.exit(1)
  })
}
