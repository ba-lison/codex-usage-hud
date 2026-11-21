<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/capa-escuro.png">
  <img src="assets/capa-claro.png" alt="Codex Usage HUD · O que o Codex está fazendo, quanto resta e quem trabalha por ele" width="1280">
</picture>

<h1 align="center">Codex Usage HUD</h1>

<p align="center">No Codex, o limite da conta e o contexto da conversa ficam escondidos até atrapalhar. Este plugin abre um painel na lateral da conversa com o uso da conta, o contexto e os subagentes, e com o Codey mostrando, a cada meio segundo, o que o Codex está fazendo. Você instala com dois comandos.</p>

<p align="center">
  <img src="https://img.shields.io/badge/Vers%C3%A3o-0.5.5-2347B0?style=flat-square" alt="Versão 0.5.5">
  <img src="https://img.shields.io/badge/Codex%20Desktop-Windows-525A68?style=flat-square" alt="Codex Desktop no Windows">
  <a href="LICENSE"><img src="https://img.shields.io/badge/Licen%C3%A7a-MIT-525A68?style=flat-square" alt="Licença MIT"></a>
</p>

<p align="center">
  <a href="#começar-a-usar">Começar a usar</a> &nbsp; / &nbsp;
  <a href="#demonstração-e-recursos">Ver recursos</a> &nbsp; / &nbsp;
  <a href="#documentação-e-ajuda">Documentação</a>
</p>

---

## Sobre o projeto

Quem passa o dia no Codex conhece estas situações:

- A janela de 5 horas acaba no meio de uma tarefa, sem nenhum aviso antes.
- O contexto da conversa enche e você só percebe quando as respostas começam a perder o fio.
- Você abre subagentes e não sabe qual ainda está trabalhando, qual travou e quanto cada um já gastou.
- O Codex fica alguns minutos em silêncio e você não sabe se ele está pesquisando, rodando um comando ou parado.

O Codex Usage HUD reúne essas respostas num painel ao lado da conversa, no Codex Desktop. Ele só lê: não manda mensagens, não controla agentes e não inicia turnos do modelo.

O que muda:

- **Você vê o limite antes de bater nele.** Cada janela da conta mostra quanto já foi usado, a que horas renova e quanto falta para isso.
- **Você sabe quanto cabe na conversa.** O contexto aparece em porcentagem e em tokens, com aviso quando começa a crescer.
- **Você acompanha o trabalho em tempo real.** O Codey, o mascote do painel, muda de pose e mostra num balão o que o Codex está fazendo. O painel consulta o estado a cada 0,5 s.

## Demonstração e recursos

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/painel-escuro.png">
  <img src="assets/painel-claro.png" alt="Painel com o Codey pesquisando na web, as janelas de 5 horas e semanal, o contexto em 34% e dois subagentes" width="330">
</picture>

<sub>O painel 0.5.5 renderizado fora do Codex, com dados de exemplo: uma conversa pesquisando na web, as duas janelas da conta, o contexto e dois subagentes.</sub>

Como funciona:

1. Você abre a aba **Codex Usage HUD** na lateral da conversa.
2. O plugin lê o uso da conta pelo próprio Codex e o andamento da conversa pelos registros locais da sua máquina.
3. O painel atualiza a cada meio segundo e o Codey troca de pose conforme a ação: pesquisar, ler, editar, rodar comando, coordenar subagentes.

### O Codey e seus estados

O Codey é o mascote do Codex em pixel art de 128 px. Em cada ação, um balão na cabeça dele mostra o que está acontecendo: um globo na pesquisa, uma lupa na busca, um lápis na edição, um terminal nos comandos. Cada subagente ganha o seu próprio Codey, em tamanho menor.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/estados-escuro.png">
  <img src="assets/estados-claro.png" alt="Os 20 estados do Codey, do repouso ao erro, cada um com o balão da ação" width="750">
</picture>

Se você interrompe o Codex no meio do trabalho, o Codey não gosta: os olhos viram X, aparece o símbolo de raiva, ele levanta o notebook e joga no chão. Depois fica xingando no visor até você mandar outra coisa.

<img src="assets/codey-interrompido.gif" alt="Animação do Codey interrompido: ele levanta o notebook, joga no chão e fica xingando no visor" width="256">

### O que você consegue fazer

