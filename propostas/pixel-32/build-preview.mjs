import fs from 'node:fs';
import {pixelMascot} from './mascot.mjs';

const root=new URL('../../',import.meta.url);
let panel=fs.readFileSync(new URL('plugins/usage-panel/ui/main.html',root),'utf8');
const start=panel.indexOf('  const pose=(element,key,offset=0)=>{');
const end=panel.indexOf('  const animate=()=>{',start);
if(start<0||end<0)throw new Error('Função de poses não encontrada no painel.');
panel=panel.slice(0,start)+pixelMascot.toString()+`\n  const pose=(element,key,offset=0)=>{
    const selected=reduced.matches||document.documentElement.hasAttribute('data-preview-paused')?0:offset;
    element.innerHTML=pixelMascot(key,selected,element===$('mascot'));
  };\n`+panel.slice(end);
panel=panel.replace('</style>',`
/* Preview-only artwork. Telemetry, metrics and accessibility use the real UI. */
.mascot{background-image:none!important;background-size:auto;image-rendering:pixelated}
.mascot svg{display:block;width:100%;height:100%;image-rendering:pixelated}
.mascot-stage{flex-basis:128px;width:128px;height:140px}
.mascot-stage .mascot{left:0;bottom:6px;width:96px;height:96px}
.mascot-ground{left:22px;bottom:3px;width:54px;height:3px;border-radius:0;opacity:.24}
.agent-mascot{flex-basis:48px;width:48px;height:48px}
.activity-prop{left:66px;top:0}
.companion{gap:10px;padding-top:4px}
.prop-bubble{border-radius:5px;box-shadow:none}
.large{font-size:30px;letter-spacing:-1.2px}
.meter{padding:19px 0 22px}.tokens-line{font-size:13px}
:root[data-theme=light] .prop-bubble{background:#f2f4f8;border-color:#c3cbd7;color:#46628e}
:root[data-theme=light] .prop-bubble::after{background:#f2f4f8;border-color:#c3cbd7}
:root[data-theme=light] .thought-cloud > svg{color:#8a95a8}
:root[data-theme=light] .thought-cloud path,:root[data-theme=light] .thought-cloud circle{fill:#f2f4f8}
@media(max-width:320px){.mascot-stage{flex-basis:108px;width:108px}.companion{gap:6px}.activity-prop{left:58px}.panel{padding:16px}}
</style>`);

