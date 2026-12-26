# Revisão diária e avisos ao administrador

O arquivo .github/workflows/catalog.yml prepara a verificação no GitHub Actions. A agenda começa desativada. Para usar depois de integrar o código à branch padrão, abra Settings → Secrets and variables → Actions.

1. Em Secrets, crie SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY. Use a chave publicável que já serve ao site. A rotina só precisa ler o catálogo.
2. Em Actions, execute manualmente **Revisão do catálogo**. Abra o resumo e baixe o artefato revisao-motoverse. Ele inclui review.html e review.json, disponíveis por sete dias.
3. Em Variables, defina MOTOVERSE_DAILY como true para agendar diariamente às 12h17 UTC, horário previsto de 9h17 em Brasília. A fila do GitHub pode atrasar o início.
4. Para receber avisos via Issues, habilite Issues e defina MOTOVERSE_ISSUES como true. A rotina cria ou comenta uma issue quando há mudanças, avisos ou falhas. Acompanhe as notificações do repositório e feche a issue após a revisão.

O agendamento só enxerga URLs configuradas e arquivos enviados ao repositório. O relatório lista mudanças e indica o comando para conferência local. Nenhuma etapa do workflow usa --apply. A decisão de publicar fica no terminal do administrador.

O painel incluído é um relatório HTML local. Uma futura área administrativa com login poderá consumir o resumo JSON depois que forem definidas autenticação, permissões e persistência do histórico.
