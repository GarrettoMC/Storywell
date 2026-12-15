const {contextBridge, ipcRenderer} = require('electron')
contextBridge.exposeInMainWorld('storywell', {
  read: () => ipcRenderer.sendSync('library:get'),
  save: text => ipcRenderer.sendSync('library:save',text),
  open: () => ipcRenderer.invoke('project:open'),
  export: (name, ext, bytes) => ipcRenderer.invoke('project:export',name,ext,bytes),
  google: url => ipcRenderer.invoke('google:open',url),
  copy: text => ipcRenderer.sendSync('draft:copy',text),
  onCommand: callback => ipcRenderer.on('command',(_event,name)=>callback(name))
})
