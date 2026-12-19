import assert from 'node:assert/strict'
import {create,restore,chapterCopy,newChapter,numberChapters,wordCount,storyText,sample,templates} from '../Storywell-Desktop/app/model.js'
import {manuscript} from '../Storywell-Desktop/app/docx.js'

const roundTrip=project=>restore(JSON.parse(JSON.stringify({version:1,project})))
for(const template of Object.keys(templates)) roundTrip(create('Test',template))
const original=sample()
const before=JSON.stringify(original)
const copy=chapterCopy(original,'New copy')
assert.equal(JSON.stringify(original),before)
assert.equal(copy.groups[0].draft,original.draft)
assert.equal(copy.groups[1].draft,'')
assert.equal(copy.notes[0].scene,copy.groups[0].scenes[0].id)
assert.notEqual(copy.notes[0].scene,original.notes[0].scene)
const p=create('A & B','Chapters')
Object.assign(p.groups[0],{draft:'A final line.',summary:'private summary',authorNotes:'private notes'})
p.activeChapter=p.groups[0].id
p.groups.unshift(newChapter('Opening <night>','First line.'))
numberChapters(p)
const q=roundTrip(p)
assert.equal(q.activeChapter,q.groups[1].id)
assert.equal(q.groups[1].authorNotes,'private notes')
assert.equal(q.groups[1].summary,'private summary')
assert.equal(wordCount(q),5)
assert.equal(storyText(q),'Chapter 1 · Opening <night>\n\nFirst line.\n\nChapter 2\n\nA final line.')
// The offline Word writer stores XML without compression.
const xml=await manuscript(q).text()
assert.ok(xml.includes('Opening &lt;night&gt;') && xml.includes('A &amp; B'))
assert.ok(xml.includes('<w:pageBreakBefore/>') && !xml.includes('private'))
assert.equal(storyText(original),original.draft)
delete p.groups[1].draft
assert.throws(()=>roundTrip(p))
console.log('Chapter conversion, notes, backup, ordering and manuscript tests passed.')
