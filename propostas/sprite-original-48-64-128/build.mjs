import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import sharp from 'sharp';

const root=new URL('../../',import.meta.url),sourceUrl=new URL('plugins/usage-panel/ui/codex.webp',root);
const source=fs.readFileSync(sourceUrl),metadata=await sharp(source).metadata();
const columns=8,rows=11,cellWidth=metadata.width/columns,cellHeight=metadata.height/rows;
if(cellWidth!==192||cellHeight!==208)throw new Error('Dimensões do sprite mudaram; conferir a divisão antes de gerar.');
const original=fs.readFileSync(new URL('plugins/usage-panel/ui/main.html',root),'utf8');
const prefix=original.match(/<script>([\s\S]*?)\/\/ Inlined into main.html/)[1];
const catalog={};vm.runInNewContext(prefix+'globalThis.states=states;})();',catalog);
const labels=['Repouso','Caminhando à direita','Caminhando à esquerda','Aceno','Salto','Reações','Pensando','Com notebook','Celebração','Olhares · faixa 10','Olhares · faixa 11'];
const sequences=[];
const frames=[];
for(let row=0;row<rows;row++){
  let occupied=0;
  for(let column=0;column<columns;column++){
    const input=await sharp(source).extract({left:column*cellWidth,top:row*cellHeight,width:cellWidth,height:cellHeight}).png().toBuffer();
    frames.push(input);
    const {data}=await sharp(input).raw().toBuffer({resolveWithObject:true});
    if(data.some((value,index)=>index%4===3&&value>0))occupied=column+1;
  }
  const state=Object.values(catalog.states).filter(state=>state.row===row).sort((a,b)=>b.count-a.count)[0];
  sequences.push({row,label:labels[row],count:occupied,playCount:state?.count??null,speed:state?.speed??null,animated:Boolean(state)});
}
const variants=[];
for(const size of [48,64,128]){
  const height=Math.round(size*cellHeight/cellWidth),sheet=Buffer.alloc(size*columns*height*rows*4);
  // Copy rows without alpha blending so the sampled RGBA values stay exact.
  for(let index=0;index<frames.length;index++){
    const pixels=await sharp(frames[index]).resize(size,height,{kernel:'nearest'}).raw().toBuffer();
    for(let y=0;y<height;y++)pixels.copy(sheet,((Math.floor(index/columns)*height+y)*size*columns+index%columns*size)*4,y*size*4,(y+1)*size*4);
  }
  const buffer=await sharp(sheet,{raw:{width:size*columns,height:height*rows,channels:4}}).png().toBuffer();
  fs.writeFileSync(new URL('sprite-'+size+'.png',import.meta.url),buffer);
  variants.push({id:String(size),width:size,height,image:'data:image/png;base64,'+buffer.toString('base64')});
}
variants.push({id:'original',width:cellWidth,height:cellHeight,image:'data:image/webp;base64,'+source.toString('base64')});
const manifest={source:'plugins/usage-panel/ui/codex.webp',sha256:crypto.createHash('sha256').update(source).digest('hex'),columns,rows,cellWidth,cellHeight,method:'Per-frame nearest-neighbor resampling; no redrawing, palette changes, added poses or extra motion.',variants:variants.map(({image,...variant})=>variant),sequences,panelStateMap:catalog.states};
fs.writeFileSync(new URL('./source-manifest.json',import.meta.url),JSON.stringify(manifest,null,2)+'\n');

let panel=original.replace('__CODEX_SPRITE__',variants[1].image);
panel=panel.replace('const selected=reduced.matches?0:offset%state.count;','const selected=reduced.matches||document.documentElement.hasAttribute("data-preview-paused")?0:offset%state.count;');
panel=panel.replace('</style>',`\n.mascot{image-rendering:pixelated}.mascot-stage .mascot{animation:none!important}.activity-prop{display:none!important}\nhtml[data-no-crown] .principal-crown{visibility:hidden}\n</style>`);
const template=fs.readFileSync(new URL('./template.html',import.meta.url),'utf8');
const safe=value=>JSON.stringify(value).replace(/</g,'\\u003c');
const result=template.replace('/*__DATA__*/',`const variants=${safe(variants)},sequences=${safe(sequences)},panelHtml=${safe(panel)};`);
fs.writeFileSync(new URL('./index.html',import.meta.url),result);
console.log(JSON.stringify({source:manifest.sha256,variants:manifest.variants,sequences:sequences.map(({row,count})=>({row,count}))},null,2));
