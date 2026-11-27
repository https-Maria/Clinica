import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { buildPatientsWorkbook } from './patients-report.js';

test('exporta somente quatro colunas, com contadores e situação editável',async()=>{
  const result=await buildPatientsWorkbook([
    {name:'Ana Exemplo',active:true,phone:'(14) 99999-1111',service_category:'Pilates'},
    {name:'Bruna Exemplo',active:false,phone:'',service_category:'Fisioterapia'},
    {name:'Paciente excluído',active:true,deleted_at:'2026-11-20T10:00:00Z'}
  ]);
  assert.deepEqual(
    [result.total,result.active,result.inactive],[2,1,1]
  );
  const wb=new ExcelJS.Workbook();
  await wb.xlsx.load(Buffer.from(result.bytes));
  assert.equal(wb.worksheets.length,1);
  const ws=wb.getWorksheet('Pacientes');
  assert.ok(ws);
  assert.match(ws.getCell('A1').text,/CLÍNICA ANACRIS/);
  assert.deepEqual(
    ['A9','B9','C9','D9'].map(address=>ws.getCell(address).value),
    ['Nome completo','Situação','Telefone','Modalidade']
  );
  assert.equal(ws.getCell('E9').value,null);
  assert.equal(ws.getCell('A10').value,'Ana Exemplo');
  assert.equal(ws.getCell('B10').value,'Ativo');
  assert.equal(ws.getCell('C10').value,'(14) 99999-1111');
  assert.equal(ws.getCell('D10').value,'Pilates');
  assert.equal(ws.getCell('A11').value,'Bruna Exemplo');
  assert.equal(ws.getCell('B11').value,'Inativo');
  assert.equal(ws.getCell('D11').value,'Fisioterapia');
  assert.equal(ws.getCell('A12').value,null);
  assert.equal(ws.getCell('A5').value,'PACIENTES ATIVOS');
  assert.equal(ws.getCell('C5').value,'PACIENTES INATIVOS');
  assert.equal(ws.getCell('A6').value.formula,'COUNTIF(B10:B10000,"Ativo")');
  assert.equal(ws.getCell('C6').value.formula,'COUNTIF(B10:B10000,"Inativo")');
  assert.equal(ws.getCell('A6').value.result,1);
  assert.equal(ws.getCell('C6').value.result,1);
  assert.equal(ws.getCell('B5').master.address,'A5');
  assert.equal(ws.getCell('A10').fill.fgColor.argb,'FFFFFFFF');
  assert.equal(ws.getCell('A11').fill.fgColor.argb,'FFEAF3FC');
  assert.equal(ws.getCell('A9').fill.fgColor.argb,'FF203D68');
  const rules=Object.entries(ws.dataValidations.model);
  assert.ok(rules.some(([range,rule]) =>
    rule?.type==='list' &&
    rule.formulae?.includes('"Ativo,Inativo"') &&
    (range==='B10:B10000'||range==='B10')
  ),'Excel exportado deve manter lista Ativo/Inativo; validações encontradas: '+JSON.stringify(rules.slice(0,3)));
  assert.equal(ws.getCell('A3').value,null);
  assert.equal(ws.getCell('A4').value,null);
});

test('planilha sem pacientes tem contadores ativos/inativos zero e somente quatro colunas',async()=>{
  const result=await buildPatientsWorkbook([]);
  const wb=new ExcelJS.Workbook();
  await wb.xlsx.load(Buffer.from(result.bytes));
  const ws=wb.getWorksheet('Pacientes');
  assert.equal(wb.worksheets.length,1);
  assert.equal(result.total,0);
  assert.equal(ws.getCell('A6').value.formula,'COUNTIF(B10:B10000,"Ativo")');
  assert.equal(ws.getCell('C6').value.formula,'COUNTIF(B10:B10000,"Inativo")');
  assert.equal(ws.getCell('A10').value,null);
  assert.equal(ws.getCell('E9').value,null);
});
