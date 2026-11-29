# Em movimento — feed

O GitHub Actions lê o [RSS público de Em movimento](https://gaverio.substack.com/feed) e publica título, descrição, data e URL de cada texto em um JSON para o site Gavério Pesquisa.

## Atualização

O workflow **Verificar RSS de Em movimento** roda a cada 15 minutos e pode ser disparado manualmente. Cada execução consulta o RSS uma vez, com limite de 15 segundos. O resumo informa o status HTTP, os cabeçalhos CF-Cache-Status e Age, a quantidade de textos válidos e o primeiro título.

Uma resposta HTTP 200 com pelo menos um texto válido pode atualizar a lista. Se os textos continuarem iguais, o JSON e sua data de coleta continuam iguais. Erros da origem ou um feed vazio preservam a última lista e são relatados no resumo.

## Consumo

O site consulta [em-movimento-feed.json](https://raw.githubusercontent.com/G-405/em-movimento-feed/main/em-movimento-feed.json). A lista corresponde ao RSS na última mudança registrada, incluindo os posts novos e omitindo os posts removidos. O primeiro JSON só fica disponível depois da primeira execução bem-sucedida que registrar a lista.
