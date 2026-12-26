# Projeto Motoverse

Catálogo de motos em React, TypeScript, Vite e Tailwind, com dados e imagens no Supabase. Base da revisão — commit 714d67d.

## Testar sem chaves

Extraia em uma pasta nova. Abra a pasta que contém package.json no VS Code. Use Node.js 24 e npm.

```bash
npm ci
npm run demo
```

Abra o endereço mostrado pelo Vite. Na busca, digite **500 white**, abra a Ninja 500 SE, escolha Motor e alterne as três cores. Na R15 ABS 2027, teste uma cor sem fotos. Os sete modelos de exemplo usam uma mistura de dados antigos e amostras de coleta. Não use esses valores como referência comercial.

## Conectar ao seu projeto

Copie os arquivos privados do projeto anterior para a raiz, junto de package.json. Se precisar criá-los, use os exemplos incluídos. O nome correto é **.env.local**.

| Arquivo | Variáveis |
| --- | --- |
| .env.local | VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY |
| .env.seed | SUPABASE_URL e SUPABASE_SECRET_KEY |
| .env.seed, opcional | SUPABASE_PUBLISHABLE_KEY para leitura nas simulações |

Use a mesma URL nos dois arquivos. Guarde a chave secreta apenas no ambiente dos scripts. Nunca use o prefixo VITE_ nela. Deixe os arquivos privados fora do Git.

```bash
npm run db:check
npm run dev
```

Se o banco já tem a tabela motorcycles, a coluna colorVariants e o bucket motorcycles, continue com a configuração existente. As duas migrações foram preservadas. Veja [Banco e publicação](docs/database.md) para a primeira configuração.

## Onde mexer

| Tarefa | Local |
| --- | --- |
| Fotos | src/assets/motorcycles/marca/modelo-ano/idDaCor/ |
| Links de modelos Kawasaki | scripts/scrapers/urls/kawasaki.json |
| Links de modelos Yamaha | scripts/scrapers/urls/yamaha.json |
| Tons aproximados dos botões | scripts/scrapers/normalizers/normalizeColors.ts |
| Imagem da página inicial | public/images/hero/hero-ninja.webp |
| Resultado da última simulação concluída | reports/review.html |

Dentro de cada cor, use **main.webp**, **side.webp**, **front.webp**, **rear.webp**, **dashboard.webp** e **engine.webp**. Cada foto pode ter até 5 MiB. Confira a [lista das 11 pastas](docs/cores.md).

## Rotina de atualização

Execute cada comando na raiz. Use outro terminal enquanto o Vite estiver aberto.

```bash
npm run images:check
npm run motorcycles:colors -- --brand kawasaki
npm run motorcycles:update -- --model kawasaki-ninja-500-se-2026 --colors-only
```

O primeiro comando lê os arquivos locais. O segundo consulta as páginas da marca sem precisar do banco. O terceiro compara cores e fotos de uma moto com o Supabase e produz o relatório. Abra **reports/review.html** e confira a data e o modelo.

Para publicar essa alteração, execute o comando abaixo. Digite **s** para confirmar. Enter pula a moto.

```bash
npm run motorcycles:update -- --model kawasaki-ninja-500-se-2026 --colors-only --apply
```

| Comando adicional | Ação |
| --- | --- |
| npm run motorcycles:colors | Consulta todas as URLs configuradas e lista fotos locais ausentes |
| npm run motorcycles:images | Simula o envio de fotos para registros existentes, sem consultar fabricantes |
| npm run motorcycles:update | Simula dados, cores e fotos das páginas cadastradas, inclusive modelos novos |
| npm run check | Verifica TypeScript, ESLint, testes, WebP e build |
| npm run test:offline | Simula o fluxo completo da Ninja 500 SE com respostas locais e as 18 fotos do pacote |
| npm run test:ui | Testa a interface em dois tamanhos de tela |
| npm run build | Gera a versão de produção em dist |

Instale o Chromium com **npx playwright install chromium** para os testes de interface e a alternativa de leitura da Yamaha. O atalho **r** do Vite apenas reinicia o servidor. Para atualizar o banco, use os comandos de revisão.

Veja [arquitetura e migração](docs/architecture.md) e [verificação diária](docs/roadmap.md).
