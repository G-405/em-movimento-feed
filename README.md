# Em movimento — feed

Experimento para ler o [RSS público de Em movimento](https://gaverio.substack.com/feed) a partir do GitHub Actions. O objetivo é gerar um JSON com título, descrição, data de publicação e URL de cada texto.

## Fase 0

O workflow **Verificar RSS de Em movimento** é executado manualmente. Ele faz uma consulta ao RSS e informa no resumo o status HTTP, os cabeçalhos `CF-Cache-Status` e `Age`, o número de textos válidos e o primeiro título. O teste não grava o JSON nem altera o repositório. A execução local com Node.js 22 ou superior usa `node scripts/fetch-feed.mjs`.

## Consumo futuro

Após a validação dos testes, o JSON poderá ser consumido pelo site Gavério Pesquisa no endereço bruto do arquivo `em-movimento-feed.json` na branch `main`. Cada atualização válida corresponderá à lista atual do RSS, incluindo entradas novas e omitindo textos removidos. Se a consulta falhar ou não houver nenhum texto válido, a versão anterior será preservada. O agendamento e o consumo pelo site ainda não fazem parte do teste.