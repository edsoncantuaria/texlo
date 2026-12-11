# Contribuindo com o Visto

1. Faça um fork e crie uma branch a partir de `main`.
2. Instale com `npm ci` e aplique o schema com `npm run db:migrate:local`. Dados de exemplo são opcionais (`npm run seed`, ver README).
3. Rode `npm run check` antes de abrir o PR.
4. Mantenha arquivos de produção com até 300 linhas, sem `any` e sem segredos no repositório. Dublês de provedores ficam em `test/`.
