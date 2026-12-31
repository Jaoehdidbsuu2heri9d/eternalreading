# Eternal Reading · Cache de leituras compartilhadas

Auditoria de 31/12/2026 UTC sobre a main em `4f3f9b5`. Integração para o servidor TanStack Start e Nitro, com o SDK oficial `@upstash/redis` 1.41.1 para Cloudflare. O aplicativo instalado e o site usam a mesma camada. Não houve publicação, alteração no banco de produção, mudança de plano ou teste de carga remoto.

## O que entra no cache

| Resultado autenticado comum | TTL máximo no Redis | Memória por instância |
|---|---:|---:|
| Catálogo por atualização ou título, também usado na home | 120 s | 30 s |
| Populares | 300 s | 30 s |
| Últimos capítulos, limites de 8, 12 e 40 | 30 s | 12 s |
| Obra publicada por slug | 120 s | 25 s |
| Lista de capítulos publicados por obra | 60 s | 15 s |
| IDs com capítulo e página disponíveis, quando a home não fornece os IDs | 60 s | 25 s |
| Leitores do dia, com chave por dia de São Paulo | 120 s | 40 s |
| Ranking geral e totais de guildas | 300 s | 60 s |
| Gêneros, scans aprovadas e coleções ativas da loja | 600 s | 60 s |

- Cada chamada passa pelo middleware de autenticação antes do cache. A origem é o Supabase com o JWT do solicitante e RLS. As projeções têm filtros explícitos de publicação inclusive quando o solicitante é administrador. Prévia editorial e buscas livres mantêm o caminho direto. A assinatura de mídia continua por sessão.
- PostgreSQL continua responsável por todas as escritas. A home completa, biblioteca, radar, conquistas secretas ou já obtidas, históricos, benefícios, inventários, preços, estoque, pagamentos, moedas, XP e recompensas ficam fora. O catálogo da loja compartilha as coleções. A confirmação de compra continua consultando os dados atuais. Temas com janela de exibição seguem as políticas originais.
- A migração 0121 grava apenas identificadores aleatórios de versão, na transação da alteração. Publicações, alterações e remoções afetam os grupos correspondentes, inclusive em lote. Mudanças de temas invalidam coleções e rankings. Não há varreduras de chaves. Uma resposta antiga em trânsito só pode repovoar a versão anterior.
- A cada 10 s no máximo, sob demanda, cada instância confere todos os grupos em uma única chamada. Pode haver até 10 s de defasagem no servidor para invalidações por escrita. Dados já renderizados seguem também os tempos do React Query. Horários agendados sem nova escrita aparecem na próxima renovação pelo TTL. Contadores de leitura e vendas não invalidam o catálogo a cada alteração.
- Sem a migração, sem credenciais ou sem revisão válida, a aplicação usa a consulta original. Se o Redis falhar, a leitura continua pelo banco com agrupamento local. Falhas da origem não são armazenadas. O cache não substitui a disponibilidade do Supabase.
- Limites por instância de 96 entradas, 2 milhões de unidades de texto, 64 leituras distintas em voo e 256 identificadores recentes. Limite por valor de 768 KiB de JSON e 64 KiB no Redis. Usa gzip para valores a partir de 2 KiB. Obras e capítulos precisam de repetição em 120 s para consultar o Redis. O TTL tem redução aleatória de até 10%. Uma trava de 8 s reduz cargas simultâneas entre instâncias com duas releituras de espera limitada. Origens lentas ainda podem receber consultas paralelas.

## Capacidade e custo estimados

Simulação de 30 dias com uma instância quente, uma visita diária por pessoa, chegadas uniformes em 12 h por dia e três leituras por visita, já após o cache do navegador. Catálogo da home, últimos oito capítulos e leitores do dia. Foram assumidos 32, 2 e 4 KiB por valor transmitido. Estimativas arredondadas, sem cabeçalhos, expurgos editoriais, autenticação, consultas de cargos, outros recursos ou reinícios.

| Leitores por dia | Consultas originais | Consultas de dados + verificações de versão | Economia líquida de consultas | Comandos/mês | Dados/mês |
|---:|---:|---:|---:|---:|---:|
| 100 | 9.000 | 7.528 + 2.929 | −1.457 | 24.279 | 0,11 GB |
| 1.000 | 90.000 | 34.371 + 24.345 | 31.284 | 131.601 | 0,72 GB |
| 5.000 | 450.000 | 55.465 + 69.651 | 324.884 | 254.477 | 1,48 GB |
| 10.000 | 900.000 | 60.737 + 90.528 | 748.735 | 295.442 | 1,71 GB |

