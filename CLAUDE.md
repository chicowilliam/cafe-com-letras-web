# Café com Letras — fluxo de trabalho do Claude

Leia e siga `AGENTS.md` e, para programação, `docs/PROCEDIMENTO-PROGRAMACAO-SITE.md`.

## Publicação de alterações autorizadas

- Trabalhe sobre a versão atual de `main`, preservando alterações concorrentes.
- Para pedidos autorizados de conteúdo, programação, gastronomia, mídia e ajustes comuns de interface, o fluxo padrão é concluir a publicação sem exigir que Bruno ou Vinícius façam merge manual. Respeite solicitações explícitas de prévia ou de não publicar.
- Execute as verificações existentes (`npm run build` e demais verificações aplicáveis). Não ignore falhas.
- Se a sessão permitir push direto em `main`, publique o commit após as verificações, sem force-push.
- Se a sessão exigir uma branch própria e pull request, abra o PR para `main`, acompanhe os checks existentes e, quando estiverem aprovados e sem conflitos, efetue o merge do próprio PR usando o mecanismo GitHub disponível (por exemplo, `gh pr merge --squash`, se autorizado). Não encerre a tarefa apenas com o link do PR se o merge estiver disponível.
- Não faça merge de PRs anteriores ou de terceiros como parte de uma solicitação nova. Não desative proteções, checks ou controles de acesso; não use bypass administrativo. Mudanças em credenciais, permissões, DNS, integrações sensíveis ou infraestrutura exigem autorização específica.
- Após integrar em `main`, confirme o deploy pelo fluxo existente GitHub → Cloudflare Pages e informe commit, status e URL oficial. Se a sessão não tiver permissão para concluir o merge/deploy ou se os checks falharem, informe o bloqueio real sem afirmar que publicou.
