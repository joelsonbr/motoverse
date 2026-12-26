# Banco e publicação

No painel do Supabase, use a URL do projeto e a chave publicável nas variáveis do navegador. A chave secreta só entra no arquivo .env.seed local. Verifique os nomes no README. Reinicie o Vite após alterar as variáveis.

## Primeira instalação em banco novo

1. Confira o projeto de destino. Aplique os arquivos SQL de supabase/migrations em ordem de nome no editor SQL do projeto novo. Em um projeto existente, confira o histórico antes de aplicar qualquer migração.
2. Execute **npm run storage:init** para criar o bucket público motorcycles se faltar. O comando exige chave secreta. Se o bucket já existe, confira se permite leitura pública de WebP.
3. Execute **npm run db:check**. Uma tabela vazia pode retornar zero.
4. Simule **npm run motorcycles:update -- --model kawasaki-ninja-500-se-2026**. Confira o relatório. Para inserir o registro novo, repita com **--apply** e confirme no terminal. O modo --colors-only exige um cadastro existente.
5. Modelos criados começam com featured igual a false. Para aparecer nos destaques, ative o campo na tabela.

## Manutenção

A coluna JSONB "colorVariants" guarda uma lista de objetos com id, name, hex e images. O id combina com a pasta. A coluna colors guarda nomes e images mantém compatibilidade com galerias antigas. O site utiliza leitura pública protegida pelas políticas do banco. O navegador não recebe a chave secreta.

O envio usa o conteúdo do arquivo para versionar a URL. Um arquivo local removido não apaga a URL que já estava publicada. Uma mudança no registro entre revisão e envio interrompe a publicação daquele plano. O Storage e o banco são operações separadas. Se o envio for interrompido, pode sobrar um arquivo sem referência. Revise o relatório e rode novamente antes de apagar qualquer objeto.

Use --verbose para inspecionar os valores de cada campo. Confira preços, frete, versões, potências, freios e tecnologias antes de publicar. Os dados da Yamaha podem vir da oferta de um vendedor. Quando a fonte não indica o frete, o valor fica desconhecido. A validação aponta conflitos do site da Kawasaki, inclusive a descrição de KIPASS em um item rotulado como luzes de curva. O normalizador exige confirmação pelo ícone para identificar KIPASS nesse caso.

Se apenas uma página falhar, use --model para revisar outra. Uma coleta incompleta bloqueia --apply no lote. O filtro rejeita anos diferentes mesmo que a marca reutilize o endereço.
