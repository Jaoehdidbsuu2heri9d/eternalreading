# Salão dos Imortais — operação e implantação

## Fonte e implantação

A implementação está no repositório, na branch `main`. O Lovable é apenas o ambiente de pré-visualização. Não há alteração de configuração do Asaas, preço, cobrança, assinatura, segredo ou webhook nesta atualização.

A interface distingue uma instalação sem a migração 0052 de um serviço indisponível. Enquanto a migração não estiver presente, os benefícios novos aparecem em preparação, os resgates não são liberados e a página de planos mantém os benefícios existentes. Erros de rede/permissão não são tratados como ausência da migração.

Para disponibilizar os benefícios, um operador com acesso ao ambiente de migrations deve executar, a partir do checkout do repositório:

```sh
bun run db:migrate
```

O comando já existente usa a variável de ambiente `LOVABLE_DB_MIGRATION_URL` e o histórico do Drizzle. Ela deve ser fornecida pelo gerenciador de segredos do ambiente; nunca deve ser inserida no repositório, no cliente ou em mensagens. Antes de executar, confira que as migrations 0000–0051 já constam no histórico oficial. Não reaplique 0051, não execute `drizzle-kit push`, não altere hashes de migrations aplicadas e não insira apenas o registro de 0052 sem executar a migration correspondente.

0052 é incremental: cria tabelas/RPCs, índices, dezesseis itens de escolha e quatro selos de lealdade. Não atualiza saldos, assinaturas, preços ou funções de cobrança durante a instalação. O histórico só deve ser considerado aplicado após o comando concluir.

### Alternativa solicitada: editor SQL

Para aplicar pelo editor do banco, use **o arquivo inteiro** `drizzle/manual/0052_premium_immortals_editor.sql`. Ele é gerado a partir da migration original e mantém seu conteúdo integral, hash SHA256 e timestamp do journal. Não cole somente a migration original nesse fluxo, pois isso deixaria de registrar sua aplicação no Drizzle.

A exportação confere os 52 registros anteriores, bloqueia divergências, estruturas parciais e tentativas de reaplicação. Executa a atualização e registra 0052 na mesma transação; uma falha desfaz ambos. Não inicializa nem corrige silenciosamente históricos ausentes. Não execute outro migrador em paralelo. Se houver erro, pare e envie a mensagem completa para revisão, sem executar partes do arquivo isoladamente.

O resultado final esperado é `migracao = 0052_premium_immortals`, `registrada = true` e `estrutura_disponivel = true`. Isso confirma instalação e registro; os resgates de cada conta continuam sujeitos às regras de pagamento abaixo.

Para regenerar a exportação a partir do repositório, use `node scripts/export-premium-editor.mjs`; a opção `--check` verifica se o arquivo entregue continua idêntico. A suíte `tests/premium-editor.integration.mjs` cobre aplicação, rollback, histórico divergente, repetição e o reconhecimento posterior pelo migrador real do Drizzle.

## Regras dos benefícios

- Eternal: 500 Coins por ciclo mensal pago e uma escolha; três visuais de perfil salvos.
- Eternal Sunshine: 1.000 Coins por ciclo mensal pago e três escolhas; dez visuais salvos.
- A escolha é explícita na coleção, sem sorteio. Cada item escolhido entra no inventário existente, sem custo em Coins, e é permanente.
- Cada conta pode ter apenas um ciclo de benefícios por mês de vencimento. Repetir uma chamada ou registrar outra fatura no mesmo mês não multiplica os benefícios.
- Os resgates expiram com o ciclo pago. Itens já recebidos permanecem no inventário.
- O bônus de ativação existente (`sub:<subscription_id>`) é contabilizado no primeiro ciclo confirmado, evitando pagamento em dobro. A referência de crédito é única; reembolso posterior da primeira fatura não faz uma renovação reutilizar esse crédito.
- Valores e quantidades ficam congelados no registro do ciclo. O histórico de versões usa o primeiro evento verificado da fatura para proteger pagamentos anteriores a mudanças administrativas, inclusive quando o leitor ainda não abriu o Salão.
- Lealdade soma meses distintos com pagamentos confirmados, mesmo com intervalos: 1, 3, 6 e 12 meses. Os selos são cosméticos permanentes. A atualização não adiciona multiplicadores de XP, pontos de facção ou contagens de leitura. As conquistas existentes de coleção e Coins continuam funcionando e podem conceder suas recompensas habituais, inclusive XP.
- A atualização conserva os benefícios visuais de planos concedidos pela administração. Eles não contam como pagamento, não recebem novos ciclos mensais e não avançam a lealdade paga.
- Pagamentos Sandbox, pendentes, sem prova de verificação, de outro titular, com preço divergente, estornados ou em disputa não habilitam os novos resgates.

