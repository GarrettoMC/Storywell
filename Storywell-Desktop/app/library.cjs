const fs = require('node:fs')
const path = require('node:path')
const { randomUUID } = require('node:crypto')

// Stage the new file in the destination directory, so a failed write never
// truncates the original. fsync before replacing it, including on Windows.
function replace(file, content) {
  const tmp = path.join(path.dirname(file), '.storywell-' + randomUUID() + '.tmp')
  try {
    fs.writeFileSync(tmp, content, {flag:'wx', mode:0o600, flush:true})
    fs.renameSync(tmp, file)
  } finally {
    fs.rmSync(tmp, {force:true})
  }
}

function openLibrary(directory, validate) {
  fs.mkdirSync(directory, {recursive:true, mode:0o700})
  const file = path.join(directory, 'library.json')
  const previous = path.join(directory, 'previous-session.json')
  let text = null
  let recovered = false
  if (fs.existsSync(file)) {
    try {
      text = fs.readFileSync(file,'utf8')
      validate(text)
    } catch (err) {
      if (!fs.existsSync(previous)) throw err
      text = fs.readFileSync(previous,'utf8')
      validate(text)
      fs.copyFileSync(file, path.join(directory,'unreadable-' + Date.now() + '.json'))
      replace(file,text)
      recovered = true
    }
    replace(previous,text)
  } else if (fs.existsSync(previous)) {
    text = fs.readFileSync(previous,'utf8')
    validate(text)
    replace(file,text)
    recovered = true
  }
  return {get text(){return text}, recovered, save(next) {
    if (typeof next !== 'string') throw Error('Invalid project data')
    if (next === text) return
    const data = JSON.parse(next)
    if (!data.projects?.length) throw Error('No projects to save')
    replace(file,next)
    text = next
  }}
}
module.exports = {openLibrary, replace}
