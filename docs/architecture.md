# Organização

| Pasta | Responsabilidade |
| --- | --- |
| src/pages | Início, catálogo, detalhe por slug, comparador e página de erro |
| src/components | Navegação, filtros, cartões, galeria e tabelas |
| src/hooks e src/services | Carregamento, repetição de consultas e leitura paginada |
| src/utils/gallery.ts | Ordem dos ângulos e escolha da galeria usada no site e nos scripts |
| src/demo | Dados de teste exclusivos do modo demo |
| scripts/scrapers | Páginas cadastradas, coleta, validação e normalização |
| scripts/database | Conexão dos scripts e cálculo das mudanças |
| scripts/storage | Validação, planejamento de envio e criação do bucket |
| scripts/motorcycles | Comandos, testes, simulações e relatórios |
| scripts/tests | Conexão, ensaio isolado e navegador |
| supabase/migrations | Histórico do esquema |

## Trocar a versão anterior

Teste o ZIP em uma pasta separada. Preserve seu repositório .git, seus arquivos privados e qualquer trabalho posterior ao commit 714d67d. Ao integrar, substitua as pastas de código pela versão nova após conferir o diff. Copiar tudo por cima pode deixar scripts antigos.

Os arquivos src/data/motorcycles.json e src/data/colorVariants.json deram lugar a amostras em src/demo. Os scripts antigos scripts/database/seed.ts e scripts/tarefas.ts saíram do projeto. A atualização usa o banco como referência e os resultados de scripts/scrapers/output são diagnósticos gerados. Não edite esses resultados para publicar dados.

As rotas são /, /motos, /motos/:slug e /comparar. Configure a hospedagem para direcionar rotas do React a index.html. O comparador aceita até três seleções na URL, cada uma em um parâmetro moto.

## Fluxo das imagens

O catálogo e o comparador usam a capa da primeira variante que tiver foto principal. Nos detalhes, a escolha do usuário tem prioridade. Uma imagem ausente ou quebrada mostra o ícone de moto. Uma galeria sem variantes pode continuar usando images. A ordem dos ângulos é fixa durante a troca de cor.

A interface lê colorVariants da tabela. Para cadastrar uma cor detectada, use a simulação de cores e revise. Colocar apenas uma pasta no disco não cria uma variante no banco. Uma cor sem arquivos continua selecionável. Cores sem correspondência na coleta são preservadas para revisão.

As fotos do site das marcas podem aparecer como referências em sources. As seis fotos por cor são fornecidas por você. Os scripts não geram imagens no Gemini.
