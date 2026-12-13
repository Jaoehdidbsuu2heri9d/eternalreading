# Efeitos de perfil e loja — atualização 0053

## Escopo e disponibilidade

O repositório é a fonte oficial. O Lovable serve para visualizar e testar a versão sincronizada. Os componentes desenham as bordas, molduras e efeitos com SVG/CSS; o catálogo, a propriedade dos itens e as compras continuam no sistema existente.

A migration `0053_cosmetic_effects_shop.sql` acrescenta seis efeitos de perfil e reajusta 36 preços em **Eternal Coins**. Não altera preços de assinatura, contratos, cobranças, configuração do Asaas, carteiras ou itens já adquiridos. Os novos efeitos e preços só ficam disponíveis após a aplicação da migration no banco por um operador autorizado; publicar o frontend ou abrir o preview não executa essa instalação.

Os efeitos usam `kind='effect'`, que já existe no inventário. Comprar entrega o item ao inventário; equipar utiliza `equip_cosmetic` e substitui somente outro item desse mesmo tipo. Moldura, borda, fundo e banner continuam independentes. Os seis novos produtos podem ser comprados por qualquer plano e permanecem utilizáveis depois da compra. Não são sorteios nem benefícios de resgate mensal do Salão dos Imortais.

## Novos efeitos

### Interface e animação

As dez auras e os dezenove temas de moldura existentes mantêm seus itens e regras de propriedade. A arte passa a usar máscaras que preservam a foto, paletas com as cores reais do catálogo, aros metálicos e movimentos lentos em detalhes específicos. O modo estático, a preferência de movimento reduzido, o modo leve e a pausa fora da tela são respeitados. Avatares menores que 48 px usam menos detalhes.

As duas lojas oferecem uma prévia com o perfil do leitor ou uma demonstração, controle de pausa e confirmação separada da compra. O inventário usa a mesma prévia antes de equipar e identifica corretamente cada moldura. Fundos e banners animam somente a camada decorativa, mantendo o conteúdo e os controles imóveis. Os efeitos de perfil aparecem atrás do conteúdo do cabeçalho, sem interceptar cliques.

As verificações de navegador usam os componentes e as rotas reais com respostas de teste isoladas. Cobrem celular, tablet e desktop, navegação por teclado, prévia sem compra, saldo insuficiente, erro e nova tentativa, confirmação de preço, equipamento e proteção de movimento. Dados fictícios existem apenas nos arquivos de teste.

| Efeito | Estilo | Raridade | Preço em Coins | Slug |
| --- | --- | --- | ---: | --- |
| Véu da Aurora | Véus em jade e lavanda | Épico | 1.400 | `profile-effect-aurora` |
| Chuva Astral | Rastros de estrelas | Épico | 1.600 | `profile-effect-starfall` |
| Jardim de Sakura | Ramos e pétalas | Épico | 1.500 | `profile-effect-sakura` |
| Brasas do Monarca | Arcos de brasa e fagulhas | Lendário | 1.900 | `profile-effect-embers` |
| Prisma Arcano | Facetas em lavanda, jade e ouro | Lendário | 2.200 | `profile-effect-prism` |
| Eclipse Soberano | Eclipse violeta e luz prateada | Mítico | 2.800 | `profile-effect-eclipse` |

Todos têm nível mínimo 1, plano `free`, disponibilidade `shop`, `keep_after_plan=true`, sem janela de expiração e sem estoque limitado. As sementes usam `ON CONFLICT DO NOTHING`, preservando alterações administrativas posteriores. Nenhuma nova moldura, borda ou categoria de inventário é criada pela migration.

## Reajuste dos itens existentes

Os alvos foram calculados sobre o catálogo verificado em **13 de dezembro de 2026**. A regra é `ceil(preço anterior × 1,35 ÷ 50) × 50`. O arredondamento pode produzir um aumento efetivo superior a 35%; por exemplo, 200 Coins passam a 300 Coins.

