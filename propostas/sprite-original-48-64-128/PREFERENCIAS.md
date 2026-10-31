# Comparação do sprite original: 48, 64 e 128

Correção pedida por Bali em 2026-10-30: a proposta desenhada em 32 pixels não ficou boa. Comparar 48, 64 e 128 usando os looks, expressões e movimentos que já existem no pacote do Codex. Não criar desenhos, expressões, acessórios ou animações novos. Os óculos acrescentados à leitura na proposta anterior não foram aprovados.

## Fonte conferida

O arquivo local `plugins/usage-panel/ui/codex.webp` tem 1536 × 2288 pixels, dividido em 8 colunas e 11 faixas de células de 192 × 208. São 74 células ocupadas e 14 transparentes. SHA-256: `ac2990f24d55372411cebdc66a726e1fcbf5e80ec95378e2d25a6241abbedf88`.

O personagem com notebook está na faixa 8 (índice 7). É a pose já usada pelo painel para leitura, edição, terminal, web e agentes. Ele não usa óculos no arquivo original.

As faixas, contagens e velocidades encontradas no HTML do painel foram registradas em `source-manifest.json`. O sprite é uma imagem sem metadados de duração: os tempos usados vêm do código local, e não de uma suposta duração embutida no WebP. As faixas de caminhada e olhares sem sequência definida no painel ficam disponíveis somente para inspeção quadro a quadro. O repouso tem sete células ocupadas na imagem, mas a reprodução existente usa seis; esse limite foi mantido.

O mapeamento existente associa compactação à faixa 9, visualmente uma celebração. Essa associação foi exposta na tabela da prévia e preservada, sem inventar uma nova pose para corrigi-la.

## Comparação

Abrir `index.html` diretamente. As três versões e a referência original aparecem no mesmo tamanho de exibição, sincronizadas no mesmo quadro. Os arquivos `sprite-48.png`, `sprite-64.png` e `sprite-128.png` são reduções determinísticas por vizinho mais próximo, célula a célula, sem redesenho, interpolação de movimento ou troca de paleta. As células ficam em 48 × 52, 64 × 69 e 128 × 139 pixels para acompanhar a proporção original; os números não indicam profundidade de cor.

O painel demonstrativo reutiliza o HTML real e seus cálculos com dados simulados. Ele permite alternar a resolução e as atividades existentes. Acessórios em balões e movimentos extras de CSS ficam ocultos/desligados; o movimento visível vem da troca dos quadros originais. A coroa já existente pode ser desligada pelo controle correspondente.

## Fontes e testes

- `build.mjs` gera os três sprites, o manifesto e o HTML autocontido a partir de `template.html`. Requer as dependências já presentes no projeto. Executar `node propostas/sprite-original-48-64-128/build.mjs` na raiz.
- `verify.mjs` confere todos os 264 quadros de saída (88 posições × três resoluções), comparando RGBA com o redimensionamento esperado da célula original; também testa o HTML em Playwright. `PULSE_PLAYWRIGHT` informa a URL do módulo externo, e `PULSE_BROWSER` pode informar o executável do navegador.
- `verification.json` registra o resultado. As capturas de comparação e página completa ficam nesta mesma pasta.

Próximo passo: Bali escolher a resolução e indicar os próximos ajustes. A proposta anterior foi preservada como histórico rejeitado. A instalação ativa e os arquivos de execução do plugin não foram alterados nesta revisão; a integração ainda não foi conferida na webview real.
