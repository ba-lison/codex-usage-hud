# Prévia do Codex Usage HUD: o que olhar

Abra direto no navegador (duplo clique). Não precisa de servidor nem de internet. Todos os dados são fictícios.

- Painel: `C:\Users\aliso\orca\workspaces\codex-pulse\codex-usage-hud-visual\preview\index.html`
- Galeria do mascote: `C:\Users\aliso\orca\workspaces\codex-pulse\codex-usage-hud-visual\preview\gallery.html`
- Capturas prontas: `C:\Users\aliso\orca\workspaces\codex-pulse\codex-usage-hud-visual\preview\shots\`
- Hooks reais: `C:\Users\aliso\orca\workspaces\codex-pulse\codex-usage-hud-visual\docs\hooks.md`
- Design system: `C:\Users\aliso\orca\workspaces\codex-pulse\codex-usage-hud-visual\docs\design-system-codex.md`
- Tokens: `C:\Users\aliso\orca\workspaces\codex-pulse\codex-usage-hud-visual\preview\tokens.css`
- Sprites PNG: `C:\Users\aliso\orca\workspaces\codex-pulse\codex-usage-hud-visual\sprites\`

## Checklist

### Painel (`index.html`)
- [ ] Painel curto: cabeçalho da conversa, atividade, **Conta**, **Contexto** e **Subagentes**. Último turno, Ferramentas MCP e Outras sessões saíram.
- [ ] Em **319 px**, nada corta nem rola para o lado (a barra mostra "sem overflow horizontal").
- [ ] Claro e escuro parecem do Codex.
- [ ] Subagentes fecha e abre pelo chevron do cabeçalho.
- [ ] Cada subagente começa numa linha compacta (sprite inteiro sem coroa com o acessório da tarefa, nome · papel, ponto + atividade, ícone de camadas + contexto %, ícone de relógio + tempo desde o início), alinhada com as outras. O chevron da linha abre tarefa, tokens/contexto, modelo e barra rotulada como **Tarefa**; continua aberto após a atualização de 5 s (`shots\painel-319-subagentes.png`, `shots\painel-319-subagentes-claro.png`, `shots\painel-319-subagentes-expandido.png`, `shots\painel-420-subagentes-expandido.png`).
- [ ] **Comprimir Conta e Contexto:** cada cartão tem um chevron próprio no cabeçalho (padrão aberto). Comprimido, a Conta mostra uma linha por janela: rótulo, percentual, barra curta de 3 px, divisor e "em 2 h 13 min · 14:08" / "em 4 d 21 h · 09:00 - 23/11" (hora - data; hoje só a hora; 30 dias: "em 14 d 12 h · 00:00 - 03/12"), com todas as colunas no mesmo x nas duas linhas, a barra crescendo para ocupar a largura (sem vazio à direita), os horários começando no mesmo x logo depois do ponto (14:08 em cima de 09:00 - 23/11) e a barra e os tokens do Contexto alinhados aos da Conta (`shots\painel-420-escuro-compacto.png`) e o Contexto mostra uma linha (percentual, barra e 86k / 475k, sem "livres"). O cartão continua com o mesmo fundo e borda, só menor (`shots\painel-319-escuro-compacto.png`, `shots\painel-319-claro-compacto.png`).
- [ ] Sem janela de 5 h (cenário 9, só semanal; cenário 2, só 30 dias): uma linha só, alinhada, e o cartão encolhe (`shots\painel-319-escuro-compacto-so-semanal.png`).
- [ ] A escolha de comprimir continua após a atualização de 5 s e após trocar de cenário.
- [ ] Cenários: 5 h + semanal, 30 dias, contexto alto, sem telemetria, erro de conta, concluído, interrompido e subagentes. Ao trocar, o mascote faz uma transição curta.
- [ ] Falta de dado aparece como "—" ou aviso, nunca como zero.
- [ ] Botão "Ordem": recomendo "Conta primeiro".
- [ ] "Controle de parada (indisponível)" só aparece quando marcado, desabilitado.

### Mascote (`gallery.html`)
- [ ] **De frente e simétrico, o mesmo bicho do original?** Topo da galeria: original × pixel no mesmo tamanho (`shots\galeria-original-vs-pixel.png`).
- [ ] **Coroa centrada** em todos os quadros: seção "Coroa centrada", com a linha guia no centro da cabeça (`shots\galeria-coroa-centrada.png`). O topo da coroa balança 1 px de propósito.
- [ ] **Mexe o corpo**, não só o olho: sobe e desce, inclina a cabeça, braços e objeto na mão se movem. Veja também "Troca de estado".
- [ ] **Editando:** o lápis está na mão e escreve numa folha à frente.
- [ ] Objetos seguros na mão, não flutuando. Balões (pensar, pergunta, alerta) ficam presos à cabeça.
- [ ] Legível em 1×, 2× e 3×. O subagente não tem coroa.
- [ ] Cada pose mostra o **hook real** que a dispara; as que dizem "sem hook real" não aparecem no painel enquanto não houver fonte.
- [ ] "Movimento reduzido" congela tudo.
- [ ] **Decidir:** contorno no escuro, Original ou Claro (`shots\galeria-contorno-comparativo.png`).

## Como refazer
- Silhueta a partir do original (opcional, já embutida em `mascot.js`): `node preview/tools/derive-from-original.mjs`
- Sprites: `node sprites/build-sprites.mjs`
- Conferência e capturas (usa Playwright já instalado fora do projeto): defina `PULSE_PLAYWRIGHT` com a URL `file://` do `index.mjs` do pacote e rode `node preview/tools/verify-preview.mjs`. O resultado fica em `preview/shots/verificacao.txt`.
