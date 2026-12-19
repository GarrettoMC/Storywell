import * as ResEdit from 'resedit'
import * as PE from 'pe-library'
import fs from 'node:fs'

const exe=PE.NtExecutable.from(fs.readFileSync('win/electron.exe'),{ignoreCert:true})
const res=PE.NtExecutableResource.from(exe)
const icon=ResEdit.Data.IconFile.from(fs.readFileSync('storywell.ico'))
ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries,1,1033,icon.icons.map(i=>i.data))
const [vi]=ResEdit.Resource.VersionInfo.fromEntries(res.entries)
vi.setFileVersion(1,1,0,0,1033)
vi.setProductVersion(1,1,0,0,1033)
vi.setStringValues({lang:1033,codepage:1200},{
  FileDescription:'Storywell writing workspace',ProductName:'Storywell',InternalName:'Storywell',
  OriginalFilename:'Storywell.exe',CompanyName:'Storywell',LegalCopyright:'Includes Electron and Chromium. See bundled licenses.'
})
vi.outputToResourceEntries(res.entries)
res.outputResource(exe)
fs.writeFileSync('win/Storywell.exe',Buffer.from(exe.generate()))