A simulação considera 0 comandos para acerto local, 1 para acerto remoto e 3 para um preenchimento normal, além das reservas. Com pouco tráfego a consulta leve de versão pode aumentar a contagem total. Em várias instâncias as chamadas podem crescer substancialmente. Esses números não medem simultaneidade suportada, redução de CPU, latência em produção ou economia financeira.

## Diagnóstico do PostgreSQL

- O histórico das duas principais gravações passou de 161.081 para 164.518 até 16h23 UTC. A variante antiga ficou em 89.916 desde 04/10. A variante com âncora passou de 71.165 para 74.602 e consta desde 29/12 às 01h54 UTC. Média de 6,27 ms e máximo de 6.352,75 ms nesta última. As janelas diferem e não demonstram gravação duplicada. Foram preservados o controle de posição, a fila serializada, a recuperação offline e o salvamento na saída.
- O reset de pg_stat_statements foi em 03/10 às 23h39 UTC. O campo stats_reset de pg_stat_database estava nulo. Os 224.614 rollbacks históricos passaram a 248.291. Entre 11h36 e 16h23 UTC houve 2.086 rollbacks e 52.427 commits. Entre 16h23 e 16h33 apareceram mais 2.656 commits e nenhum rollback adicional. Houve 557 chamadas explícitas de rollback nas estatísticas consultadas, zero deadlocks e zero conflitos. Os contadores têm semânticas diferentes. Faltam logs por código de erro e intervalo para atribuir causas.
- As duas sondagens anteriores falharam parcialmente enquanto leituras SQL funcionavam de forma intermitente. Em 31/12 por volta de 16h30 UTC, autenticação e uma consulta REST sem linhas responderam HTTP 200. O processo do banco indicava início em 03/10. A causa da indisponibilidade continua indeterminada. O alerta de 48% de orçamento de I/O restante de 30/12 não demonstra falta de espaço nem explica sozinho as quedas.
- As médias acumuladas foram 199,44 ms para leitores do dia, 177,26 ms para disponibilidade de obras, 26,54 ms para ranking geral e 34,39 ms para guildas. A consulta personalizada home_overview ainda custa 704,33 ms em média. Medir separadamente essa consulta, os picos editoriais, o custo da autenticação e o tempo de espera do pool. O cache de leituras não reduz diretamente as escritas de progresso.

## Ativação e reversão

1. Validar em ambiente isolado antes da produção. A consulta ao histórico encontrou 121 registros, inclusive 0120 com hash esperado. Após autorização, usar o fluxo Drizzle normal **ou** o [SQL transacional para o editor](../drizzle/manual/0121_shared_read_cache_editor.sql), uma vez. O editor verifica os hashes originais de 0000 a 0120. Se divergir, investigar o registro indicado e manter o caminho direto.
2. As Secrets de servidor são `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN`. Sem prefixo VITE. O prefixo das chaves usa versão v1, host do projeto Supabase e host da aplicação. `UPSTASH_CACHE_ENV` pode agrupar aliases do mesmo ambiente. Usar valores distintos na prévia e na produção.
3. Em **Administração → Sistema → Desempenho e Cache**, testar a conexão, conferir as versões, aquecer a home com contas de teste e invalidar apenas Lançamentos. O painel mede a instância que atendeu a requisição, sem polling. Reservas mensais observadas em blocos de 32 incluem comandos ainda não usados. A estimativa de consultas evitadas no painel é bruta. Comparar com o Upstash e com deltas do PostgreSQL em janelas equivalentes antes e depois.
4. `UPSTASH_CACHE_TIMEOUT_MS` aceita 50 a 1.500 ms por comando, padrão 350, sem repetição automática. Três erros suspendem chamadas por 30 s. Cota e credenciais inválidas abrem o circuito por 15 e 5 minutos, respectivamente. `UPSTASH_CACHE_MAX_COMMANDS` aceita 32 a 450.000 por ambiente e mês UTC, padrão 400.000. Há alerta a 80%. Reservas perdidas em reinícios, comandos recusados, tráfego externo e múltiplos ambientes impedem tratá-lo como medidor exato. Se várias instalações dividirem o banco, repartir o orçamento. Monitorar os 500.000 comandos, 250 MB e 10 GB no Upstash.
5. Para desligar, definir `UPSTASH_CACHE_ENABLED=false` no servidor e renovar as instâncias. O site ignora as duas camadas. Para reverter o código após a ativação, restaurar o artefato anterior e manter o histórico da migração. Os dados de cache expiram sozinhos. Eventual retirada dos gatilhos deve ser uma migração separada e autorizada. Não apagar tabelas de leitores nem limpar o Redis.