A migration contém os alvos fixos abaixo, sem multiplicar o preço novamente a cada execução. Atualiza apenas os slugs relacionados que continuem ativos, à venda, com disponibilidade `shop`, preço positivo e abaixo do alvo. Preços administrativos superiores permanecem intactos. Itens gratuitos, recompensas, exclusivos fora da loja, inventários, estoque e quantidade de vendas são preservados.

| Item | Antes, Coins | Alvo, Coins |
| --- | ---: | ---: |
| Aura Serena | 200 | 300 |
| Moldura Aurora | 200 | 300 |
| Prisma Aurora | 250 | 350 |
| Anel Neon | 300 | 450 |
| Neon Pulsante | 300 | 450 |
| Partículas Orbitais | 400 | 550 |
| Energia Viva | 500 | 700 |
| Cristal de Gelo | 500 | 700 |
| Circuito Fantasma | 500 | 700 |
| Raios de Energia | 600 | 850 |
| Gatinho de Algodão | 650 | 900 |
| Fundo Nebulosa | 700 | 950 |
| Chamas Eternas | 800 | 1.100 |
| Midnight Cat | 800 | 1.100 |
| Tempestade Celeste | 850 | 1.150 |
| Chama Estilizada | 900 | 1.250 |
| Runas Arcanas | 900 | 1.250 |
| Coelhinho de Páscoa | 950 | 1.300 |
| Chamas de Oni | 1.000 | 1.350 |
| Abóbora Travessa | 1.050 | 1.450 |
| Bunny Dreamland | 1.150 | 1.600 |
| Galáxia | 1.200 | 1.650 |
| Moonlit Garden | 1.200 | 1.650 |
| Sakura Spring | 1.200 | 1.650 |
| Kitsune Spirit | 1.250 | 1.700 |
| Christmas Wonderland | 1.300 | 1.800 |
| Halloween Phantom | 1.300 | 1.800 |
| Coroa Solar | 1.300 | 1.800 |
| Natal Encantado | 1.400 | 1.900 |
| Aura Solar | 1.600 | 2.200 |
| Celestial Dragon | 1.600 | 2.200 |
| Sombra Profunda | 1.600 | 2.200 |
| Eclipse Carmesim | 1.800 | 2.450 |
| Galaxy Sovereign | 2.300 | 3.150 |
| Eternal Phoenix | 2.400 | 3.250 |
| Segredo do Vazio | 2.400 | 3.250 |

## Compra com confirmação do preço

`buy_cosmetic_quoted(p_cosmetic uuid, p_expected_price integer)` retorna o saldo inteiro, como a compra anterior. A função exige autenticação, bloqueia a linha do cosmético e compara o preço atual com aquele confirmado na interface. Se houver diferença, retorna `price changed` antes de qualquer débito ou entrega. O navegador deve atualizar o catálogo e pedir nova confirmação, sem repetir automaticamente a compra.

Quando o valor coincide, a função chama `buy_cosmetic`, cuja implementação permanece inalterada. Continuam valendo as regras de saldo, propriedade, plano, nível, conquista, período de disponibilidade e estoque. Débito, registro no ledger, entrega, contagem de vendas e evento de compra pertencem à mesma transação. Uma falha desfaz todas essas operações.

O novo wrapper é `SECURITY DEFINER`, usa `search_path=''` e referências qualificadas. Somente `authenticated` recebe execução pública do wrapper. O acesso direto à função antiga é revogado de `PUBLIC`, `anon` e `authenticated`; uma aba antiga deve atualizar o aplicativo, em vez de comprar sem confirmar um preço reajustado.

Antes da migration, o frontend compatível pode usar a função antiga somente quando o servidor informa `PGRST202` para a ausência específica de `buy_cosmetic_quoted`. Erros de preço, saldo, permissão ou rede não permitem fallback. Depois da instalação, a revogação do legado também protege o intervalo de atualização do cache de RPCs.

Os gatilhos existentes de conquistas continuam funcionando. A atualização não cria multiplicadores de XP ou pontos de facção; compras e itens adquiridos ainda podem satisfazer conquistas existentes e receber as recompensas habituais.

## Instalação pelo editor SQL

