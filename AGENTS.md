# Instruções para agentes

Este repositório público contém apenas o leitor do RSS de Em movimento. Preserve a homepage privada e mantenha fora daqui arquivos da homepage e de outros projetos, com a exceção já autorizada para a função de análise do RSS e seus auxiliares.

## Freio de segurança obrigatório

Antes de criar um repositório, associar um remoto, fazer o primeiro push, enviar arquivos novos ou mudar a visibilidade, mostre este lembrete preenchido e aguarde **“sim, pode continuar”** no chat. Repita a confirmação a cada sessão. Antes de um push que acrescente arquivos, apresente novamente a lista, a varredura e a identidade.

1. **Pasta.** Diga qual pasta será publicada. Confirme que ela fica fora da homepage e de outros repositórios.
2. **Visibilidade.** Informe se será pública ou privada. Uma publicação pública pode ser copiada e indexada no mesmo instante. Apagá-la depois não desfaz isso.
3. **Arquivos.** Liste exatamente o que será versionado ou enviado.
4. **Varredura.** Procure, sem revelar valores, arquivos de ambiente, chaves de API, tokens, senhas, cookies, chaves SSH, certificados, credenciais de nuvem, strings de conexão, configurações privadas de gerenciadores de pacotes, bancos locais, logs, capturas de tela, registros de DNS, IDs de hospedagem, contatos pessoais, dados de pesquisa e participantes e caminhos locais da máquina. Para cada achado, diga o arquivo, o tipo, se está no Git e a correção. Se encontrar um segredo, interrompa a operação. Se já constar de um commit, informe que precisa ser trocado.
5. **Identidade.** Configure apenas no repositório o nome `G-405` e o e-mail `362521493+G-405@users.noreply.github.com`. Commits do workflow, quando autorizados, devem usar `github-actions[bot]`.
6. **Permissões.** Um login do GitHub CLI ou Git Credential Manager pode alcançar todos os repositórios da conta. Para projetos sensíveis, avalie um token restrito ou a saída da sessão ao terminar.
7. **Workflows.** Use os menores privilégios necessários. Evite imprimir segredos e usar `pull_request_target` com código de terceiros.

Se houver dúvida sobre o que pode ser público, consulte o usuário e mantenha o material fora do repositório até a decisão.

## Fluxo local

- Ao iniciar, rode `git status`, `git branch --show-current`, `git remote -v` e `git fetch origin` quando o remoto estiver configurado. Compare com `origin/main` e preserve o trabalho local.
- Antes de fazer commit, revise status, diff e arquivos preparados. Procure segredos, contatos privados, arquivos gerados por engano e exclusões acidentais.
- Faça commits pequenos. Use `origin main` quando houver permissão para enviar e os testes passarem. Nunca use `--force` ou reescreva o histórico sem autorização explícita do usuário.
- Ao encerrar, informe a branch, a situação da árvore de trabalho, os commits, o resultado dos envios e a sincronização com o remoto.