## Validação local

O SDK real foi testado contra respostas REST simuladas. Faltou confirmar o serviço real com uma sessão administrativa na prévia. Não há medição de economia em produção.

- 42 testes Bun, cobrindo cache, consumo, erros e regressões. Ondas de 1, 10, 50, 100, 500 e 1.000 pedidos pela mesma chave fria usaram uma carga e uma consulta de versão por onda. Seis instâncias simuladas também compartilharam uma única carga no teste de origem rápida.
- PostgreSQL local via PGlite, com o SQL do editor, controle de acesso, rollback transacional e invalidação seletiva. O teste verificou também que alterações de XP, visualizações e vendas não invalidam o cache.
- 12 testes Playwright de navegação e layout, incluindo os controles do painel em 360, 768 e 1.440 px com dados de teste. Build cliente/servidor e TypeScript passaram. O servidor compilado foi exercitado com duas sessões simuladas, acesso anônimo e privilégios administrativos. A saída pública não contém o SDK nem os nomes das Secrets.
- ESLint passou nos novos módulos e testes. Nos arquivos tocados, desconsiderando apenas a regra de formatação, houve zero erros e quatro avisos já presentes no harness. O lint global continua falhando com 13.842 erros e 36 avisos, principalmente por formatação preexistente.

## Arquivos modificados

- [bun.lock](../bun.lock), [package.json](../package.json)
- [src/lib/cache/cache.functions.ts](../src/lib/cache/cache.functions.ts), [src/lib/cache/client.ts](../src/lib/cache/client.ts), [src/lib/cache/codec.server.ts](../src/lib/cache/codec.server.ts), [src/lib/cache/columns.ts](../src/lib/cache/columns.ts), [src/lib/cache/policy.ts](../src/lib/cache/policy.ts), [src/lib/cache/reads.server.ts](../src/lib/cache/reads.server.ts), [src/lib/cache/redis.server.ts](../src/lib/cache/redis.server.ts), [src/lib/cache/service.server.ts](../src/lib/cache/service.server.ts), [src/lib/cache/source.server.ts](../src/lib/cache/source.server.ts)
- [src/lib/api.ts](../src/lib/api.ts), [src/lib/cosmetic-collections.ts](../src/lib/cosmetic-collections.ts), [src/lib/recommendation-api.ts](../src/lib/recommendation-api.ts)
- [src/components/admin/AdminCache.tsx](../src/components/admin/AdminCache.tsx), [src/components/admin/adminNavigation.ts](../src/components/admin/adminNavigation.ts), [src/components/home/DailyReaders.tsx](../src/components/home/DailyReaders.tsx)
- [src/routes/_authenticated/admin.tsx](../src/routes/_authenticated/admin.tsx), [src/routes/_authenticated/faccoes.tsx](../src/routes/_authenticated/faccoes.tsx), [src/routes/_authenticated/ranking.tsx](../src/routes/_authenticated/ranking.tsx)
- [src/router.tsx](../src/router.tsx)
- [drizzle/manual/0121_shared_read_cache_editor.sql](../drizzle/manual/0121_shared_read_cache_editor.sql), [drizzle/migrations/0121_shared_read_cache.sql](../drizzle/migrations/0121_shared_read_cache.sql), [drizzle/migrations/meta/_journal.json](../drizzle/migrations/meta/_journal.json)
- [tests/fixtures/cache.functions.ts](../tests/fixtures/cache.functions.ts), [tests/reading-leaderboard.test.ts](../tests/reading-leaderboard.test.ts), [tests/shared-cache.integration.mjs](../tests/shared-cache.integration.mjs), [tests/shared-cache.spec.ts](../tests/shared-cache.spec.ts), [tests/shared-cache.test.ts](../tests/shared-cache.test.ts), [tests/smart-home.test.ts](../tests/smart-home.test.ts), [tests/ui-harness.tsx](../tests/ui-harness.tsx), [tests/vite.config.ts](../tests/vite.config.ts)
- [docs/upstash-redis.md](../docs/upstash-redis.md)
