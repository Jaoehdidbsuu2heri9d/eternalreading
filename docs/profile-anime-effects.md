# Coleções Shinobi e Manhwa — efeitos de perfil 0054

## Escopo

A atualização acrescenta oito efeitos desenhados em SVG/CSS, com referências visuais de energia shinobi e fantasia de manhwa. As artes são originais. Os efeitos ocupam o tipo de item `effect`, que já existe no perfil, na loja e no inventário. Não há um segundo sistema de equipamento, carteira ou compra.

O catálogo permanece no banco. A migration `0054_profile_anime_effects.sql` acrescenta oito cosméticos e duas categorias em `frame_categories`, respeitando a chave estrangeira de `cosmetics.frame_category`. As categorias organizam a descoberta dos itens; não criam novos tipos de inventário. Inserções usam `ON CONFLICT (slug) DO NOTHING` para preservar alterações administrativas posteriores.

A migration não reajusta os preços anteriores, não distribui itens automaticamente e não altera saldos, compras existentes, assinaturas ou pagamentos. A atualização 0053 e seu reajuste já devem estar instalados antes da aplicação de 0054.

## Catálogo

| Coleção | Efeito | Arte | Raridade | Preço em Eternal Coins | Slug / estilo |
| --- | --- | --- | --- | ---: | --- |
| Shinobi | Raio Shinobi | Descarga elétrica azul e ramificações | Lendário | 2.400 | `profile-effect-storm` / `storm` |
| Shinobi | Espiral de Chakra | Esfera de energia, espirais e vento | Lendário | 2.600 | `profile-effect-chakra` / `chakra` |
| Shinobi | Manto da Raposa | Caudas douradas, raposa e brasas | Mítico | 3.000 | `profile-effect-kitsune` / `kitsune` |
| Shinobi | Olho Carmesim | Selo ocular rubro e arcos de energia | Mítico | 2.800 | `profile-effect-crimson` / `crimson` |
| Manhwa | Exército das Sombras | Guerreiros de sombra e olhos violetas | Mítico | 3.200 | `profile-effect-shadow-army` / `shadow-army` |
| Manhwa | Despertar do Monarca | Coroa, adagas e descargas violetas | Mítico | 3.600 | `profile-effect-monarch` / `monarch` |
| Manhwa | Portal da Masmorra | Portal profundo, runas e fragmentos | Lendário | 2.600 | `profile-effect-dungeon` / `dungeon` |
| Manhwa | Alma do Dragão | Dragão jade e fogo espiritual | Mítico | 3.400 | `profile-effect-dragon` / `dragon` |

Todos exigem nível 1 e plano `free`, têm disponibilidade `shop`, `keep_after_plan=true`, `after_event='keep'`, não expiram e não têm estoque limitado. Os efeitos são compras diretas e permanentes. Não entram nos resgates mensais de assinatura nem em sorteios.

As oito compras somam 23.600 Coins. A tabela descreve os preços iniciais; alterações posteriores feitas pela administração continuam sendo a fonte do preço efetivo. A confirmação de compra usa a cotação atual do servidor.

## Preservação das regras existentes

`buy_cosmetic_quoted` continua sendo o ponto de compra autenticado. O servidor bloqueia o item, compara o valor confirmado pelo leitor e chama o fluxo existente de compra. Cotação desatualizada, saldo insuficiente ou item já adquirido continuam impedindo o débito. A migration 0054 não redefine funções, permissões, políticas ou gatilhos.

`equip_cosmetic` exige a propriedade do cosmético comprado e troca somente o efeito equipado. Moldura, borda, banner e fundo permanecem em seus próprios tipos. Os itens anteriores continuam no inventário. Nenhum benefício de leitura, XP ou facção é acrescentado por esses efeitos.

O frontend usa os mesmos estilos registrados para mostrar a arte no perfil real, na prévia e no inventário. As camadas são decorativas e não interceptam os controles do perfil. As proteções existentes de movimento reduzido, modo leve e pausa fora da tela devem continuar ativas.

## Instalação

O repositório é a fonte oficial. O Lovable serve para visualizar e testar a versão sincronizada. O commit do frontend não executa a migration no banco.

Após a sincronização da versão compatível, um operador autorizado pode executar **o arquivo inteiro** `drizzle/manual/0054_profile_anime_effects_editor.sql`, uma única vez, no editor SQL do banco correspondente ao projeto. Não execute outro migrador simultaneamente.

O instalador exige exatamente 54 registros anteriores, de 0000 a 0053. Ele confere cada par de hash e timestamp, bloqueia o histórico, verifica as tabelas e funções necessárias e recusa efeitos de 0054 existentes sem o registro correspondente. Não cria histórico ausente nem reconcilia divergências automaticamente.

