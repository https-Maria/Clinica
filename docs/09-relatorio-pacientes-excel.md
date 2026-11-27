# Relatório de pacientes — exportação em Excel

A tela **Relatórios → Relatórios de apoio** possui o botão **Exportar pacientes · Excel**, que substitui a exportação "Pacientes ativos · CSV". O botão carrega, no momento do clique, **todos os pacientes não excluídos** do Supabase, inclusive os inativos, em páginas de 500. A exportação é disponibilizada ao usuário autenticado no navegador; não grava dados de pacientes no GitHub.

O arquivo é criado no navegador, em formato **.xlsx**, com duas abas:

- **Pacientes**: relatório resumido com título azul-marinho, três indicadores e tabela em linhas brancas/azul-claro. Possui alias em português para as colunas. A coluna **Situação** pode ser editada pela lista de seleção **Ativo/Inativo**, e os indicadores usam fórmulas `COUNTA` e `COUNTIF` para atualização ao editar a planilha.
- **Cadastro completo**: todos os campos administrativos exportados com nomes amigáveis. A coluna **Situação** desta aba referencia a Situação editada na primeira aba; não há listas independentes que possam divergir.

Não são colocadas mensagens explicativas nem avisos decorativos imediatamente sob o título. O layout não inclui logotipo.

O painel da tela **Relatórios de apoio** também consulta contagens reais de pacientes ativos e inativos no Supabase, excluindo registros logicamente removidos.

## Distinção essencial

Uma mudança de **Situação dentro do Excel** atualiza os totais **do Excel**, não altera o cadastro nem os totais do sistema. Para alterar a situação na Clínica AnaCris, usar a tela **Pacientes → Inativar/Reativar**. Ao voltar aos relatórios, a tela recarrega a informação atualizada do banco.

## Implementação

- `src/patients-report.js`: gera o arquivo estilizado com `exceljs`, formatação, aliases, validação de dados e fórmulas.
- `src/modules.js`: integra a ação à tela de Relatórios de apoio e pagina a consulta dos pacientes no banco.
- `package.json`: dependência `exceljs` utilizada somente na geração do Excel, com carregamento dinâmico.

## Validação esperada

1. Abrir Relatórios e conferir os três indicadores de pacientes.
2. Clicar em **Exportar pacientes · Excel**.
3. No Excel, trocar a Situação de um paciente de `Ativo` para `Inativo`.
4. Confirmar que o total de ativos diminui em 1, o de inativos aumenta em 1 e o total de pacientes não muda.
5. Confirmar que os dados da aba Cadastro completo refletem a Situação alterada.
6. Confirmar que a alteração no Excel **não** muda a situação no Supabase.

> O funcionamento em navegador publicado depende de a versão correspondente ter sido implantada pelo GitHub Actions.
