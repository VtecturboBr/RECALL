# RECALL Alpha 11.3 — Crimson Refinement (em desenvolvimento)

Base: Alpha 11.2, PR #32, commit 3a79720337c34aa56920c888da1f33c598a84616. Branch isolada, não integrar à main.

## Primeira entrega
- Leitura transacional do Quadro usando conexão SQLite read-only separada da pool de escrita. Cartões via Channel Tauri em lotes, conexões e referências no mesmo snapshot. Staging não reativo e validação de integridade antes de publicar; timeout, cancelamento cooperativo e descarte de respostas antigas.
- Extração da coordenação IPC para boardSnapshot.ts e do coletor testável para boardPaging.ts. Protege referências de refresh atrasado.
- Fundação Crimson: tokens de motion, contraste neutro/carmin, linha angular inspirada no README do perfil, foco visível, entrada de painéis e respeito a movimento reduzido. Sem animação em cartões durante pan/zoom.
- Corrige indicador obsoleto de versão alpha 6. Nenhuma alteração no esquema v10, no identificador ou nas dependências.

## Decisões e limites
- Três direções comparadas: editorial industrial (escolhida, adaptada do GitHub), HUD denso (rejeitado por carga cognitiva) e visual grunge/tribal literal (rejeitado por legibilidade). O acento #E90530 vem do perfil. A aplicação não importa imagens decorativas do perfil.
- Timeout backend 45s, frontend 50s. Cancelamento cooperativo entre páginas; corrida antes do registro fica limitada pelo timeout. O WAL pode crescer durante a leitura; a transação não prende a única conexão de escrita.
- O frontend ainda recebe todos os textos e as conexões/referências em um payload de metadados. Paginação espacial, orçamento de memória, reorganização completa de Agora/Arquivo e extração de editores ficam para próximas iterações.
- CAS, autosave, recuperação de rascunhos e backups continuam necessários: o snapshot é consistente no momento de leitura, não impede alterações posteriores.
- Esta é uma primeira etapa, não a Alpha 11.3 final. A versão de build continua 11.2 até consolidar a entrega e gerar instalador correto.

## Próximas etapas
1. CI Windows e correção de regressões (testes Rust de concorrência/cancelamento e JS de snapshot).
2. Separar domínio, dados derivados, comandos, ciclo de vida e componentes de Agora/Arquivo/Quadro; remover código legado apenas com testes.
3. Auditar navegação, hierarquia e acessibilidade; comparar renderizações. Refinar todas as janelas, com animações curtas e sem custo no canvas.
4. Instrumentar RAM/latência reais no WebView2, testar quadros grandes e rascunhos; avaliar paginação espacial sem migração.
5. Atualizar versionamento, checkpoint, instalador e evidências de testes. Testes manuais no Windows continuam obrigatórios.