As categorias `shinobi` e `manhwa` podem ter sido criadas pela administração: nesse caso, seus nomes e configurações são preservados. Um efeito com um dos oito slugs reservado para esta migration, sem registro de 0054, exige revisão antes de prosseguir.

O conteúdo original da migration é incluído integralmente no instalador. As novas categorias, os efeitos, os eventos de auditoria gerados pelos gatilhos existentes e o registro no histórico pertencem à mesma transação. Qualquer erro impede a confirmação de todas essas alterações. O registro usa o hash original calculado pelo Drizzle e `created_at=1797166194032`, igual ao journal, sem substituir pela data de execução.

O resultado esperado é:

| Campo | Resultado |
| --- | --- |
| `migracao` | `0054_profile_anime_effects` |
| `registrada` | `true` |
| `efeitos_criados` | `8` |
| `categorias_disponiveis` | `2` |

Após a instalação, o histórico terá 55 registros. Não execute 0052 ou 0053 novamente. Em caso de erro, preserve a mensagem completa para análise e não execute trechos separados do arquivo.

Um ambiente de migrations autorizado também pode usar `bun run db:migrate` com `LOVABLE_DB_MIGRATION_URL` configurada pelo gerenciador de segredos, depois de conferir todas as migrations pendentes. A instalação pelo editor usa o mesmo histórico do Drizzle e não será reaplicada pelo migrador. Não use `drizzle-kit push` para esta atualização.

Para regenerar e conferir a exportação:

```sh
node scripts/export-profile-anime-editor.mjs
node scripts/export-profile-anime-editor.mjs --check
```

## Verificação

A vitrine da loja alterna entre os oito itens publicados no catálogo e permite pausar o movimento. A seleção apenas muda a prévia: a compra e o equipamento continuam separados. O desenho focal preserva sua proporção nos cartões, e o perfil largo reserva espaço para os controles à direita. Os testes do navegador conferem movimento real dos oito estilos, desenho e desaparecimento do raio, redução de movimento, dimensões dos controles e aplicação no perfil existente.

### Referências de direção visual

As artes são desenhadas no próprio projeto com SVG e CSS. A pesquisa de referência incluiu a esfera de chakra do [Rasengan no site oficial de Naruto](https://naruto-official.com/en/news/01_1802?nolangsuggestion=1), o [Chidori](https://naruto-official.com/en/news/01_1715), a apresentação do [Exército das Sombras em Solo Leveling: ARISE pela Netmarble](https://ch.netmarble.com/Eng/Games/Detail?bbs_code=1018&post_seq=4686) e o estudo de [raio em SVG de Darin Senneff](https://codepen.io/dsenneff/pen/oGOzZG). Nenhum código, personagem, imagem ou recurso remoto dessas páginas foi incorporado à aplicação.

### Catálogo e instalação

`tests/profile-anime-effects-db.integration.mjs` verifica os oito itens e categorias com chave estrangeira, nomes/preços/raridades, preservação integral de dados anteriores, repetição segura da semente e preservação de edições administrativas. Compra todos os itens com as funções reais de cotação, ledger e compra; depois equipa cada efeito verificando a preservação da moldura e do inventário. Também cobre item não adquirido, compra duplicada, saldo insuficiente, preço desatualizado e conservação das definições e permissões das funções.

`tests/profile-anime-effects-editor.integration.mjs` verifica a exportação exata, histórico ausente, divergente, duplicado ou com entradas extras, dependências incompletas e efeitos parcialmente instalados. Força erros tanto na inserção do catálogo quanto na última gravação do histórico, para comprovar o rollback completo. Confirma a instalação atômica, a rejeição de reaplicação e o reconhecimento pelo migrador real do Drizzle.

Os testes usam PostgreSQL isolado via PGlite e uma fixture mínima, com as funções reais carregadas das migrations existentes. Não acessam o banco de produção, o Asaas ou credenciais. A fixture não reproduz todos os gatilhos de atividade e conquistas do banco completo. A serialização da instância PGlite não substitui uma verificação de concorrência entre múltiplas sessões PostgreSQL; esta migration não altera o mecanismo de concorrência das compras.

```sh
node tests/profile-anime-effects-db.integration.mjs
node tests/profile-anime-effects-editor.integration.mjs
```

Quando PGlite está instalado fora do projeto, use `PREMIUM_PGLITE_MODULE` com o caminho absoluto de `@electric-sql/pglite/dist/index.js`. Não é necessário acrescentar a dependência à aplicação de produção.

Após a instalação autorizada, conferir os oito itens na loja, a prévia dos efeitos e o equipamento no perfil. Uma correção posterior deve ser incremental, preservando itens adquiridos e histórico. Para interromper novas vendas, retire o item da loja pela administração sem apagar o cosmético ou os inventários.
