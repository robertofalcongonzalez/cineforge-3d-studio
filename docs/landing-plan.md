# Landing pública CineForge

## Especificação e plano

Pedido: aplicar IMPLEMENTACION.md do kit e incluir a landing. Público: criadores
que chegam do canal PTecno. Ação principal: abrir o estúdio isolado e experimentar
a cena de Lucas e Pedro sem chave. HTML estático, sem dependência de WebGL.
Preservar Georgia, fundos discretos e detalhes dourados do projeto existente.

Estrutura: navegação → resultado e captura real → recursos reutilizáveis → como
funciona → exemplo → tutorial textual → IA e custos → FAQ → contato e legais.
Hero: “Dirija a sua próxima cena. No navegador.” Texto: demo editável, ações e
câmera; exportação WebM sem áudio. CTA: “Abrir o estúdio”. Prova: captura local
real, sem depoimentos ou números inventados. Layout clássico com exemplo amplo.

Tarefas:
- Documentar arquitetura e limitações verificadas em PROJECT_DESCRIPTION.md.
- Ampliar homepage em pt-BR com captura autêntica e leitura sem JavaScript.
- Adicionar termos, contato, privacidade, favicon, canonical, OG, robots e sitemap.
- Manter limpeza BYOK; publicidade OFF e restrita à homepage, editor isolado.
- Verificar 390px e desktop, teclado, links locais, imagens e nenhuma requisição
  externa no carregamento; executar suíte, build e verificação Pages existentes.
- Entregar versão local revisável. Sem deploy, ativação de anúncios ou push.

Limites explícitos: não existe login próprio; chave não cifrada no navegador;
IA usa quota do provedor; exportação ativa não inclui áudio e desenha diálogos
quando presentes. Não prometer Short completo automático nem MP4.

## Resultado verificado

Landing e páginas auxiliares implementadas; descrição de projeto concluída.
49 testes Node passaram; build e verify:pages corretos. Edge/Playwright: 1440 e
390px, navegação por teclado, leitura sem JS, imagens e páginas auxiliares sem
erros, zero pedidos externos. Inspeção visual móvel e desktop concluída.
Preview local HTTP 200. Sem deploy, anúncios, push ou mudança do editor.
