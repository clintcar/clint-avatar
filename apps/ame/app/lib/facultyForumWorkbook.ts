import "server-only";
import { deflateRawSync } from "node:zlib";
type Cell = string | number | boolean | null | undefined;
export type Sheet = {name: string; rows: Cell[][]; widths?: number[]};
const xml = (x: unknown) => String(x ?? "").replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g, "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");
const decl = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const pkg = 'http://schemas.openxmlformats.org/package/2006/relationships';
function column(i:number) { let s=""; for(i++;i>0;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s; }
function sheetXml(sheet: Sheet) {
  if(sheet.rows.length > 1048576) throw Error("Excel row limit exceeded; select a smaller date range.");
  const cols = (sheet.widths ?? []).map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join("");
  const rows = sheet.rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>{
    const r=column(j)+(i+1), style=i===0?' s="1"':' s="2"';
    if(typeof v==="number" && Number.isFinite(v))return '<c r="'+r+'"'+style+'><v>'+v+'</v></c>';
    if(typeof v==="boolean")return '<c r="'+r+'" t="b"'+style+'><v>'+(v?1:0)+'</v></c>';
    const str=String(v??"");
    if(str.length>32767)throw Error("A transcript cell exceeds Excel's limit; export a smaller range or contact the administrator.");
    // Inline strings are never interpreted as formulas, including untrusted transcripts.
    return '<c r="'+r+'" t="inlineStr"'+style+'><is><t xml:space="preserve">'+xml(str)+'</t></is></c>';
  }).join("")+'</row>').join("");
  return decl+'<worksheet xmlns="'+ns+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'+(cols?'<cols>'+cols+'</cols>':'')+'<sheetData>'+rows+'</sheetData></worksheet>';
}
function crc32(b:Buffer) {let c=0xffffffff; for(const v of b){c^=v;for(let i=0;i<8;i++) c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
function zip(files:Record<string,string>) {
  const entries:Buffer[]=[],directory:Buffer[]=[];let offset=0;
  for(const [name,content] of Object.entries(files)){
    const n=Buffer.from(name),raw=Buffer.from(content),z=deflateRawSync(raw),crc=crc32(raw);
    const a=Buffer.alloc(30);a.writeUInt32LE(0x04034b50,0);a.writeUInt16LE(20,4);a.writeUInt16LE(8,8);a.writeUInt32LE(crc,14);a.writeUInt32LE(z.length,18);a.writeUInt32LE(raw.length,22);a.writeUInt16LE(n.length,26);
    const b=Buffer.alloc(46);b.writeUInt32LE(0x02014b50,0);b.writeUInt16LE(20,4);b.writeUInt16LE(20,6);b.writeUInt16LE(8,10);b.writeUInt32LE(crc,16);b.writeUInt32LE(z.length,20);b.writeUInt32LE(raw.length,24);b.writeUInt16LE(n.length,28);b.writeUInt32LE(offset,42);
    entries.push(a,n,z);directory.push(b,n);offset+=a.length+n.length+z.length;
  }
  const end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(Object.keys(files).length,8);end.writeUInt16LE(Object.keys(files).length,10);end.writeUInt32LE(directory.reduce((n,b)=>n+b.length,0),12);end.writeUInt32LE(offset,16);
  return Buffer.concat([...entries,...directory,end]);
}
export function makeWorkbook(sheets:Sheet[]){
  const files:Record<string,string>={};
  const types=sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join("");
  files["[Content_Types].xml"]=decl+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+types+'</Types>';
  files["_rels/.rels"]=decl+'<Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>';
  files["xl/workbook.xml"]=decl+'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><bookViews><workbookView/></bookViews><sheets>'+sheets.map((s,i)=>'<sheet name="'+xml(s.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join("")+'</sheets></workbook>';
  files["xl/_rels/workbook.xml.rels"]=decl+'<Relationships xmlns="'+pkg+'">'+sheets.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join("")+'<Relationship Id="rIdStyles" Type="'+rel+'/styles" Target="styles.xml"/></Relationships>';
  files["xl/styles.xml"]=decl+'<styleSheet xmlns="'+ns+'"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF333333"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  sheets.forEach((s,i)=>files["xl/worksheets/sheet"+(i+1)+".xml"]=sheetXml(s));
  return zip(files);
}
