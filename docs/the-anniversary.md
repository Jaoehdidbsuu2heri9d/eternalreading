# The Anniversary — Nossa História

Aplique uma única vez `drizzle/manual/0078_nossa_historia_editor.sql` após 0077, ou use o migrador normal. Não execute os dois métodos. O atalho da Home depende da instalação. O presente Clube Eterno de janeiro funciona separadamente.

Em **Administração → Visão geral → The Anniversary → Administração**, revise as seis datas e os prêmios. A abertura padrão é 26/12/2026 às 00h e o encerramento é 01/01/2027 às 00h em São Paulo. Alterar a data inicial desloca as seis noites, sem zerar resgates. Desmarcar Disponível no evento suspende as atividades. Acesse `/aniversario` diretamente para reativar.

- Preencha as indicações reais em cada votação, uma por linha. Preserve nomes com votos. Desative a categoria para retirar a votação.
- Configure os pesos no Portal. Cada chance é o peso dividido pelo total daquele sorteio. O cupom desconta automaticamente na loja. Pacotes não abatem peças repetidas.
- Para lançar um produto, crie a peça, selecione Criar atividade ou produto e adicione as peças e o preço. Para retirar de venda, desative o produto sem apagar cosméticos concedidos.
- Modere as memórias na aba Mural. Denúncias aparecem primeiro para a administração.
- O ranking usa capítulos validados durante o baile e ações únicas. As homenagens são resgatáveis por meta, sem depender do pódio. Após o fechamento, o acervo, o histórico e a retrospectiva ficam acessíveis.

Teste isolado com PGlite disponível no ambiente de desenvolvimento — `node tests/ball.integration.mjs`.
