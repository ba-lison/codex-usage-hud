// Inlined into main.html: no remote assets or browser fetches are required.
  const VERSION='0.5.1';
  const $=id=>document.getElementById(id);
  const M=globalThis.CodexPulseMascot||window.CodexPulseMascot;
  const decimal=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1});
  const number=new Intl.NumberFormat('pt-BR');
  const clock=new Intl.DateTimeFormat('pt-BR',{hour:'2-digit',minute:'2-digit',timeZone:'America/Sao_Paulo'});
  const dateLabel=new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'2-digit',timeZone:'America/Sao_Paulo'});
  const dateKey=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'America/Sao_Paulo'});
  const weekdayLabel=new Intl.DateTimeFormat('pt-BR',{weekday:'long',timeZone:'America/Sao_Paulo'});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const finite=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0;
  const tk=value=>!finite(value)?'—':value>=1000?decimal.format(value/1000)+'k':number.format(value);
  const tkr=value=>!finite(value)?'—':value>=1000?Math.round(value/1000)+'k':number.format(value);
  const pct=value=>!finite(value)?'—':Math.round(value)+'%';
  const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const percentOf=context=>finite(context?.usedTokens)&&finite(context?.limitTokens)&&context.limitTokens>0?Math.min(100,context.usedTokens/context.limitTokens*100):null;
  const noticeLevel=percent=>percent===null||percent<25?'none':percent>51?'constant':percent>=50?'suggest':'early';
  const sev=value=>!finite(value)?'none':value>=90?'danger':value>=75?'warning':'normal';
  const progressOf=agent=>{
    if(agent?.state==='done')return 100;
    if(!Array.isArray(agent?.tasks)||!agent.tasks.length)return null;
    const score=agent.tasks.reduce((sum,task)=>{
      const status=typeof task==='string'?task:task?.status;
      return sum+(status==='completed'?1:status==='inProgress'||status==='in_progress'?0.5:0);
    },0);
    return Math.min(99,Math.round(score/agent.tasks.length*100));
  };
  const ended=agent=>['done','interrupted','error'].includes(agent?.state);
  const timestamp=value=>typeof value==='number'&&Number.isFinite(value)?value:typeof value==='string'&&Number.isFinite(Date.parse(value))?Date.parse(value):null;
  const projectOf=cwd=>{
    if(typeof cwd!=='string')return null;
    const parts=cwd.trim().replace(/[\\/]+$/,'').split(/[\\/]/).filter(Boolean);
    return parts.length?parts[parts.length-1]:null;
  };
  const effortLabel=value=>{
    const key=String(value??'').trim().toLowerCase();
    return ({xhigh:'Extra alto',high:'Alto',medium:'Médio',low:'Baixo'})[key]||(key?String(value):null);
  };

  const svg=(d,cls='ic')=>`<svg class="${cls}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON={
    clock:svg('<circle cx="8" cy="8" r="6"/><path d="M8 4.8V8l2.2 1.4"/>'),
    layers:svg('<path d="m8 2.5 5.5 3L8 8.5l-5.5-3z"/><path d="m2.5 8.2 5.5 3 5.5-3M2.5 10.9l5.5 3 5.5-3"/>'),
    users:svg('<circle cx="6" cy="5.5" r="2.3"/><path d="M2 13c.4-2.3 2-3.6 4-3.6s3.6 1.3 4 3.6"/><path d="M10.6 3.4a2.2 2.2 0 0 1 0 4.2M11.8 9.6c1.2.4 2 1.6 2.2 3.4"/>'),
    alert:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 4.8v3.6M8 10.9v.3"/></svg>',
    info:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 7.2v3.9M8 4.9v.3"/></svg>',
    chev:'<svg class="chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>',
    chevBtn:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>',
  };

  const DETAIL_FALLBACK={
    idle:'Nenhuma tarefa em andamento',
    thinking:'Preparando a próxima etapa',
    web:'Consultando referências na web',
    browser:'Interagindo com o navegador',
    page:'Consultando página',
    file:'Consultando arquivos',
    search:'Buscando no projeto',
    editing:'Alterando arquivos',
    terminal:'Executando um comando',
    agents:'Acompanhando subagentes vinculados',
    question:'Aguardando sua resposta',
    image:'Gerando imagem',
    tool:'Executando ferramenta',
    timer:'Aguardando timer',
    waiting:'Aguardando próxima ação',
    turnEnded:'Turno encerrado',
    done:'A etapa foi finalizada',
    compacting:'Compactando contexto da conversa',
    interrupted:'A execução foi interrompida',
    error:'O host informou falha na atividade da conversa.',
    unavailable:'O host não forneceu eventos desta conversa.',
  };
  const PROSE_STATES=new Set(['idle','thinking','question','waiting','turnEnded','done','interrupted','error','unavailable']);
  const normalizeState=state=>{
    if(state==='reading')return 'file';
    return state&&M?.byKey?.[state]?state:'unavailable';
  };

  let data=null,failed=false,transportError=null,busy=false,disposed=false;
  let crewOpen=true;
  const compact={acc:false,ctx:false};
  const agentOpen=new Set();
  let hostContext={},globalKeys=[],hostThreadId=null,bridge='pending',parentOrigin=null,initializePromise=null;
  let pollTimer=null,clockTimer=null,watchdog=null,sequence=0;
  let mainMascot=null;
  const agentMascots=new Map();
  const pending=new Map(),crewSeen=new Map(),outcomeTimes=new Map();
  const isHidden=()=>document.hidden;

  const updateDiagnostics=()=>{
    document.documentElement.dataset.usagePanel=JSON.stringify({version:VERSION,serverVersion:data?.version??null,bridge,hostContextKeys:Object.keys(hostContext).slice(0,80),globalKeys});
  };
  const applyTheme=()=>{
    const theme=hostContext.theme??window.openai?.theme;
    document.documentElement.dataset.theme=theme==='light'||theme==='dark'?theme:matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';
    const variables=hostContext.styles?.variables;
    if(variables&&typeof variables==='object'){
      for(const [key,value]of Object.entries(variables)){
        if(/^--(?:color|font|border-radius|shadow)-[a-z0-9-]+$/i.test(key)&&typeof value==='string'&&value.length<200){
          document.documentElement.style.setProperty(key,value);
        }
      }
    }
  };
  const explicitId=value=>typeof value==='string'&&value.length<=200&&/^[a-zA-Z0-9_.:-]+$/.test(value)?value:null;
  const hostSignals=()=>{
    const signals={bridge,hostContextKeys:Object.keys(hostContext).slice(0,80).map(key=>key.slice(0,100)),globalKeys};
    const thread=explicitId(hostContext.threadId)??explicitId(hostContext.conversationId);
    const session=explicitId(hostContext.sessionId);
    if(thread)signals.threadId=thread;if(session)signals.sessionId=session;
    return JSON.stringify(signals).length<8192?signals:{bridge};
  };
  const syncHostContext=next=>{
    if(!next||typeof next!=='object')return;
    hostContext={...hostContext,...next};
    const thread=explicitId(hostContext.threadId)??explicitId(hostContext.conversationId);
    if(thread!==hostThreadId){
      hostThreadId=thread;data=null;crewSeen.clear();outcomeTimes.clear();agentOpen.clear();failed=false;transportError=null;
      render();
    }
    applyTheme();updateDiagnostics();
  };
  const notify=(method,params)=>{if(window.parent!==window)window.parent.postMessage({jsonrpc:'2.0',method,params},parentOrigin&&parentOrigin!=='null'?parentOrigin:'*');};
  const rpc=(method,params)=>new Promise((resolve,reject)=>{
    if(disposed)return reject(new Error('Painel encerrado.'));
    const id='usage-panel-'+VERSION+'-'+(++sequence)+'-'+Math.random().toString(36).slice(2);
    // Do not expire tool requests: allowing another request while one is unresolved
    // would create overlapping work. Teardown rejects all pending promises.
    const timeout=method==='ui/initialize'?setTimeout(()=>{pending.delete(id);reject(new Error('O host não respondeu à inicialização do painel.'));},bridge==='openai'?2000:4000):null;
    pending.set(id,{resolve,reject,timeout,method});
    window.parent.postMessage({jsonrpc:'2.0',id,method,params},parentOrigin&&parentOrigin!=='null'?parentOrigin:'*');
  });
  const initialize=()=>{
    if(initializePromise)return initializePromise;
    initializePromise=(async()=>{
      globalKeys=Object.keys(window.openai??{}).slice(0,80).map(key=>key.slice(0,100));
      if(window.parent===window)throw new Error('Abra o painel pela lateral do Codex.');
      bridge=typeof window.openai?.callTool==='function'?'openai':'mcp-apps';
      updateDiagnostics();
      if(bridge==='openai')syncHostContext(window.openai.hostContext);
      try{
        const result=await rpc('ui/initialize',{appInfo:{name:'usage-panel',version:VERSION},appCapabilities:{},protocolVersion:'2026-01-26'});
        notify('ui/notifications/initialized',{});
        syncHostContext(result?.hostContext);
      }catch(error){
        // Older hosts may expose callTool without implementing MCP Apps initialization.
        if(disposed||bridge!=='openai')throw error;
      }
    })().catch(error=>{initializePromise=null;throw error;});
    return initializePromise;
  };

  const windowLabelFromMins=min=>{
    if(min===300)return 'Janela de 5 horas';
    if(min===10080)return 'Janela semanal';
    if(min===43200)return 'Janela de 30 dias';
    if(!finite(min)||min<=0)return 'Janela de uso';
    return min%1440===0?`Janela de ${min/1440} dias`:`Janela de ${decimal.format(min/60)} h`;
  };
  const fullWindowLabel=w=>(typeof w?.label==='string'&&w.label.trim())?w.label.trim():windowLabelFromMins(w?.windowDurationMins);
  const shortWindowLabel=w=>{
    const min=w?.windowDurationMins;
    if(min===300)return '5 h';
    if(min===10080)return 'Semanal';
    if(min===43200)return '30 dias';
    const raw=(typeof w?.label==='string'&&w.label.trim())?w.label.trim():windowLabelFromMins(min);
    const stripped=raw.replace(/^Janela(?:\s+de)?\s+/i,'').replace(/\s*horas?$/i,' h');
    return stripped.charAt(0).toUpperCase()+stripped.slice(1);
  };
  const resetText=t=>{
    if(t===null)return 'Renovação não informada';
    const target=new Date(t),now=new Date();
    const dayDiff=Math.round((Date.parse(dateKey.format(target))-Date.parse(dateKey.format(now)))/864e5);
    if(dayDiff===0)return 'Renova às '+clock.format(target);
    if(dayDiff>0&&dayDiff<7)return 'Renova '+weekdayLabel.format(target).replace(/-feira$/i,'')+', '+clock.format(target);
    return 'Renova '+dateLabel.format(target)+', '+clock.format(target);
  };
  const resetShort=t=>{
    if(t===null)return '';
    const target=new Date(t),now=new Date();
    if(dateKey.format(target)===dateKey.format(now))return clock.format(target);
    return clock.format(target)+' - '+dateLabel.format(target);
  };
  const countdown=t=>{
    if(t===null)return '';
    const min=Math.ceil((t-Date.now())/60000);
    if(min<=0)return 'aguardando renovação';
    const d=Math.floor(min/1440),h=Math.floor((min%1440)/60),m=min%60;
    return 'em '+(d?`${d} d ${h} h`:h?`${h} h ${m} min`:`${m} min`);
  };
  const elapsed=agent=>{
    const start=timestamp(agent.startedAt),end=timestamp(agent.endedAt);
    if(start===null)return '—';
    if(ended(agent)&&end===null)return '—';
    const seconds=Math.max(0,Math.floor(((end??Date.now())-start)/1000));
    return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  };
  const trackHTML=(value,{label,sevKey,thin,isMini,ticks,id}={})=>{
    const has=finite(value);
    const clamped=has?Math.min(100,value):0;
    const classes=['track',thin?'thin':'',isMini?'mini':''].filter(Boolean).join(' ');
    const idAttr=id?` id="${id}"`:'';
    const ariaVal=has?`aria-valuenow="${Math.round(clamped)}"`:'aria-valuetext="Não informado"';
    const tickHtml=(ticks||[]).map(t=>`<span class="tick" style="left:${t}%"></span>`).join('');
    return `<div${idAttr} class="${classes}" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="100" ${ariaVal} data-sev="${sevKey||sev(value)}" data-empty="${!has}" style="--v:${clamped}">${has?'<i></i>':''}${tickHtml}</div>`;
  };

  const renderHeader=()=>{
    const slot=$('conv-slot');if(!slot)return;
    const conv=data?.conversation;
    const actKey=normalizeState(conv?.activity?.state);
    const st=M.byKey[actKey]||M.byKey.unavailable;
    const title=typeof conv?.title==='string'&&conv.title.trim()?conv.title.trim():null;
    const model=typeof conv?.model==='string'&&conv.model.trim()?conv.model.trim():null;
    const effort=typeof conv?.effort==='string'&&conv.effort.trim()?conv.effort.trim():null;
    const project=projectOf(conv?.cwd);
    const meta=[model,effortLabel(effort),project].filter(Boolean).join(' · ');
    if(!title&&!meta){slot.hidden=true;slot.innerHTML='';return;}
    slot.hidden=false;
    const dot=actKey==='error'?'bad':['done','turnEnded','idle','waiting','unavailable','interrupted'].includes(actKey)?'':'work';
    const status=actKey==='unavailable'?'Sem telemetria':dot==='work'?'Em execução':st.label;
    slot.innerHTML=`<header class="conv-h"><span class="dot ${dot}" role="img" aria-label="${esc(status)}" title="${esc(status)}"></span><div>${title?`<h2 id="conv-title" class="conv-title">${esc(title)}</h2>`:''}${meta?`<p id="conv-meta" class="conv-meta" title="${esc(meta)}">${esc(meta)}</p>`:''}</div></header>`;
  };

  const renderActivity=()=>{
    const conv=data?.conversation;
    const actKey=normalizeState(conv?.activity?.state);
    const st=M.byKey[actKey]||M.byKey.unavailable;
    const detail=conv?.activity?.detail||(actKey==='unavailable'?conv?.reason||DETAIL_FALLBACK.unavailable:DETAIL_FALLBACK[actKey]||'');
    const prose=PROSE_STATES.has(actKey)||!conv?.activity?.detail;
    const stage=$('mascot-stage');
    if(stage){
      stage.dataset.state=actKey;
      stage.setAttribute('aria-label','Codex: '+st.label);
      if(!mainMascot&&M?.mount)mainMascot=M.mount(stage,{state:actKey,crown:true});
      else if(mainMascot)mainMascot.set(actKey,true);
    }
    if($('activity-title'))$('activity-title').textContent=st.label;
    if($('activity-detail')){
      $('activity-detail').textContent=detail;
      $('activity-detail').className='act-detail'+(prose?' prose':'');
      $('activity-detail').setAttribute('title',detail);
    }
    if($('activity-meta')){
      const updated=timestamp(data?.updatedAt);
      let metaText='Sem eventos recebidos';
      if(conv?.available){
        if(finite(conv.consumedTokens))metaText=`Consumo ${tk(conv.consumedTokens)} tokens`+(updated!==null?` · ${clock.format(new Date(updated))}`:'');
        else if(updated!==null)metaText=`Atualizado às ${clock.format(new Date(updated))}`;
        else metaText='Telemetria ativa';
      }
      $('activity-meta').textContent=metaText;
    }
  };

  const renderAccount=()=>{
    const card=$('acc-card');if(!card)return;
    const isCompact=!!compact.acc;
    card.dataset.compact=String(isCompact);
    const action=isCompact?'Expandir':'Comprimir';
    const accountError=typeof data?.accountError==='string'&&data.accountError.trim()?data.accountError.trim():null;
    const windows=Array.isArray(data?.windows)?data.windows:[];
    let body='';
    if(accountError){
      body=isCompact
        ?`<div id="account-error" class="alert danger" role="status">${ICON.alert}<p><b>Conta indisponível</b></p></div>`
        :`<div id="account-error" class="alert danger" role="status">${ICON.alert}<p><b>Conta indisponível</b>${esc(accountError)} Os demais blocos seguem válidos.</p></div>`;
    }else if(!windows.length){
      body=isCompact
        ?`<div class="mini-grid"><div class="mini-row acc"><span class="lbl">Uso</span><span class="val">—</span>${trackHTML(null,{label:'Consumo da conta',thin:true,isMini:true})}<span class="vdiv" aria-hidden="true"></span><span class="none">Sem leitura</span></div></div>`
        :`<div class="win"><div class="win-top"><span class="win-label">Janela de uso</span><span class="win-val"><b class="num">—</b> usado</span></div>${trackHTML(null,{label:'Consumo da conta'})}<div class="win-foot"><span>Sem leitura da conta</span><span class="cd num"></span></div></div>`;
    }else if(isCompact){
      body=`<div class="mini-grid">${windows.map(w=>{
        const full=fullWindowLabel(w),short=shortWindowLabel(w);
        const used=finite(w.usedPercent)?Math.min(100,w.usedPercent):null;
        const reset=timestamp(w.resetsAt);
        return `<div class="mini-row acc"><span class="lbl" title="${esc(full+' · '+resetText(reset))}">${esc(short)}</span><span class="val">${pct(used)}</span>${trackHTML(used,{label:'Consumo em '+full.toLowerCase(),thin:true,isMini:true})}<span class="vdiv" aria-hidden="true"></span>${reset!==null?`<span class="cd" data-cd="${reset}">${countdown(reset)}</span><span class="sep" aria-hidden="true">·</span><span class="at">${resetShort(reset)}</span>`:'<span class="none">Renovação não informada</span>'}</div>`;
      }).join('')}</div>`;
    }else{
      body=windows.map(w=>{
        const full=fullWindowLabel(w);
        const used=finite(w.usedPercent)?Math.min(100,w.usedPercent):null;
        const reset=timestamp(w.resetsAt);
        return `<div class="win"><div class="win-top"><span class="win-label">${esc(full)}</span><span class="win-val"><b class="num">${pct(used)}</b> usado</span></div>${trackHTML(used,{label:'Consumo em '+full.toLowerCase()})}<div class="win-foot"><span>${resetText(reset)}</span><span class="cd num"${reset!==null?` data-cd="${reset}"`:''}>${countdown(reset)}</span></div></div>`;
      }).join('<hr class="divider">');
    }
    const hadFocus=document.activeElement?.dataset?.compact==='acc';
    card.innerHTML=`<div class="card-h">${ICON.clock}<h3 id="h-acc">Conta</h3><span class="meta">Limites de uso</span><button type="button" class="cbtn" data-compact="acc" aria-expanded="${!isCompact}" aria-controls="b-acc" title="${action} conta" aria-label="${action} conta">${ICON.chevBtn}</button></div><div class="card-b" id="b-acc">${body}</div>`;
    if(hadFocus)card.querySelector('[data-compact="acc"]')?.focus({preventScroll:true});
  };

  const renderContext=()=>{
    const card=$('ctx-card');if(!card)return;
    const isCompact=!!compact.ctx;
    card.dataset.compact=String(isCompact);
    const action=isCompact?'Expandir':'Comprimir';
    const context=data?.conversation?.context;
    const used=finite(context?.usedTokens)?context.usedTokens:null;
    const lim=finite(context?.limitTokens)&&context.limitTokens>0?context.limitTokens:null;
    const occupied=percentOf(context);
    const lvl=noticeLevel(occupied);
    const msg={
      constant:['warning','Contexto alto','Vale continuar em uma nova sessão para não perder detalhes.'],
      suggest:['warning','Metade do contexto ocupada','Vale preparar uma nova sessão.'],
      early:['note','','O contexto está crescendo.'],
    }[lvl];
    const warn=msg?(msg[0]==='note'?`<div id="context-warning" class="alert note" data-level="${lvl}">${ICON.info}<p>${msg[2]}</p></div>`:`<div id="context-warning" class="alert warning" role="note" data-level="${lvl}">${ICON.alert}<p><b>${msg[1]}</b>${msg[2]}</p></div>`):`<div id="context-warning" class="alert warning" role="note" data-level="none" hidden></div>`;
    const missing=occupied===null?`<div class="alert note">${ICON.info}<p>O Codex não enviou telemetria desta conversa. A conta continua sendo lida.</p></div>`:'';
    let body='';
    if(isCompact){
      const compactWarn=msg&&msg[0]==='warning'?`<div id="context-warning" class="alert warning" role="note" data-level="${lvl}">${ICON.alert}<p><b>${msg[1]}</b></p></div>`:`<div id="context-warning" class="alert warning" role="note" data-level="${lvl}" hidden></div>`;
      body=`<div class="mini-grid"><div class="mini-row ctx"><span class="lbl">Ocupado</span><span id="context-value" class="val">${pct(occupied)}</span>${trackHTML(occupied,{label:'Ocupação do contexto',thin:true,isMini:true,id:'context-progress'})}<span id="tokens-summary" class="tok" title="${tk(used)} / ${tk(lim)} tokens">${tkr(used)} / ${tkr(lim)}</span></div></div>${compactWarn}`;
    }else{
      body=`<div class="ctx-top"><span id="context-value" class="big">${pct(occupied)}</span><span id="tokens-summary" class="ctx-tokens"><b id="tokens-used" class="num">${tk(used)}</b> / <span id="tokens-limit" class="num">${tk(lim)}</span> tokens</span></div>${trackHTML(occupied,{label:'Ocupação do contexto',ticks:[50,75],id:'context-progress'})}<div class="ctx-foot"><span>${used!==null&&lim!==null?tk(Math.max(0,lim-used))+' livres':'Livre: não informado'}</span><span class="num">${occupied===null?'—':Math.round(100-occupied)+'% livre'}</span></div>${warn}${missing}`;
    }
    const hadFocus=document.activeElement?.dataset?.compact==='ctx';
    card.innerHTML=`<div class="card-h">${ICON.layers}<h3 id="h-ctx">Contexto</h3><span class="meta">Esta conversa</span><button type="button" class="cbtn" data-compact="ctx" aria-expanded="${!isCompact}" aria-controls="b-ctx" title="${action} contexto" aria-label="${action} contexto">${ICON.chevBtn}</button></div><div class="card-b" id="b-ctx">${body}</div>`;
    if(hadFocus)card.querySelector('[data-compact="ctx"]')?.focus({preventScroll:true});
  };

  const agentHTML=agent=>{
    const stateKey=normalizeState(agent.state);
    const st=M.byKey[stateKey]||M.byKey.unavailable;
    const isEnded=ended(agent);
    const dot=stateKey==='interrupted'||stateKey==='error'?'bad':isEnded||stateKey==='unavailable'||stateKey==='idle'||stateKey==='waiting'||stateKey==='turnEnded'?'':'work';
    const isOpen=agentOpen.has(agent.id);
    const displayName=(typeof agent.nickname==='string'&&agent.nickname.trim())?agent.nickname.trim():(typeof agent.name==='string'&&agent.name.trim())?agent.name.trim():'Subagente';
    const role=(typeof agent.role==='string'&&agent.role.trim())?agent.role.trim():null;
    const fullTitle=role?`${displayName} · ${role}`:displayName;
    const ctxPercent=percentOf(agent.context);
    const ctxTxt=pct(ctxPercent);
    const timeTxt=elapsed(agent);
    const progress=progressOf(agent);
    const safeId=esc(agent.id);
    return `<article class="agent" data-agent="${safeId}" data-ended="${isEnded}">
      <div class="agent-row">
        <div class="agent-av m-stage" data-mount="${stateKey}" data-crown="false" role="img" aria-label="Subagente: ${esc(st.label)}"></div>
        <div class="agent-id"><p class="agent-name" title="${esc(fullTitle)}">${esc(displayName)}${role?` <span class="role">· ${esc(role)}</span>`:''}</p><p class="agent-meta"><span class="dot ${dot}"></span><span>${esc(st.label)}</span></p></div>
        <span class="agent-ctx" title="Contexto do subagente" aria-label="Contexto do subagente: ${esc(ctxTxt)}">${ICON.layers}<span>${ctxTxt}</span></span>
        <time class="agent-time" data-agent-time="${safeId}" title="Tempo desde o início" aria-label="Tempo desde o início: ${esc(timeTxt)}">${ICON.clock}<span>${timeTxt}</span></time>
        <button type="button" class="agent-toggle" data-agent-toggle="${safeId}" aria-expanded="${isOpen}" aria-controls="ad-${safeId}" title="${isOpen?'Ocultar':'Mostrar'} detalhes de ${esc(displayName)}" aria-label="${isOpen?'Ocultar':'Mostrar'} detalhes de ${esc(displayName)}">${ICON.chevBtn}</button>
      </div>
      <div class="agent-detail" id="ad-${safeId}"${isOpen?'':' hidden'}>
        <p class="agent-task">${esc(agent.target||'Tarefa não informada')}</p>
        <p class="agent-nums">${tk(agent.consumedTokens)} tokens · contexto ${tk(agent.context?.usedTokens)} / ${tk(agent.context?.limitTokens)}</p>
        <p class="agent-model">${esc(agent.model||'Modelo não informado')}${agent.effort?` · ${esc(effortLabel(agent.effort))}`:''}</p>
        <div class="agent-bar"><span class="agent-bar-lbl">Tarefa</span>${trackHTML(progress,{label:'Tarefa',thin:true})}</div>
      </div>
    </article>`;
  };

  const renderCrew=()=>{
    const now=Date.now();
    for(const [id,agent]of crewSeen){
      if(ended(agent)&&now-agent._finishedSeenAt>=6000){
        crewSeen.delete(id);
        agentOpen.delete(id);
      }
    }
    const card=$('crew-card');if(!card)return;
    const crew=[...crewSeen.values()];
    for(const id of [...agentOpen])if(!crewSeen.has(id))agentOpen.delete(id);
    for(const m of agentMascots.values())m.destroy();
    agentMascots.clear();
    if(!crew.length){
      card.hidden=true;
      card.innerHTML='';
      return;
    }
    card.hidden=false;
    card.dataset.open=String(crewOpen);
    const active=crew.filter(agent=>!ended(agent)).length;
    const totalKnown=crew.every(agent=>finite(agent.consumedTokens));
    const meta=totalKnown?tk(crew.reduce((sum,agent)=>sum+agent.consumedTokens,0))+' tokens':'Consumo não informado';
    const pill=`<span class="pill" id="crew-count" title="Ativos / total" aria-label="${active} de ${crew.length} subagentes ativos">${active}/${crew.length}</span>`;
    const focusedToggle=document.activeElement?.dataset?.agentToggle;
    const focusedCrew=document.activeElement?.dataset?.toggle==='crew';
    card.innerHTML=`<button type="button" class="card-h" data-toggle="crew" aria-expanded="${crewOpen}" aria-controls="b-crew">${ICON.users}<h3 id="h-crew">Subagentes</h3>${pill}<span class="meta">${meta}</span>${ICON.chev}</button><div class="card-b crew-b" id="b-crew"${crewOpen?'':' hidden'}>${crew.map(agentHTML).join('')}</div>`;
    if(M?.mount){
      card.querySelectorAll('[data-mount]').forEach(el=>{
        const m=M.mount(el,{state:el.dataset.mount,crown:false});
        agentMascots.set(el,m);
      });
    }
    if(focusedCrew)card.querySelector('[data-toggle="crew"]')?.focus({preventScroll:true});
    else if(focusedToggle)[...card.querySelectorAll('[data-agent-toggle]')].find(el=>el.dataset.agentToggle===focusedToggle)?.focus({preventScroll:true});
  };

  const renderReadError=()=>{
    const el=$('read-error');if(!el)return;
    if(!transportError){el.hidden=true;el.innerHTML='';return;}
    el.hidden=false;
    el.innerHTML=`${ICON.alert}<p><b>Falha na leitura</b>${esc(transportError)}</p>`;
  };

  const renderFooter=()=>{
    const el=$('panel-plan');if(!el)return;
    el.textContent=data?.plan?`${data.plan} · v${VERSION}`:`v${VERSION}`;
  };

  const render=()=>{
    renderHeader();
    renderActivity();
    renderAccount();
    renderContext();
    renderCrew();
    renderReadError();
    renderFooter();
    updateDiagnostics();
  };

  const accept=next=>{
    if(!next||!Array.isArray(next.windows))return false;
    const nextThread=explicitId(next.conversation?.threadId);
    if(hostThreadId&&nextThread&&hostThreadId!==nextThread)return false;
    if(data?.conversation?.threadId!==next.conversation?.threadId){
      crewSeen.clear();outcomeTimes.clear();agentOpen.clear();
    }
    const present=new Set();
    for(const agent of next.conversation?.agents??[]){
      if(typeof agent?.id!=='string'||!agent.id)continue;
      present.add(agent.id);
      const end=timestamp(agent.endedAt);
      if(!ended(agent))outcomeTimes.delete(agent.id);
      if(ended(agent)&&!outcomeTimes.has(agent.id))outcomeTimes.set(agent.id,end??Date.now());
      crewSeen.set(agent.id,{...agent,_finishedSeenAt:ended(agent)?outcomeTimes.get(agent.id):null});
    }
    for(const [id,agent]of crewSeen)if(!present.has(id)&&!ended(agent))crewSeen.delete(id);
    data=next;failed=false;transportError=null;
    render();tickClock();return true;
  };

  const schedule=()=>{clearTimeout(pollTimer);if(!disposed&&!isHidden())pollTimer=setTimeout(update,5000);};
  const showError=message=>{
    failed=true;
    transportError=(data?'Não foi possível atualizar; os valores são da última leitura. ':'Não foi possível consultar o uso. ')+message;
    // An account/transport read failure cannot be interpreted as live conversation telemetry.
    if(data?.conversation){data={...data,conversation:null};crewSeen.clear();agentOpen.clear();}
    render();
  };
  const update=async()=>{
    if(disposed||busy||isHidden())return;
    busy=true;$('panel')?.setAttribute('aria-busy','true');
    watchdog=setTimeout(()=>{if(!disposed)showError('A consulta ainda não respondeu. Aguardando para evitar consultas simultâneas.');},20000);
    try{
      await initialize();
      if(disposed||isHidden())return;
      const boundThread=hostThreadId, args={hostSignals:hostSignals()};
      const result=await (bridge==='openai'
        ?window.openai.callTool('get_usage',args)
        :rpc('tools/call',{name:'get_usage',arguments:args}));
      if(disposed||boundThread!==hostThreadId)return;
      if(result?.isError)throw new Error(result.content?.find(item=>item.type==='text')?.text||'Falha de leitura.');
      if(!accept(result?.structuredContent))throw new Error('O plugin retornou dados incompatíveis com esta conversa.');
    }catch(error){if(!disposed)showError(error.message||'Falha de conexão.');}
    finally{clearTimeout(watchdog);busy=false;if(!disposed){$('panel')?.setAttribute('aria-busy','false');schedule();}}
  };

  const renderTimes=()=>{
    const acc=$('acc-card');
    if(acc){
      acc.querySelectorAll('[data-cd]').forEach(el=>{
        const ts=Number(el.dataset.cd);
        if(Number.isFinite(ts))el.textContent=countdown(ts);
      });
    }
  };

  const tickClock=()=>{
    clearTimeout(clockTimer);if(disposed||isHidden())return;
    renderTimes();
    const finished=[...crewSeen.values()].some(ended);
    if(finished)renderCrew();
    const crewCard=$('crew-card');
    if(crewCard){
      crewCard.querySelectorAll('[data-agent-time]').forEach(el=>{
        const agent=crewSeen.get(el.dataset.agentTime);
        if(!agent)return;
        const txt=elapsed(agent);
        const span=el.querySelector('span')||el.lastElementChild;
        if(span)span.textContent=txt;else el.textContent=txt;
        el.setAttribute('aria-label','Tempo desde o início: '+txt);
      });
    }
    clockTimer=setTimeout(tickClock,crewSeen.size?1000:15000);
  };

  const onPanelClick=event=>{
    const compactBtn=event.target.closest?.('[data-compact]');
    if(compactBtn){
      const id=compactBtn.dataset.compact;
      if(id==='acc'||id==='ctx'){
        compact[id]=!compact[id];
        if(id==='acc')renderAccount();else renderContext();
      }
      return;
    }
    const crewToggle=event.target.closest?.('[data-toggle="crew"]');
    if(crewToggle){
      crewOpen=!crewOpen;
      crewToggle.setAttribute('aria-expanded',String(crewOpen));
      const card=$('crew-card');if(card)card.dataset.open=String(crewOpen);
      const body=$('b-crew');if(body)body.hidden=!crewOpen;
      return;
    }
    const agentToggle=event.target.closest?.('[data-agent-toggle]');
    if(agentToggle){
      const id=agentToggle.dataset.agentToggle;
      const open=!agentOpen.has(id);
      if(open)agentOpen.add(id);else agentOpen.delete(id);
      const agent=crewSeen.get(id);
      const name=(typeof agent?.nickname==='string'&&agent.nickname.trim())?agent.nickname.trim():(typeof agent?.name==='string'&&agent.name.trim())?agent.name.trim():'Subagente';
      const title=(open?'Ocultar':'Mostrar')+' detalhes de '+name;
      agentToggle.setAttribute('aria-expanded',String(open));
      agentToggle.title=title;
      agentToggle.setAttribute('aria-label',title);
      const detailId=agentToggle.getAttribute('aria-controls');
      const detailEl=detailId?$(detailId):null;
      if(detailEl)detailEl.hidden=!open;
    }
  };

  const onMessage=event=>{
    if(event.source!==window.parent||disposed)return;
    const message=event.data;if(!message||message.jsonrpc!=='2.0')return;
    if(parentOrigin!==null&&event.origin!==parentOrigin)return;
    if(message.id!==undefined&&pending.has(message.id)){
      const request=pending.get(message.id);if(parentOrigin===null&&request.method==='ui/initialize')parentOrigin=event.origin;
      pending.delete(message.id);clearTimeout(request.timeout);
      if(message.error)request.reject(new Error(message.error.message||'Falha na comunicação com o host.'));else request.resolve(message.result);return;
    }
    if(parentOrigin===null)return;
    if(message.method==='ui/notifications/host-context-changed'){syncHostContext(message.params);if(!busy)update();}
    if(message.method==='ui/notifications/tool-result')accept(message.params?.structuredContent);
    if(message.method==='ui/resource-teardown'){window.parent.postMessage({jsonrpc:'2.0',id:message.id,result:{}},parentOrigin==='null'?'*':parentOrigin);dispose();}
  };
  const onGlobals=event=>{
    const globals=event.detail?.globals;if(!globals||typeof globals!=='object')return;
    globalKeys=[...new Set([...globalKeys,...Object.keys(globals)])].slice(0,80);
    if(globals.hostContext&&typeof globals.hostContext==='object')syncHostContext(globals.hostContext);
    applyTheme();updateDiagnostics();
    if(globals.toolOutput)accept(globals.toolOutput);
  };
  const onVisibility=()=>{
    clearTimeout(pollTimer);clearTimeout(clockTimer);
    $('panel')?.setAttribute('data-paused',String(isHidden()));
    if($('panel'))$('panel').dataset.paused=String(isHidden());
    M?.setPaused?.(isHidden());
    if(!isHidden()&&!disposed){tickClock();update();}
  };
  const onReduced=()=>{M?.setReducedMotion?.(reduced.matches);};
  const onScheme=()=>applyTheme();
  const scheme=matchMedia('(prefers-color-scheme: light)');
  const dispose=()=>{
    if(disposed)return;disposed=true;
    for(const timer of [pollTimer,clockTimer,watchdog])clearTimeout(timer);
    for(const request of pending.values()){clearTimeout(request.timeout);request.reject(new Error('Painel encerrado.'));}pending.clear();
    mainMascot?.destroy();mainMascot=null;
    for(const m of agentMascots.values())m.destroy();agentMascots.clear();
    $('panel')?.removeEventListener?.('click',onPanelClick);
    window.removeEventListener('message',onMessage);window.removeEventListener('openai:set_globals',onGlobals);window.removeEventListener('pagehide',dispose);
    document.removeEventListener('visibilitychange',onVisibility);reduced.removeEventListener('change',onReduced);scheme.removeEventListener('change',onScheme);
  };

  $('panel')?.addEventListener('click',onPanelClick);
  window.addEventListener('message',onMessage);window.addEventListener('openai:set_globals',onGlobals);window.addEventListener('pagehide',dispose);
  document.addEventListener('visibilitychange',onVisibility);reduced.addEventListener('change',onReduced);scheme.addEventListener('change',onScheme);
  applyTheme();
  M?.setReducedMotion?.(reduced.matches);
  M?.setPaused?.(isHidden());
  render();accept(window.openai?.toolOutput);tickClock();
  // The host waits for readiness even while the sidebar is hidden.
  if(isHidden())initialize().catch(error=>{if(!disposed)showError(error.message);});
  else update();
