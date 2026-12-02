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
