# Importação inicial de pacientes — Clínica AnaCris

## Situação de implementação

- Estrutura da tabela `public.patients` ampliada com os campos da planilha da clínica, incluindo campos demográficos, endereço, convênio, turma, dias de atendimento e contagem histórica de sessões.
- Metadados para rastreabilidade: `import_source_filename`, `import_source_sha256`, `import_source_row`, `source_created_on` e `import_source_status`.
- Índice único de `(import_source_sha256, import_source_row)` para identificar a mesma linha do mesmo arquivo sem usar o nome como identificador.
- `possible_duplicate_name` indica nomes possivelmente repetidos para conferência humana. A existência do mesmo nome **não significa que é a mesma pessoa**.
- Duas entradas podem representar a mesma pessoa em serviços diferentes. A importação não funde dados e não modifica registros já existentes.
- `cpf_check_digit_valid` registra a verificação dos CPFs informados na fonte; CPFs inconsistentes são preservados e sinalizados, não alterados automaticamente.
- `source_created_on` guarda a data original da planilha. `created_at` do Supabase registra a data real em que o registro foi inserido no sistema.
- `session_package_count` e `sessions_completed_count` são **contagens legadas**: não geram agendamentos nem cobranças automáticas.

## Arquivo preparado

Foi preparado, fora do GitHub, um CSV com 121 linhas, uma por linha da planilha original. O CSV **contém dados pessoais de pacientes** e não deve ser colocado neste repositório, em aplicativos de mensagens não protegidos ou em pastas públicas.

O arquivo contém nomes de colunas exatamente iguais aos campos do banco, exceto campos auto-gerados como `id`, `created_at` e `updated_at`. Ao importar, o PostgreSQL gera esses campos automaticamente.

## Importação segura pelo painel Supabase

1. Acesse o projeto `clinica-anacris` na conta administradora do Supabase.
2. Em **Table Editor**, escolha schema `public` e tabela **`patients`**, já existente.
3. Clique em **Insert → Import Data from CSV**. Selecione o CSV preparado, não a planilha Excel original.
4. Confirme o separador de vírgula, cabeçalhos, datas ISO (`AAAA-MM-DD`) e os campos que aparecem no mapeamento. Não crie uma nova tabela e não altere os tipos.
5. Revise a prévia, selecione importar e confira o resultado. Não faça nova importação caso a primeira tenha sido concluída.
6. Abra o sistema Clínica AnaCris e visualize a lista de pacientes. Campos adicionais aparecem ao clicar em **Editar**.

## Conferências no SQL Editor (somente leitura)

```sql
select
  count(*) as linhas_da_fonte,
  count(*) filter (where active) as ativos,
  count(*) filter (where not active) as inativos,
  count(*) filter (where possible_duplicate_name) as nomes_repetidos_sinalizados,
  count(*) filter (where cpf_check_digit_valid = false) as cpfs_a_revisar
from public.patients
where import_source_filename = 'pacientes_Clínica_AnaCris_Fisioterapia_e_Bem_Estar_15-11-2026.xlsx';
```

Resultado esperado: **121 linhas**, **77 ativos**, **44 inativos**, **23 linhas com possível repetição** e **2 CPFs sinalizados**. O total geral da tabela pode ser maior porque já havia cadastros anteriores, inclusive um excluído.

### Cuidados

- Não usar `ON CONFLICT` pelo nome, CPF ou telefone para mesclar automaticamente.
- Não corrigir automaticamente o estado ou a categoria dos cadastros.
- Não transformar sessões importadas em consultas realizadas: são valores de acompanhamento histórico, não registros comprovados de presença.
- Antes de editar informações pessoais, conferir sua origem e autorização de acesso conforme LGPD.
- As migrações deste projeto **já foram aplicadas** no banco atual. Não executar outra vez.

Referência: https://supabase.com/docs/guides/database/import-data

## Importação pelo próprio aplicativo (nova opção recomendada)

O painel **Pacientes** da Clínica AnaCris agora apresenta o botão **Importar CSV** quando a conta conectada tem perfil administrativo.

1. Entre como administradora no site da clínica.
2. Abra **Pacientes → Importar CSV** e selecione o CSV preparado de 121 linhas.
3. Confira a prévia (121 linhas, 77 ativos, 44 inativos e 23 nomes possivelmente repetidos) e confirme.
4. O navegador transmite os lotes diretamente ao Supabase com a sessão autenticada. O arquivo não é enviado ao GitHub nem armazenado em um serviço intermediário.
5. Confira o resultado na lista de pacientes e no SQL Editor. Se a conexão cair após um lote, reenvie **o mesmo CSV**: o importador consulta identificador da origem + número da linha e só tenta enviar linhas ainda ausentes.

O código do importador fica em `src/import-patients.js`. A presença do botão no site depende de a implantação GitHub Pages da versão mais recente estar funcionando.

**Atenção:** na data desta atualização, a ferramenta de banco conectada não permitiu gravar diretamente as linhas do CSV. Criar o botão de importação não significa que os dados dos pacientes já foram inseridos. Use uma das formas acima, e depois execute a consulta de conferência.
