# Progresso

## Core Business • PR #60

**Diagnóstico**

O Supabase marcou o projeto de origem como INACTIVE. As quatro funções originais foram recuperadas via API de gestão. A versão 2 ainda consta como ACTIVE na lista de funções. A chamada direta no ambiente de teste falha antes de receber HTTP.

**Resultado e validação**

Contingência das 98 lições gerada no build a partir das funções recuperadas. Contrato dos 12 módulos e 98 IDs, lint ISM, npm test, build e Chromium a 390 e 1440 px aprovados. Ponto de restauração publicado 38a08db.

**Pendências**

Verificar URL pública da nova implantação, PWA antigo, exercícios por expressão e Premium. Este registro continua no histórico junto ao commit.

## Migração do Core para o mesmo domínio

O carregador das 98 aulas públicas lê diretamente o catálogo incluído no
build do Vercel. O contrato e o caminho de cache dos módulos continuam válidos.
O teste de navegador verifica a abertura dos 12 módulos sem requisições à API
antiga do catálogo. O rollback é a revisão de produção `3e90cfe`.
A API autenticada do Premium e seus dados de matrícula ainda exigem migração
de servidor. A publicação do Core não altera esse acesso.

## Implantação verificada

| App | Hospedagem real | Commit em produção | Ponto de restauração | PR | Data |
| --- | --- | --- | --- | --- | --- |
| Business English | Vercel | 0788568 | 3332976 | #62, #63, #65 | 2 de dezembro de 2026 |

O commit c7e9c75 recuperou as quatro funções. O merge 3e90cfe publicou a contingência. O merge b3578ef tornou o catálogo do próprio Vercel a fonte principal. O commit 38a08db é a revisão anterior à contingência. Teste local em 390 e 1440 px abriu a primeira aula de cada módulo online e offline após cache.

O commit 3332976 publicou o rótulo Viagem aos EUA. As quatro URLs foram conferidas e permanecem iguais. O rollback imediato desta mudança é b3578ef.

## Ajuda no portal público

A sequência de produção é 38a08db → c7e9c75 → 3e90cfe → b3578ef → 3332976 → 0788568. A implantação Vercel dpl_C5kscBzpg4R2HZfJXWdqVcHZLc9Q está READY e o domínio público serve 0788568. Verifiquei pelo HTML solicitado sem cache e por Chromium em sessão nova a 390 px. O botão de ajuda abre pelo teclado. O título e o botão usam Viagem aos EUA. Easy e Travel oficial mantêm os destinos ChatGPT Sites até a migração validada.

No build local do Core, confirmei os títulos das primeiras aulas dos 12 módulos em 390 e 1440 px, online e offline após cache, sem chamadas a supabase.co no fluxo de teste.
