# Ativação do Eternal Pulse

1. Confira se o banco está na migração 0087. Aplique a 0088 pelo fluxo Drizzle do projeto ou execute uma vez `drizzle/manual/0088_eternal_pulse_editor.sql` no editor SQL. Use apenas um dos caminhos. O arquivo do editor verifica o histórico antes de gravar.
2. Abra `/pulse` com uma conta autenticada. Em **Admin → Comunicação**, publique um aviso de teste restrito ao seu usuário. Confira o sino, o correio e as métricas. O Pulse no site funciona sem Web Push.

## Entrega opcional fora do site

- No diretório `scripts/pulse`, rode `npm ci --ignore-scripts` e `npx --no-install web-push generate-vapid-keys` em um terminal seguro uma única vez. Guarde o par de chaves.
- Na configuração do build, defina **VITE_PULSE_VAPID_PUBLIC_KEY** com a chave pública e gere a versão HTTPS. A prévia em iframe não instala o service worker.
- No GitHub, abra **Settings → Secrets and variables → Actions**. Em **Variables**, cadastre **PULSE_VAPID_PUBLIC** com a mesma chave pública, **PULSE_SUPABASE_URL** com a URL HTTPS do projeto e **PULSE_CONTACT** com um contato válido no formato `mailto:email@dominio`.
- Em **Secrets**, guarde **PULSE_VAPID_PRIVATE** e **PULSE_SERVICE_KEY** (chave de servidor Supabase com acesso à RPC de entrega). Nunca coloque segredos no código, no navegador ou em variáveis VITE.
- Ative **PULSE_ENABLED** com valor `true` em **Variables**. O fluxo **Eternal Pulse** da main está programado a cada cinco minutos e pode sofrer atrasos do GitHub. Para pausar, desative essa variável.
- Em **Pulse → Preferências**, ative as notificações em um aparelho compatível. Teste um novo aviso restrito à conta após fechar o app e acompanhe **Actions → Eternal Pulse**. No iPhone, use o app instalado na tela de início.
