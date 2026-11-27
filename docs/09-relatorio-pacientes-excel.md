# Relatório de pacientes — exportação em Excel

Na tela **Relatórios → Relatórios de apoio**, o botão **Exportar pacientes · Excel** produz um arquivo `.xlsx` da clínica com **uma única aba, Pacientes**, contendo **somente quatro colunas**:

1. **Nome completo**
2. **Situação** — editável por uma lista `Ativo` / `Inativo`
3. **Telefone**
4. **Modalidade**

O layout é branco e azul-claro com linhas alternadas, título e cabeçalhos azul-marinho e sem logo ou comentários sob o título.

Os três totais acima da tabela usam fórmulas `COUNTA` e `COUNTIF`. Ao mudar a Situação na planilha, os indicadores são recalculados pelo Excel. A exportação inclui pacientes ativos e inativos, preserva nomes repetidos em linhas separadas e exclui registros com exclusão lógica. A interface pagina dados ao consultar o Supabase.

**A edição da planilha não altera o banco**: mudanças efetivas devem ser feitas em **Pacientes → Inativar / Reativar**; a tela Relatórios de apoio mostra contadores obtidos do banco.

Implementação: `src/patients-report.js` e `src/modules.js`. Testes em `src/patients-report.test.js` são executados por `npm test` no GitHub Actions.

O site publicado requer que o GitHub Pages execute e publique o workflow mais recente.