## Segurança e integração

`premium_verified_payments` exige pagamento de produção, proprietário consistente, valor igual ao contrato imutável e evento `VERIFIED_PAYMENT` processado sem erro, com cliente, assinatura, vencimento e identificador da fatura correspondentes. Não aceita comprovante, quantidade, plano, usuário ou preço enviados pelo navegador.

`premium_access` deriva o acesso de assinaturas válidas e faturas verificadas. Não confia apenas no cache `profiles.plan`. A validade do visual é limitada à fatura efetivamente paga e às datas de encerramento da assinatura. A aparência é reavaliada no cliente quando essa validade chega ao fim.

`premium_hub` é uma operação POST idempotente: ao visitar o Salão, registra ciclos já pagos e concede os selos de lealdade adquiridos. Não cobra e não transfere Coins. `premium_appearance` é uma leitura pequena, sem bloqueios ou gravações, para o restante do aplicativo. O fluxo de pagamentos e seus gatilhos continuam independentes do Salão.

`premium_claim_coins` usa a função existente `coins_apply` e uma referência única `premium:<payment_id>`. `premium_claim_cosmetic` usa `user_cosmetics`. Os resgates serializam as operações por conta e por ciclo; a checagem, o lançamento e a entrega pertencem à mesma transação.

A coleção permite somente itens exclusivos, permanentes, sem estoque limitado, sem condição de conquista e com plano de uso livre após recebidos. O resgate revalida essas condições mesmo que o item tenha sido editado depois pela administração. A interface omite os que deixaram de ser elegíveis. Itens já possuídos não consomem outra escolha; a administração deve renovar a coleção conforme ela for sendo completada.

Temas e skins são identificadores fixos validados no banco. Presets são instantâneos dos cosméticos atualmente equipados, lidos pelo servidor; não aceitam JSON arbitrário de perfil, caminhos de mídia ou URLs. Ao aplicar, todos os itens são revalidados. Uma falha mantém o perfil anterior intacto. Após downgrade, os presets excedentes são preservados, mas apenas os primeiros três podem ser usados no plano Eternal. Apagar presets e restaurar o visual padrão continuam possíveis sem assinatura.

As novas tabelas têm RLS. Os clientes possuem somente leitura permitida por política; as escritas passam por RPCs com identidade validada. Funções internas têm execução revogada para público/anon/authenticated e os novos definers usam `search_path=''` com referências qualificadas. `premium_public_identity` limita consultas a cem usuários e retorna somente plano visual e selo, sem dados de cobrança.

## Administração e recuperação

A administração possui uma tela de benefícios com habilitação, quantidades futuras, coleção e contadores de entregas. Alterações passam por RPCs que conferem `has_role(..., 'admin')` e gravam em `admin_logs`. Os ajustes de Coins e concessões manuais existentes continuam nas ferramentas atuais; não há um novo caminho para editar saldos diretamente.

Para desativar temporariamente os benefícios novos, use a configuração da tela de administração. Isso conserva ciclos, inventário, histórico, presets, os benefícios anteriores e os pagamentos. Restaurar a configuração reabilita apenas o que ainda estiver dentro da validade. Evite rollback destrutivo da migration após resgates; prefira desativação e uma migration corretiva incremental.

## Validação local

A suíte `tests/premium-db.integration.mjs` carrega a migration real 0052 em um PostgreSQL isolado via PGlite, com o contrato mínimo anterior e as implementações reais de `coins_apply` de 0010 e `equip_cosmetic`/`cosmetic_available` de 0021. Não usa banco de produção, segredos nem APIs de cobrança.

Com `@electric-sql/pglite@0.6.3` disponível no ambiente de testes:

```sh
node tests/premium-db.integration.mjs
```

Quando a dependência estiver instalada fora do projeto, informe `PREMIUM_PGLITE_MODULE` com o caminho absoluto de `@electric-sql/pglite/dist/index.js`. Isso é apenas uma dependência de testes; não entra no bundle da aplicação.

A suíte cobre entrega e repetição de chamadas, cota de itens, contas diferentes, deduplicação mensal, bônus de ativação, renovação após estorno, plano manual, Sandbox, ausência/divergência de prova, expiração, limite de presets, rollback de aplicação, edição posterior do catálogo, versões de benefícios, lealdade com intervalos, aparência sem gravações, RLS e privilégios. A fixture não reproduz os gatilhos antigos de atividade e conquistas, portanto não mede as recompensas indiretas que eles possam conceder. PGlite executa uma conexão por instância; chamadas simultâneas testam idempotência/repetição na fila, não substituem uma verificação multissessão em PostgreSQL de staging.
