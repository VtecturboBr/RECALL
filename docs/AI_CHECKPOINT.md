# Checkpoint de continuidade — RECALL

**Atualizado:** 2026-11-12
**Natureza:** estado observado no GitHub + decisões confirmadas na conversa. Revalidar a cada nova sessão.

## Produto e código

- **Repositório:** https://github.com/VtecturboBr/RECALL
- **Branch principal:** main — base v0.4; evitar supor que contém código da v0.5.
- **Branch de desenvolvimento mais recente verificada:** feature/v0.5-alpha4-captura-tempo
- **HEAD observado:** 8635152b785d2375eb5f44712320fde1d0d03f16
- **PR da Alpha 4:** https://github.com/VtecturboBr/RECALL/pull/4
- **Stack:** Tauri 2 + Rust + SQLite; Svelte 5 + TypeScript + Vite; Windows 64 bits.
- **Interface v0.5:** Agora e Arquivo, com criação de ideias e tarefas, pesquisa, foco manual e edição.
- **Alpha 4:** interpretação offline de datas simples em português e períodos Hoje/Depois/Algum dia.
- **Compatibilidade:** nova tabela aditiva task_plans; preservar notes, tasks, inbox_items e identificador da aplicação.
- **Prazos de tarefas Alpha 4 NÃO geram notificações.** Lembretes existentes de notas têm funcionamento dependente do aplicativo aberto.
- **Instalador Alpha 4:** NSIS x64 pelo GitHub Actions; arquivo publicado e checksum conferido na conversa.
- **Testes GitHub Actions observados:** validação e geração do instalador do commit acima com conclusão success. Não equivalem a testes de uso real.

## Validação e riscos pendentes

O usuário confirmou que abriu a Alpha 4 no Windows, mas não forneceu resultados de testes detalhados dos fluxos. Portanto **não afirmar** que persistência, atalhos, notificações, bandeja, instalação sobre versões antigas ou UX foram validados manualmente.

O README da branch main ainda descreve a v0.4/v0.5 inicial; consultar docs/ALPHA_4.md na branch de desenvolvimento como fonte específica da Alpha 4.

## Próxima direção do produto já discutida

Plano proposto em três entregas:
1. Captura inteligente e organização temporal — implementada na Alpha 4, falta validar uso real.
2. Lembretes confiáveis: tarefas e notas, adiamento, recorrência, avisos vencidos, deduplicação.
3. Onde parei?: recuperar contexto e próximo passo na tarefa ativa.

O usuário iniciou uma nova fase focada em qualidade, refinamento e continuidade e escolheu o workflow definido em docs/AI_WORKFLOW.md. **Nenhuma tarefa adicional de código foi autorizada durante a configuração.** Antes do próximo desenvolvimento, recuperar o pedido concreto.

## Decisões firmes para futuras sessões

- Autonomia alta; máximo acabamento; três direções em grandes redesigns; até três ciclos de refinamento.
- Ferramentas locais gratuitas permitidas; alternativas pagas podem ser sugeridas sem compra.
- Entrega: resultado pronto e resumo curto; continuidade versionada neste GitHub.
- Todos os grupos de skills habilitados para seleção contextual, não instalados automaticamente.
- Não adicionar funções redundantes, nem substituir arquitetura sem plano de migração.
- Documentar testes executados e pendências com evidência.

## Atualização do checkpoint

Após cada entrega concreta: registrar branch, commit/PR, funcionalidades modificadas, evidências dos testes, decisões confirmadas, riscos e próxima ação. Não registrar propostas como recursos já implementados.

## Implementação de integridade (branch separada, ainda em revisão)