- Ver as janelas da conta (5 horas, semanal ou 30 dias), com porcentagem usada, horário de renovação e tempo até lá.
- Ver o contexto da conversa em porcentagem e em tokens, com o espaço livre e um aviso quando ele cresce rápido.
- Acompanhar os subagentes diretos da conversa, cada um com atividade, contexto, tempo desde o início e detalhes da tarefa, do modelo e dos tokens.
- Recolher os cartões de Conta e Contexto numa linha só, quando quiser mais espaço.
- Usar o painel nos temas claro e escuro do Codex.

## Começar a usar

Requisitos:

| Requisito | Por quê |
| --- | --- |
| Codex Desktop com plugins e abas laterais | O painel abre ao lado da conversa, dentro do aplicativo. |
| Codex CLI no `PATH` | O plugin lê o uso da conta pelo comando `codex app-server`. |
| Node.js 22 ou mais novo | É o runtime do servidor local do plugin. |
| Login feito no Codex | A conta é a fonte dos limites. Não precisa de chave de API. |

O ambiente testado é o Windows. macOS, Linux e WSL ainda não foram conferidos.

1. Instale o plugin pelo terminal:

```powershell
codex plugin marketplace add ba-lison/codex-usage-hud
codex plugin add usage-panel@codex-usage-hud
```

2. Feche o Codex Desktop por completo e abra de novo.
3. Na conversa, abra a lateral e escolha a aba **Codex Usage HUD**.

Para atualizar:

```powershell
codex plugin marketplace upgrade codex-usage-hud
codex plugin add usage-panel@codex-usage-hud
```

Depois, feche e abra o Codex de novo. O Codex guarda uma cópia por versão, e só fechar a aba pode manter a versão antiga na tela.

Para remover:

```powershell
codex plugin remove usage-panel@codex-usage-hud
codex plugin marketplace remove codex-usage-hud
```

### Estrutura

| Pasta | Conteúdo |
| --- | --- |
| `plugins/usage-panel/server/` | Servidor local: leitura da conta e dos registros da conversa |
| `plugins/usage-panel/ui/` | Painel, Codey (`mascot.js`) e testes da interface |
| `sprites/` | Gerador dos quadros do Codey e imagens de cada estado |
| `docs/` | Arquitetura, eventos do Codex e validação |

Para rodar os testes: `npm test`.

## Documentação e ajuda

| Assunto | Onde consultar |
| --- | --- |
| Como os dados chegam ao painel | [docs/architecture.md](docs/architecture.md) |
| Eventos do Codex que mudam a pose do Codey | [docs/hooks.md](docs/hooks.md) |
| O que foi testado e como | [docs/validation.md](docs/validation.md) |
| Problemas e sugestões | [Issues](https://github.com/ba-lison/codex-usage-hud/issues) |

### Dúvidas

**O painel gasta a minha cota?** Não. Ele não conversa com o modelo. A conta é lida pelo próprio Codex, e a conversa, pelos registros que já ficam na sua máquina.

**Os meus dados saem do computador?** Não. Tudo é lido localmente. O plugin grava um diagnóstico em `<CODEX_HOME>/usage-panel/diagnostics.jsonl` com a versão e o ID da conversa; confira o arquivo antes de compartilhar trechos dele.

**A aba não aparece ou mostra a versão antiga. E agora?** Feche o Codex Desktop por completo e abra de novo. Fechar só a aba pode manter o servidor antigo na memória.

**O contexto aparece como "—".** O painel espera a primeira resposta do modelo naquela conversa para ter um número confiável. Ele não preenche com estimativa.

**Quanto o painel atrasa?** Entre meio segundo e um segundo. O Codex grava cada ação quando ela começa, e o painel consulta duas vezes por segundo.

### Limites conhecidos

- Depende do formato dos registros locais do Codex, que pode mudar entre versões do aplicativo.
- Só lê: não para, não pausa e não controla agentes.
- Mostra apenas a conversa aberta e os subagentes dela, sem histórico de custos nem outras sessões.

### Créditos e materiais de terceiros

Codex é um produto da OpenAI. Este plugin é independente e não tem afiliação nem endosso da OpenAI. Os quadros do Codey são reduzidos a partir do sprite do mascote do Codex (`plugins/usage-panel/ui/codex.webp`), que pertence à OpenAI e não está coberto pela licença MIT deste repositório.

## Autoria e licença

Desenvolvido por [Alison Cruz](https://github.com/ba-lison) · **BALISON**.

Distribuído sob a [licença MIT](LICENSE).

---

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/assinatura-escuro.svg">
    <img src="assets/assinatura-claro.svg" alt="Alison · BALISON" width="280">
  </picture>
  <br>
  <sub>Tecnologia com traço humano.</sub>
</p>