const markup=`<!doctype html>
<html lang="pt-BR" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="dark light"><title>Codex Pulse · estudo em pixel art</title>
<style>
:root{color-scheme:dark;--bg:#111214;--surface:#18181b;--text:#ededf1;--muted:#a1a1ac;--line:#ffffff13;--input:#202125;--accent:#a7c5ff;font:14px/1.5 'Segoe UI',system-ui,sans-serif;background:var(--bg);color:var(--text)}
:root[data-theme=light]{color-scheme:light;--bg:#f4f4f5;--surface:#fff;--text:#25262b;--muted:#666873;--line:#00000015;--input:#e9ebef;--accent:#355c99}
*{box-sizing:border-box}body{margin:0}button,select,input{font:inherit}button,select{color:inherit}button{cursor:pointer}button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid var(--accent);outline-offset:4px}button:active{transform:scale(.98)}
.workspace{max-width:1096px;padding:44px 42px 56px;margin:auto}.topline{display:flex;align-items:center;justify-content:space-between;gap:20px;padding-bottom:24px;border-bottom:1px solid var(--line)}.brand{display:flex;align-items:center;gap:10px;font-size:15px;font-weight:600;letter-spacing:-.3px}.brand svg{width:19px;height:19px;color:var(--accent)}.tag{font:11px/1.5 ui-monospace,Consolas,monospace;color:var(--muted)}
.columns{display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,440px);gap:72px;padding-top:38px;align-items:start}.eyebrow{color:var(--accent);font-size:11px;font-weight:600;margin:0 0 14px;letter-spacing:1.3px;text-transform:uppercase}h1{font-size:44px;line-height:1.08;font-weight:550;letter-spacing:-1.9px;margin:0 0 16px;text-wrap:balance}.intro{color:var(--muted);font-size:14px;line-height:1.7;max-width:355px;margin:0 0 28px}.controls{max-width:350px}.control{display:block;margin:0 0 20px}.control>span,.row-label{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;font-size:12px;color:var(--muted)}output{color:var(--text);font-variant-numeric:tabular-nums}select{width:100%;min-height:40px;border:1px solid var(--line);border-radius:7px;background:var(--input);padding:8px 10px}.segmented{display:flex;gap:3px;background:var(--input);padding:3px;border-radius:7px}.segmented button{min-height:34px;flex:1;border:0;background:transparent;border-radius:5px;font-size:12px;color:var(--muted)}.segmented button[aria-pressed=true]{color:var(--text);background:var(--surface);box-shadow:0 1px 3px #00000015}input[type=range]{width:100%;accent-color:var(--accent);margin:5px 0;cursor:pointer}.pair{display:grid;grid-template-columns:1fr 1fr;gap:24px}.note{color:var(--muted);font-size:11px;line-height:1.65;margin:24px 0 0;border-top:1px solid var(--line);padding-top:18px}
.preview-column{min-width:0}.preview-label{display:flex;align-items:center;justify-content:space-between;color:var(--muted);font:11px/1.5 ui-monospace,Consolas,monospace;margin:0 0 10px}.preview-shell{width:100%;max-width:360px;margin-left:auto;margin-right:auto;background:var(--surface);border:1px solid var(--line);border-radius:12px;overflow:hidden;box-shadow:0 14px 55px #00000015}.tab-bar{height:45px;padding:0 17px;display:flex;gap:9px;align-items:center;border-bottom:1px solid var(--line);font-size:12px;font-weight:500}.tab-bar svg{width:15px;height:15px;color:var(--accent)}.tab-marker{width:5px;height:5px;background:var(--accent);margin-left:auto;border-radius:50%}iframe{display:block;width:100%;height:900px;border:0;background:var(--surface)}.preview-foot{margin:12px 0 0;text-align:center;color:var(--muted);font-size:10px}
.gallery{border-top:1px solid var(--line);margin-top:36px;padding-top:22px}.gallery h2{font-size:12px;font-weight:500;margin:0 0 18px;color:var(--muted)}.poses{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:16px 8px}.pose{border:1px solid transparent;background:transparent;color:var(--muted);display:flex;align-items:center;flex-direction:column;gap:10px;padding:6px 2px 8px;border-radius:7px;font-size:10px;min-width:0;cursor:pointer}.pose[aria-pressed=true]{border-color:var(--line);background:var(--input);color:var(--text)}.pose svg{width:64px;height:64px;image-rendering:pixelated}.pose span{max-width:100%;overflow-wrap:anywhere;text-align:center}.gallery-note{font-size:11px;color:var(--muted);margin:18px 0 0}
@media(hover:hover) and (pointer:fine){.segmented button:hover,.pose:hover{color:var(--text)}}
@media(max-width:800px){.workspace{padding:28px 24px 40px}.columns{gap:30px;grid-template-columns:minmax(0,1fr) minmax(280px,360px)}h1{font-size:35px}.poses{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media(max-width:640px){.workspace{padding:22px 16px 32px}.topline{padding-bottom:18px}.columns{display:flex;flex-direction:column;gap:28px;padding-top:28px}.description,.controls{width:100%;max-width:none}.intro{max-width:480px;margin-bottom:24px}h1{max-width:330px;font-size:38px}.preview-column{width:100%}.preview-shell{max-width:100%!important}.poses{grid-template-columns:repeat(3,minmax(0,1fr))}.tag{font-size:10px}.gallery{margin-top:28px}.pair{gap:18px}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
</style></head><body><main class="workspace">
<header class="topline"><div class="brand"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m3 7 4 3-4 3m8 0h6"/></svg>Codex Pulse</div><span class="tag">Estudo visual · 01</span></header>
<div class="columns"><section class="description" aria-labelledby="study-title"><p class="eyebrow">Direção do mascote</p><h1 id="study-title">Um pouco mais<br>de pixel.</h1><p class="intro">O mesmo companheiro azul, redesenhado em uma malha de 32 × 32. Coroa, visor de terminal e expressões que acompanham cada atividade.</p>
<div class="controls"><label class="control"><span>Atividade</span><select id="activity"></select></label>
<div class="control"><span>Aparência</span><div class="segmented" aria-label="Tema"><button type="button" id="dark" aria-pressed="true">Escuro</button><button type="button" id="light" aria-pressed="false">Claro</button></div></div>
<div class="pair"><label class="control"><span>Uso da conta <output id="usage-output" for="usage">32%</output></span><input id="usage" type="range" min="0" max="100" value="32"></label><label class="control"><span>Contexto <output id="context-output" for="context">21%</output></span><input id="context" type="range" min="0" max="100" value="21"></label></div>
<label class="control"><span>Subagentes <output id="agents-output" for="agents">2</output></span><input id="agents" type="range" min="0" max="6" value="2"></label>
<label class="control"><span>Largura do painel</span><select id="width"><option value="280">Compacto · 280 px</option><option value="360" selected>Padrão · 360 px</option><option value="440">Amplo · 440 px</option></select></label>
<div class="control"><span>Movimento do mascote</span><div class="segmented" aria-label="Movimento"><button type="button" id="play" aria-pressed="true">Em movimento</button><button type="button" id="pause" aria-pressed="false">Pausado</button></div></div>
<p class="note">Prévia com dados simulados. Os controles alteram apenas este estudo. O painel usa a estrutura e os cálculos da interface existente; o mascote ainda não foi instalado no plugin.</p></div></section>
<section class="preview-column" aria-label="Prévia do painel"><div class="preview-label"><span>Painel lateral</span><span id="size-label">360 px</span></div><div class="preview-shell" id="shell"><div class="tab-bar"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m3 7 4 3-4 3m8 0h6"/></svg>Codex Pulse<span class="tab-marker" aria-hidden="true"></span></div><iframe id="preview" title="Codex Pulse: painel demonstrativo"></iframe></div><p class="preview-foot">Coroa no coordenador · minis sem coroa</p></section></div>
<section class="gallery" aria-label="Estados do mascote"><h2>Selecione uma expressão</h2><div class="poses" id="poses"></div><p class="gallery-note">Estética de 32 bits · desenho em SVG na malha de pixels · sem imagens remotas</p></section>
</main><script>
${pixelMascot.toString()}
const panelHtml=${JSON.stringify(panel).replace(/</g,'\\u003c')};
const states=[['idle','Em repouso'],['thinking','Pensando'],['reading','Lendo arquivos'],['editing','Editando arquivos'],['terminal','Terminal'],['web','Pesquisando na web'],['agents','Coordenando agentes'],['waiting','Esperando você'],['compacting','Compactando'],['done','Concluído'],['interrupted','Interrompido'],['error','Erro informado'],['unavailable','Sem atividade confirmada']];
const $=id=>document.getElementById(id),frame=$('preview');let theme='dark',state='thinking',paused=false,initialized=false;
$('activity').innerHTML=states.map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join('');$('activity').value=state;
$('poses').innerHTML=states.slice(0,12).map(([key,label])=>'<button type="button" class="pose" data-state="'+key+'" aria-pressed="'+(key===state)+'">'+pixelMascot(key,0,true)+'<span>'+label+'</span></button>').join('');
const post=(method,params)=>frame.contentWindow.postMessage({jsonrpc:'2.0',method,params},'*');
const epoch=Date.now();
function payload(){return {source:'visual-preview',version:'preview-pixel-32',windows:[{id:'primary',usedPercent:Number($('usage').value),resetsAt:new Date(epoch+6420000).toISOString()}],capabilities:{stopAgent:false},conversation:{threadId:'preview-only',available:true,context:{usedTokens:4750*Number($('context').value),limitTokens:475000},activity:{state,detail:state==='unavailable'?'Nenhuma atividade confirmada nesta simulação.':'Demonstração visual · '+states.find(item=>item[0]===state)[1]},agents:Array.from({length:Number($('agents').value)},(_,i)=>({id:'preview-'+i,name:['Revisão da interface','Leitura dos componentes','Conferência de acessibilidade','Verificação do painel','Revisão dos estados','Checagem do layout'][i],model:'Modelo de exemplo',state:['reading','terminal','thinking','editing','web','reading'][i],target:['Consultando os componentes locais','Executando as verificações','Conferindo os estados de foco','Ajustando os espaçamentos','Consultando referências','Revisando o tema claro'][i],tasks:['completed','in_progress','pending'],context:{usedTokens:18000+i*3200,limitTokens:200000},consumedTokens:42000+i*7900,startedAt:new Date(epoch-87000-i*13000).toISOString(),endedAt:null}))}};}
function motion(){const doc=frame.contentDocument;if(!doc)return;doc.documentElement.toggleAttribute('data-preview-paused',paused);let style=doc.getElementById('preview-pause');if(!style){style=doc.createElement('style');style.id='preview-pause';doc.head.appendChild(style);}style.textContent=paused?'*{animation-play-state:paused!important}':'';}
function resize(){const doc=frame.contentDocument;if(doc)frame.style.height=Math.ceil(doc.getElementById('panel').getBoundingClientRect().height)+'px';}
function update(){for(const id of ['usage','context'])$(id+'-output').textContent=$(id).value+'%';$('agents-output').textContent=$('agents').value;if(initialized){post('ui/notifications/tool-result',{structuredContent:payload()});setTimeout(resize,40);}}
function selectState(key){state=key;$('activity').value=key;document.querySelectorAll('.pose').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.state===key)));update();}
function setTheme(next){theme=next;document.documentElement.dataset.theme=theme;for(const id of ['dark','light'])$(id).setAttribute('aria-pressed',String(id===theme));if(initialized)post('ui/notifications/host-context-changed',{theme});}
window.addEventListener('message',event=>{if(event.source!==frame.contentWindow)return;const message=event.data;if(message?.jsonrpc!=='2.0')return;if(message.method==='ui/initialize'){initialized=true;event.source.postMessage({jsonrpc:'2.0',id:message.id,result:{hostContext:{theme,threadId:'preview-only'}}},'*');}if(message.method==='tools/call')event.source.postMessage({jsonrpc:'2.0',id:message.id,result:{structuredContent:payload()}},'*');});
frame.addEventListener('load',()=>{const doc=frame.contentDocument;new ResizeObserver(resize).observe(doc.body);const script=doc.createElement('style');script.textContent='html[data-preview-paused] .mascot{transform:none!important}';doc.head.appendChild(script);motion();});
for(const id of ['usage','context','agents'])$(id).addEventListener('input',update);
$('activity').addEventListener('change',event=>selectState(event.target.value));$('poses').addEventListener('click',event=>{const button=event.target.closest('[data-state]');if(button)selectState(button.dataset.state);});
for(const id of ['dark','light'])$(id).addEventListener('click',()=>setTheme(id));
$('width').addEventListener('change',()=>{$('shell').style.maxWidth=$('width').value+'px';$('size-label').textContent=$('width').value+' px';setTimeout(resize,40);});
for(const id of ['play','pause'])$(id).addEventListener('click',()=>{paused=id==='pause';for(const key of ['play','pause'])$(key).setAttribute('aria-pressed',String(key===id));motion();});
frame.srcdoc=panelHtml;
</script></body></html>`;
fs.writeFileSync(new URL('./index.html',import.meta.url),markup);
console.log('Prévia salva em propostas/pixel-32/index.html');
