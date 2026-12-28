# Referência visual do dashboard

## Padrão atual — Envios

Referência indicada pelo usuário: `/Users/julio/Documents/ChatGPT/ENVIOS/app/style.css`.
Adaptação AgroSys: fundo `#f5f7f5`, superfícies brancas, texto `#25352d`, texto secundário `#738078` e ações verdes `#34785a`.
Sidebar clara, cabeçalho fixo, navegação móvel recolhível e login em duas colunas. Dashboard com três indicadores de mesma altura e quatro painéis em grade de duas colunas, com gráficos e rodapés alinhados. Evitar excesso de cores e blocos decorativos.
Cards com grades responsivas, títulos limitados a duas linhas, rodapés alinhados e sombras discretas.
Estrutura em `src/app/envios-theme.css`, dashboard em `src/app/dashboard.css` e cores dos modos claro/escuro em `src/app/color-theme.css`.
Modo escuro e privacidade ficam disponíveis no cabeçalho e persistem entre páginas e visitas. A privacidade substitui valores por pontos e remove os gráficos sensíveis da tela. Formulários financeiros e exportação pedem que o usuário mostre os valores antes de continuar.
Usar textos simples, sem identificadores internos, mensagens de bibliotecas ou instruções de configuração.
Detalhes, novos cadastros e edição ocupam páginas completas. Rotas em `/modulos/...` permitem voltar, avançar e recarregar.
Em Manutenções: cards por veículo e placa → página com lista cronológica de serviços → página de detalhes do serviço. Não abrir detalhamentos em modais.

## Referência anterior

Use como base para próximas alterações do painel:

- Arquivo de referência: `/Users/julio/Downloads/original-a3d829d1c74b9a74fe4c4eb118e6028e.webp`
- Estilo: dashboard claro, inspirado em modelos Figma/SaaS.
- Layout principal: sidebar branca, área central com muito espaço branco, cards pastel 2x2 à esquerda e gráfico grande verde à direita.
- Cards: cantos arredondados grandes, sombra muito suave, ícones em botões/caixas brancas, tipografia grande e limpa.
- Blocos inferiores: lista à esquerda, cards horizontais pastel e tabela/lista à direita.
- Evitar: painéis escuros, blocos técnicos, layout pesado, excesso de texto e cards desalinhados.
