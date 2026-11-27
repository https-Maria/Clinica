import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { buildPatientsWorkbook } from './patients-report.js';

test('exportação de pacientes: estrutura, aliases, cores, fórmulas e situação editável',async()=>{
  const people=[
    {name:'Ana Exemplo',active:true,phone:'(14) 99999-1111',service_category:'Pilates',
     class_group:'Terça 15h',weekdays:'terça',session_package_count:8,
     sessions_completed_count:4,start_date:'2026-05-06',possible_duplicate_name:false,
     birth_date:'1990-03-05',cpf:'123.456.789-00'},
    {name:'Bruna Exemplo',active:false,service_category:'Fisioterapia',
     session_package_count:12,sessions_completed_count:9,possible_duplicate_name:true},
    {name:'Excluído',active:false,deleted_at:'2026-11-20T10:00:00Z'}
  ];
  const result=await buildPatientsWorkbook(people);
  assert.equal(result.total,2);
  assert.equal(result.active,1);
  assert.equal(result.inactive,1);
  const wb=new ExcelJS.Workbook();
  await wb.xlsx.load(Buffer.from(result.bytes));
  const report=wb.getWorksheet('Pacientes');
  const full=wb.getWorksheet('Cadastro completo');
  assert.ok(report);
  assert.ok(full);
  assert.match(report.getCell('A1').text,/CLÍNICA ANACRIS/);
  assert.equal(report.getCell('B9').text,'Situação');
  assert.equal(report.getCell('G9').text,'Pacote de sessões');
  assert.equal(report.getCell('A10').text,'Ana Exemplo');
  assert.equal(report.getCell('A11').text,'Bruna Exemplo');
  assert.equal(report.getCell('B10').value,'Ativo');
  assert.equal(report.getCell('B11').value,'Inativo');
  assert.equal(report.getCell('G10').value,8);
  assert.equal(report.getCell('H10').value,4);
  assert.equal(report.getCell('A6').value.formula,'COUNTA(A10:A10000)');
  assert.equal(report.getCell('D6').value.formula,'COUNTIF(B10:B10000,"Ativo")');
  assert.equal(report.getCell('G6').value.formula,'COUNTIF(B10:B10000,"Inativo")');
  assert.equal(report.getCell('D6').value.result,1);
  assert.equal(report.getCell('G6').value.result,1);
  assert.equal(report.getCell('A10').fill.fgColor.argb,'FFFFFFFF');
  assert.equal(report.getCell('A11').fill.fgColor.argb,'FFEAF3FC');
  assert.equal(report.getCell('B9').fill.fgColor.argb,'FF203D68');
  assert.equal(report.dataValidations.model['B10:B10000'].type,'list');
  assert.equal(report.dataValidations.model['B10:B10000'].formulae[0],'"Ativo,Inativo"');
  assert.equal(full.getCell('A6').text,'Ana Exemplo');
  assert.equal(full.getCell('B6').value.formula,"'Pacientes'!B10");
  assert.equal(full.getCell('B6').value.result,'Ativo');
  assert.equal(full.getCell('B7').value.result,'Inativo');
  assert.ok(full.getCell('C6').value instanceof Date);
  assert.equal(full.getCell('C6').value.getFullYear(),1990);
  assert.equal(full.getCell('C6').value.getMonth(),2);
  assert.equal(full.getCell('C6').value.getDate(),5);
  assert.equal(full.getCell('D6').value,'123.456.789-00');
  assert.equal(report.getCell('A3').value,null);
  assert.equal(report.getCell('A4').value,null);
});

test('o modelo vazio mantém indicador zero e cabeçalhos',async()=>{
 const result=await buildPatientsWorkbook([]);
 assert.equal(result.total,0);
 const wb=new ExcelJS.Workbook();
 await wb.xlsx.load(Buffer.from(result.bytes));
 assert.equal(wb.getWorksheet('Pacientes').getCell('A6').value.result,0);
 assert.equal(wb.getWorksheet('Pacientes').getCell('A10').value,null);
});
