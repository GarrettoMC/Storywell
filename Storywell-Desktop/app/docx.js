import {chaptered,heading} from './model.js'
// Minimal OOXML package. Store UTF-8 entries uncompressed so export works offline.
const utf8=new TextEncoder()
function le16(n){return [n&255,n>>>8&255]}
function le32(n){return [...le16(n),...le16(n>>>16)]}
function crc32(bytes){
  let n=0xffffffff
  for(const byte of bytes){
    n^=byte
    for(let j=0;j<8;j++) n=(n>>>1)^((n&1)?0xedb88320:0)
  }
  return n^0xffffffff
}
function archive(files){
  const entries=[],directory=[]
  let offset=0
  for(const [path,xml] of Object.entries(files)){
    const name=utf8.encode(path), data=utf8.encode(xml)
    const fields=[...le16(20),...le16(0),...le16(0),...le16(0),...le16(33),
      ...le32(crc32(data)),...le32(data.length),...le32(data.length),...le16(name.length),...le16(0)]
    const header=new Uint8Array([...le32(0x04034b50),...fields,...name])
    entries.push(header,data)
    directory.push(...le32(0x02014b50),...le16(20),...fields,...le16(0),...le16(0),
      ...le16(0),...le32(0),...le32(offset),...name)
    offset+=header.length+data.length
  }
  const n=Object.keys(files).length
  const end=[...le32(0x06054b50),...le32(0),...le16(n),...le16(n),...le32(directory.length),...le32(offset),...le16(0)]
  return new Blob([...entries,new Uint8Array([...directory,...end])],
    {type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})
}
function paragraph(text,title=false,pageBreak=false){
  const safe=text.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'')
    .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
    .replaceAll('\t','</w:t><w:tab/><w:t xml:space="preserve">')
  return `<w:p><w:pPr>${pageBreak?'<w:pageBreakBefore/>':''}<w:spacing w:after="${title?320:0}" w:line="360" w:lineRule="auto"/>${title?'<w:jc w:val="center"/>':''}</w:pPr><w:r><w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia"/>${title?'<w:b/>':''}<w:sz w:val="${title?36:24}"/></w:rPr><w:t xml:space="preserve">${safe}</w:t></w:r></w:p>`
}
export function manuscript(p){
  const prose=text=>text.split(/\r\n?|\n/).map(line=>paragraph(line)).join('')
  const content=chaptered(p)
    ? p.groups.map((g,n)=>paragraph(heading(g),true,n>0)+prose(g.draft)).join('')
    : prose(p.draft)
  const base='http://schemas.openxmlformats.org/'
  return archive({
    '[Content_Types].xml':`<Types xmlns="${base}package/2006/content-types">
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
    </Types>`,
    '_rels/.rels':`<Relationships xmlns="${base}package/2006/relationships">
      <Relationship Id="rId1" Type="${base}officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
    </Relationships>`,
    'word/document.xml':`<w:document xmlns:w="${base}wordprocessingml/2006/main"><w:body>${paragraph(p.name,true)}${content}<w:sectPr/></w:body></w:document>`
  })
}
