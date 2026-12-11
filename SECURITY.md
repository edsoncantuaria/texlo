# Segurança — Visto

- Nunca commite credenciais (`META_*`, `SMTP_*`) nem arquivos `.env` / `.dev.vars`.
- O webhook só aceita requisições com `X-Hub-Signature-256` válida para o `META_APP_SECRET`.
- Crie a primeira conta logo após o deploy: ela é a dona do número. Mantenha `ALLOW_SIGNUP` desligado.
- Para reportar vulnerabilidades, abra um aviso privado de segurança no repositório `edsoncantuaria/visto`.
