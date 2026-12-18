// Minimal ZIP writer for browser-generated PDF reports. PDFs are already
// compressed, so store them without a second compression pass.
const CRC_TABLE = Uint32Array.from({length:256}, (_,i) => {
  let c=i;
  for(let bit=0;bit<8;bit++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);
  return c>>>0;
});
function crc32(data:Uint8Array) {
  let c=0xffffffff;
  for(const byte of data)c=CRC_TABLE[(c^byte)&255]!^(c>>>8);
  return (c^0xffffffff)>>>0;
}
export async function createReportZip(files:{name:string;blob:Blob}[]):Promise<Blob>{
  const parts:BlobPart[]=[], directory:BlobPart[]=[];
  const encoder=new TextEncoder();
  let offset=0, directorySize=0;
  for(const file of files){
    const name=encoder.encode(file.name);
    const data=new Uint8Array(await file.blob.arrayBuffer());
    const crc=crc32(data), size=data.byteLength;
    if(size>0xffffffff||offset+30+name.length+size>0xffffffff)throw Error("Batch is too large for a ZIP archive.");
    const local=new ArrayBuffer(30+name.length), l=new DataView(local);
    l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x800,true);
    l.setUint16(12,33,true); // DOS date: Jan 1, 1980; time unspecified.
    l.setUint32(14,crc,true);l.setUint32(18,size,true);l.setUint32(22,size,true);l.setUint16(26,name.length,true);
    new Uint8Array(local).set(name,30);
    parts.push(local,data);
    const central=new ArrayBuffer(46+name.length), c=new DataView(central);
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x800,true);
    c.setUint16(14,33,true);
    c.setUint32(16,crc,true);c.setUint32(20,size,true);c.setUint32(24,size,true);c.setUint16(28,name.length,true);
    c.setUint32(42,offset,true);
    new Uint8Array(central).set(name,46);
    directory.push(central);directorySize+=central.byteLength;offset+=local.byteLength+size;
  }
  if(files.length>65535||offset+directorySize+22>0xffffffff)throw Error("Batch is too large for a ZIP archive.");
  const end=new ArrayBuffer(22), e=new DataView(end);
  e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);
  e.setUint32(12,directorySize,true);e.setUint32(16,offset,true);
  return new Blob([...parts,...directory,end],{type:"application/zip"});
}
export function saveBatchFile(blob:Blob,name:string){
  const url=URL.createObjectURL(blob);
  const link=document.createElement("a");link.href=url;link.download=name;
  document.body.appendChild(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