Primeiro publique a versão compatível do frontend. Um operador autorizado pode então executar **o arquivo inteiro** `drizzle/manual/0053_cosmetic_effects_shop_editor.sql`, uma única vez, no editor SQL do banco correspondente ao projeto. Não execute simultaneamente outro migrador.

O arquivo exige exatamente **53 registros anteriores**, de 0000 a 0052, com os pares de hash e timestamp correspondentes ao repositório. Adquire um bloqueio exclusivo no histórico, verifica as tabelas e funções da loja e recusa estruturas novas que existam sem o registro de 0053. Não cria um histórico ausente nem corrige divergências automaticamente.

O conteúdo original de 0053 é incorporado integralmente. A atualização e seu registro em `drizzle.__drizzle_migrations` ocorrem na mesma transação. O registro usa o SHA256 original calculado pelo Drizzle e `created_at=1797166194031`, exatamente como o journal. Não use a data de execução como timestamp e não insira o registro isoladamente.

O resultado esperado é:

| Campo | Resultado |
| --- | --- |
| `migracao` | `0053_cosmetic_effects_shop` |
| `registrada` | `true` |
| `compra_cotada_disponivel` | `true` |
| `efeitos_criados` | `6` |

Se ocorrer erro, pare e encaminhe a mensagem completa para revisão. Não execute trechos separados, não edite hashes antigos e não apague histórico ou inventários para tentar prosseguir. Uma instalação parcial ou histórico divergente exige análise do estado real.

Como alternativa ao editor, o ambiente autorizado de migrations pode executar `bun run db:migrate` a partir do checkout revisado, com `LOVABLE_DB_MIGRATION_URL` fornecida pelo gerenciador de segredos. Esse comando aplica as migrations pendentes, por isso seu conjunto deve ser conferido antes da execução. Não use `drizzle-kit push` para esta atualização. A instalação pelo editor, quando concluída, é reconhecida pelo migrador e não será reaplicada.

Para regenerar e conferir o arquivo entregue:

```sh
node scripts/export-cosmetic-shop-editor.mjs
node scripts/export-cosmetic-shop-editor.mjs --check
```

O exportador anterior de 0052 continua disponível e seu arquivo SQL é preservado byte a byte. Se 0052 já estiver registrada, não a execute novamente para instalar 0053.

## Testes e operação

`tests/cosmetics-shop-db.integration.mjs` cobre os 36 alvos, seis efeitos, preservação de dados, repetição segura, edições administrativas, cotação desatualizada, permissões, débito único, saldo insuficiente, regras existentes, estoque, rollback após débito e equipamento por tipo. Carrega as funções reais `coins_apply`, `buy_cosmetic`, `equip_cosmetic`, `cosmetic_available` e auditoria do catálogo.

`tests/cosmetics-shop-editor.integration.mjs` cobre histórico ausente ou divergente, duplicação, dependências incompletas, instalação parcial, rollback, aplicação com registro exato, rejeição de reaplicação e reconhecimento pelo migrador real do Drizzle. Os testes dos editores 0052 e 0053 usam pastas temporárias delimitadas à respectiva versão, evitando executar migrations futuras em fixtures anteriores.

Com `@electric-sql/pglite@0.6.3` no ambiente de testes:

```sh
node tests/cosmetics-shop-db.integration.mjs
node tests/cosmetics-shop-editor.integration.mjs
node tests/premium-editor.integration.mjs
```

Quando a dependência está instalada fora do projeto, `PREMIUM_PGLITE_MODULE` aceita o caminho absoluto do módulo. Os testes são locais, sem banco de produção, credenciais ou chamadas ao Asaas. A fixture é o contrato mínimo necessário, não uma cópia completa do banco; não reproduz gatilhos antigos de atividade/conquistas. PGlite usa uma sessão por instância, portanto a verificação de repetição não substitui teste concorrente entre múltiplas sessões PostgreSQL.

Após a instalação, conferir no aplicativo a loja, a confirmação de preço e o equipamento dos efeitos. Uma correção posterior deve ser incremental, preservando compras e registros. Para interromper novas vendas de um efeito, a administração pode retirá-lo da loja mantendo o item ativo e os inventários existentes.
