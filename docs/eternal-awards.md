# The Eternal Awards

## Votação

Cada conta autenticada pode indicar uma obra publicada por mês na página da obra. O servidor usa o horário de Brasília e recusa uma confirmação de uma edição que já terminou. Trocar de obra substitui o voto anterior. Repetir a mesma escolha preserva a data e o peso originais.

| Participante | Pontos por indicação |
| --- | ---: |
| Leitor | 1 |
| Administrador ou dono | 2 |

A função no momento da escolha determina o peso. Uma conta que acumula funções continua com apenas um voto. As funções de moderador e scan, sozinhas, valem um ponto. As indicações individuais ficam privadas. O perfil exibe a escolha apenas para o próprio leitor.

O placar em `/awards` exibe até dez obras. A classificação usa a soma dos pontos, depois o número de votos de leitores e depois quem chegou à pontuação primeiro. O identificador da obra desempata instantes idênticos. Ouro, prata e bronze são reconhecimentos das obras. A premiação não movimenta moedas, assinaturas ou XP.

## Encerramento

A primeira consulta após a virada registra o pódio de cada edição pendente que teve votos. O mês encerra à meia-noite mesmo se ninguém abrir o site nesse momento. A apuração considera as obras disponíveis na hora em que o pódio é registrado. Uma edição com menos de três obras premiará apenas as que receberam votos. Quando uma obra premiada deixa de estar publicada, o site oculta a obra e conserva as posições das outras. Não há tarefa agendada externa.

## Instalação e verificação

O arquivo `drizzle/manual/0055_eternal_awards_editor.sql` confere todo o histórico anterior de 0000 a 0054. Após sincronizar o código, o responsável pelo banco pode executar o arquivo inteiro uma única vez. Não combinar com outro migrador na mesma instalação. O resultado esperado é `registrada`, `painel` e `indicacoes` verdadeiros. Em caso de erro, interromper e conferir o histórico antes de tentar novamente.

Para testar sem dados de produção, use `node scripts/export-awards-editor.mjs --check` e `node tests/eternal-awards.integration.mjs`. A suíte de navegador inclui a indicação, a troca, os filtros e a navegação pelos resultados. Antes de instalar 0055, o catálogo continua legível e o botão de voto permanece indisponível.

Uma reversão do frontend pode ser feita em novo commit sem apagar votos ou medalhas. Se for necessário suspender votos, o responsável pelo banco pode retirar a permissão de execução de `nominate_eternal_work` de `authenticated` em uma migration corretiva e manter o histórico.