- Branch: \`feature/v0.5-alpha4-integridade\`; base: \`feature/v0.5-alpha4-captura-tempo\`.
- Escopo: revisões e detecção de conflito em \`notes\`, recuperação local de rascunhos, proteção de notas flutuantes, backup WAL consistente, validação, restauração offline assistida, testes SQLite/Rust e Python.
- Documento: \`docs/INTEGRIDADE_ALPHA4_1.md\`.
- Migração: nova tabela auxiliar \`note_revisions\` com backup pré-migração e \`PRAGMA user_version=1\`; não remove colunas.
- **Atenção:** o PR é trabalho em andamento e não deve ser integrado sem CI e testes Windows. Não tratar a existência do código como validação do comportamento.
- Lembretes 2.0 e \`Onde parei?\` ficam fora deste PR.

## Lembretes 2.0 — nova branch (Alpha 5)

- Base verificada antes do trabalho: `feature/v0.5-alpha4-integridade`, commit `0e424456a5e42bffd15e207b0bdd9c0c1249084e`; PR #6 aberto, rascunho, não integrado à main; CI e NSIS anteriores passaram.
- Nova branch: `feature/v0.5-alpha5-lembretes2`, **não fazer merge na main**.
- Modelo: tabela aditiva `reminder_rules` com estados scheduled/snoozed/attention/done/cancelled e tabela `reminder_events`, migração das notas legadas, backup verificado antes do schema novo.
- Recursos: agendamento opt-in de notas/tarefas, repetição diária/semanal/mensal, adiamento, histórico, fila de vencidos persistente, poll Rust e resumo de lotes antigos.
- Documento: `docs/LEMBRETES_2_ALPHA5.md`.
- Necessário: CI completa da branch, build NSIS, testes reais Windows com permissão nativa de notificações e migração de banco teste. Não declarar estável sem esse ciclo.
- Próxima fase posterior, fora do escopo: modo Onde parei?.

## Alpha 6 — Redesign de frontend (experimental)

- Branch: `feature/v0.5-alpha6-frontend-redesign` derivada da Alpha 5, PR #7 ainda em rascunho.
- Escopo: reformulação completa da camada visual (Agora, Arquivo, editores, captura global, cartões e apresentação) com CSS consolidado, mantendo Rust/SQLite e contratos IPC da Alpha 5.
- Direção adotada: editorial minimalista, comparada com central operacional e workspace de cartões; vermelho #E90530 como acento.
- Arquivos-chave: `src/components/RecallStudio.svelte`, `src/recall.css`, `src/capture-redesign.css`, `src/sticky-redesign.css`, `docs/REDESIGN_ALPHA6.md`.
- Pendente: validar builds e UI no Windows (foco de teclado, captura, editor, lembretes, backup, cartões). PR separado, sem merge na main.

## Alpha 6 — estabilização pós-auditoria (13/11/2026, rascunho)

- **Referência:** `docs/AUDITORIA_ALPHA6_BUGS_2026-11-12.md` no PR #9 (14 achados); implementação e matriz de testes em `docs/ESTABILIZACAO_ALPHA6.md`.
- **Sequência de PRs:** #10 (`fix/alpha6-captura-rascunho`) → #11 (`fix/alpha6-integridade-editor`) → #12 (`fix/alpha6-ui-consistencia`) → #13 (`fix/alpha6-notificacoes-seguranca`); branches empilhadas, sem merge na `main`.
- **Integridade:** captura inline e edições tarefa/ideia recuperáveis; CAS com triggers e cópia em conflito; migração para `user_version=3` com backup verificado; tarefa concluída + lembrete cancelado atomicamente.
- **Interface:** refresh monotônico, editor não sujo sincronizado entre janelas, notas fixadas acima, filtros/conversão/criação corrigidos, drawer responsivo.
- **Lembretes:** resumos abrangendo fila pendente, eventos `suppressed`, conteúdo privado removido dos toasts; CSP restritiva do Tauri 2.
- **CI:** GitHub Actions executa `fix/**` no push. Interpretar apenas a conclusão do commit exato (não assumir status antigo como atual).
- **Pendente para aprovação:** validar os PRs em CI após o último commit, gerar instalador NSIS, testar rascunhos e concorrência no Windows, testando dados antigos via cópia/backup, zoom, CSP e notificações nativas. Não declarar estável antes disso.

## Alpha 7 — Onde parei? (13/11/2026, experimental)

- **Base:** `fix/alpha6-notificacoes-seguranca`, PR #13; conjunto Alpha 6 com CI Windows e instalador NSIS aprovados, mas sem validação manual no Windows real. Não integrado à `main`.
- **Nova branch:** `feature/v0.5-alpha7-onde-parei`; [PR #14](https://github.com/VtecturboBr/RECALL/pull/14), em rascunho, sem merge.
- **Tarefas:** painel recolhível no foco Agora para contexto anterior e próximo passo, autosave e rascunho local recuperável; revisão CAS para alterações concorrentes e ação de salvar cópia em conflito.
- **Banco:** tabela aditiva `task_resumes`, `PRAGMA user_version=4`, backup SQLite validado `pre-resume` antes de migração do banco existente. Conteúdo antigo e ID do aplicativo mantidos.
- **Apresentação:** progresso de cartão no armazenamento local por nota e retomada segura; comando Recomeçar.
- **Versão prévia:** `0.5.0-alpha.7`; workflow próprio para NSIS Alpha 7 em GitHub Actions.
- **Cobertura adicionada:** testes Rust para duas gravações concorrentes, retomada após reinício e backup pré-migração; teste Node para índice de cartão inválido/obsoleto.
- **Pendências:** aprovação de CI no último commit e produção do instalador, instalação e testes manuais Windows com banco de teste, captura/sticky, zoom, atualizações entre janelas, encerramento forçado e notificações. Não declarar estabilidade com base apenas na CI.
- **Documentação:** `docs/ALPHA_7_ONDE_PAREI.md`.

## Alpha 8.1 — migração SQLite v5 (13/11/2026; branch de desenvolvimento)

- **Plano:** PR #15 `plan/v0.5-alpha8-recuperacao-organizacao`; implementação A8.1 em `feature/v0.5-alpha8-migracao` (PR #16, draft), empilhada sobre o PR de planejamento. Não fazer merge na `main`.
- **Escopo implementado:** exclusivamente backend de preservação de dados e migração; **sem lixeira, interface ou restauração** nesta etapa.
- **`src-tauri/src/history.rs`:** histórico `content_history` com baseline de notas/apresentações, tarefas, ideias e checkpoints de retomada. Triggers SQL `BEFORE UPDATE` capturam texto anterior, inclusive quando uma versão legada grava diretamente no banco. Gravações de texto idêntico não criam histórico redundante. Revisão de checkpoint alterado externamente é incrementada para impedir CAS obsoleto.
- **`inbox_dispositions`:** descarte e conversões novas passam a ter marcador explícito e destino quando houver. Ideias antigas com `processed_at` **não são classificadas automaticamente**, pois isso poderia confundir conversão com exclusão.
- **Migração v5:** snapshot `pre-alpha8` obrigatório e validado `quick_check` antes de alterar banco existente; tabelas, índices, baselines, triggers e `PRAGMA user_version=5` em uma única transação. Falha de backup ou de migração bloqueia startup; banco v5 com histórico incompleto é recusado, sem reconstrução fictícia.
- **Testes:** upgrade e reinício idempotente, rollback de migração e disposição, backup impedido, SQL legado, Unicode/emoji, preservação de conteúdo, concorrência CAS e compatibilidade dos testes da Alpha 7.
- **Atenção:** banco v5 não deve ser aberto deliberadamente por cópias antigas do RECALL sem antes considerar compatibilidade e guardar backup. O histórico aumenta uso do disco e não aplica criptografia adicional.
- **Próximo passo:** CI Windows do último commit, revisão de integridade e teste manual sobre cópia do banco Alpha 7. A8.2 terá outro branch e PR independente.
- **Guia:** `docs/ALPHA8_1_MIGRACAO.md`.


## Alpha 11.3 — Crimson Refinement (26/11/2026)

- Base mais recente verificada: Alpha 11.2, PR #32, commit `3a79720337c34aa56920c888da1f33c598a84616`; CI Windows e NSIS da base concluídos com sucesso. Branch nova: `feature/v0.5-alpha11-3-crimson-refinement`.
- Primeira entrega: snapshot transacional do Quadro, cancelamento, coleta modular, fundação visual Crimson. Ver [ALPHA11_3_CRIMSON.md](ALPHA11_3_CRIMSON.md).
- Código em desenvolvimento; não integrar à main. SQLite v10 e identidade do app preservados. Testes adicionados ainda dependem da CI deste commit; testes manuais Windows não executados. Versionamento/instalador ficam para consolidação da Alpha 11.3.

### Correção da validação da Alpha 11.3

- O coletor do Quadro usa um campo explícito e uma atribuição no construtor, compatíveis com o modo de remoção de tipos do Node.
- Os testes de restauração isolam a verificação de processo para trabalhar com bancos temporários enquanto o aplicativo instalado está aberto. A proteção de produção permanece ativa.
- Windows local: 60 testes Node, 6 testes de restauração, build web e benchmark sintético de 50 mil cartões passaram. Svelte/TypeScript registrou 0 erros e 4 avisos preexistentes em Whiteboard.svelte.
- A abertura real do Quadro, a recuperação após interrupção e a atualização de um banco anterior ainda precisam de validação em um perfil Windows isolado.
