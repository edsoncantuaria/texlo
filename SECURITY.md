# Segurança — Visto

- Nunca commite tokens reais da Meta (`META_ACCESS_TOKEN`), segredos de webhook (`META_WEBHOOK_SECRET`) ou arquivos `.env` / `.dev.vars`.
- O ambiente padrão opera estritamente em sandbox (`APP_ENV=test`) com guard que recusa envios reais.
- Para reportar vulnerabilidades, abra um aviso privado de segurança no repositório `edsoncantuaria/visto`.
