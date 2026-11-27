/**
 * Exportação XLSX administrativa da Clínica AnaCris.
 * A Situação é editável na aba Pacientes; os indicadores são fórmulas COUNTIF.
 * Alterações no arquivo são locais e NÃO escrevem de volta no Supabase.
 */
const NAVY='142D52';
const NAVY2='203D68';
const PALE='EAF3FC';
const PALE2='F2F7FD';
const INK='1F3352';
const WHITE='FFFFFF';
const BORDER='D8E4F1';

const SUMMARY_COLS=[
  {key:'name',label:'Nome completo',width:36},
  {key:'status',label:'Situação',width:16},
  {key:'phone',label:'Telefone',width:19},
  {key:'service_category',label:'Modalidade',width:20},
  {key:'class_group',label:'Turma / horário',width:23},
  {key:'weekdays',label:'Dias da semana',width:25},
  {key:'session_package_count',label:'Pacote de sessões',width:21},
  {key:'sessions_completed_count',label:'Sessões realizadas',width:21},
  {key:'start_date',label:'Data de início',width:17},
  {key:'possible_duplicate_name',label:'Possível duplicidade',width:22}
];
const FULL_COLS=[
  ['name','Nome completo'],['status','Situação'],['birth_date','Data de nascimento'],
  ['cpf','CPF'],['rg','RG'],['sex','Sexo'],['phone','Telefone'],['email','E-mail'],
  ['guardian_name','Responsável'],['guardian_phone','Telefone do responsável'],
  ['street','Rua'],['street_number','Número'],['neighborhood','Bairro'],
  ['city','Cidade'],['state','Estado'],['postal_code','CEP'],
  ['address','Endereço consolidado'],['occupation','Profissão'],
  ['main_complaint','Queixa principal'],['insurance_provider','Convênio'],
  ['insurance_member_number','Número do convênio'],['service_category','Modalidade'],
  ['class_group','Turma / horário'],['weekdays','Dias da semana'],
  ['session_package_count','Pacote de sessões'],
  ['sessions_completed_count','Sessões realizadas'],
  ['start_date','Data de início'],['end_date','Data de encerramento'],
  ['end_reason','Motivo de encerramento'],['source_created_on','Data original de cadastro'],
  ['possible_duplicate_name','Possível duplicidade'],['cpf_check_digit_valid','CPF verificado'],
  ['import_source_filename','Arquivo de origem'],['import_source_row','Linha de origem'],
  ['notes','Observações administrativas']
];
const DATE_KEYS=new Set(['birth_date','start_date','end_date','source_created_on']);
const INTEGER_KEYS=new Set(['session_package_count','sessions_completed_count','import_source_row']);
function dateCell(value){
  if(!value)return '';
  const date=String(value).slice(0,10);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return String(value);
  return new Date(date+'T12:00:00');
}
function labelValue(key,row){
  if(key==='status')return row.active?'Ativo':'Inativo';
  if(key==='possible_duplicate_name')return row.possible_duplicate_name?'Sim':'Não';
  if(key==='cpf_check_digit_valid')return row.cpf_check_digit_valid===null||row.cpf_check_digit_valid===undefined?'Não informado':row.cpf_check_digit_valid?'Sim':'Não';
  if(key==='sex')return ({feminino:'Feminino',masculino:'Masculino',outro:'Outro',prefere_nao_informar:'Prefere não informar'})[row.sex]||row.sex||'';
  if(key==='end_reason')return ({alta:'Alta',interrupcao:'Interrupção',outro:'Outro'})[row.end_reason]||row.end_reason||'';
  if(DATE_KEYS.has(key))return dateCell(row[key]);
  if(INTEGER_KEYS.has(key))return row[key]===null||row[key]===undefined?'':Number(row[key]);
  return row[key]??'';
}
function decorateTitle(ws,lastCol,text){
  ws.mergeCells(1,1,2,lastCol);
  const cell=ws.getCell(1,1);
  cell.value=text;
  cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF'+NAVY}};
  cell.font={name:'Aptos Display',size:19,bold:true,color:{argb:'FF'+WHITE}};
  cell.alignment={vertical:'middle',horizontal:'left',indent:1};
  for(let r=1;r<=2;r++){
    ws.getRow(r).height=24;
    for(let c=1;c<=lastCol;c++){
      const each=ws.getCell(r,c);
      each.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF'+NAVY}};
    }
  }
  ws.sheetViews=[{state:'frozen',ySplit:9}];
  ws.pageSetup={paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0};
  ws.headerFooter.oddFooter='Clínica AnaCris | Página &P de &N';
}
function styleHeader(ws,row,cols){
  const header=ws.getRow(row);
  header.height=34;
  for(let col=1;col<=cols.length;col++){
    const cell=header.getCell(col);
    cell.value=cols[col-1];
    cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF'+NAVY2}};
    cell.font={name:'Aptos',size:10,bold:true,color:{argb:'FF'+WHITE}};
    cell.alignment={vertical:'middle',wrapText:true};
    cell.border={bottom:{style:'medium',color:{argb:'FF'+NAVY}}};
  }
}
function styleBodyRow(ws,index,cols){
  const row=ws.getRow(index);
  row.height=24;
  for(let c=1;c<=cols;c++){
    const cell=row.getCell(c);
    cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF'+(index%2===0?WHITE:PALE)}};
    cell.font={name:'Aptos',size:10,color:{argb:'FF'+INK}};
    cell.alignment={vertical:'middle',horizontal:'left'};
    cell.border={bottom:{style:'hair',color:{argb:'FF'+BORDER}}};
  }
}
function summaryCard(ws,start,end,title,value,formula){
  ws.mergeCells(5,start,5,end);
  ws.mergeCells(6,start,7,end);
  const titleCell=ws.getCell(5,start);
  titleCell.value=title;
  titleCell.font={name:'Aptos',size:10,bold:true,color:{argb:'FF'+NAVY}};
  titleCell.alignment={horizontal:'center',vertical:'middle'};
  const valueCell=ws.getCell(6,start);
  valueCell.value={formula,result:value};
  valueCell.font={name:'Aptos Display',size:23,bold:true,color:{argb:'FF'+NAVY}};
  valueCell.alignment={horizontal:'center',vertical:'middle'};
  for(let r=5;r<=7;r++)for(let c=start;c<=end;c++){
    ws.getCell(r,c).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF'+PALE2}};
  }
}
function asExportRows(records){
  return (records||[]).filter(row=>!row.deleted_at).slice().sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'pt-BR',{sensitivity:'base'}));
}
export async function buildPatientsWorkbook(records){
  const module=await import('exceljs/dist/exceljs.min.js');
  const ExcelJS=module.default?.Workbook?module.default:module.Workbook?module:module.default;
  if(!ExcelJS?.Workbook)throw new Error('Biblioteca de exportação indisponível.');
  const patients=asExportRows(records);
  const workbook=new ExcelJS.Workbook();
  workbook.creator='Clínica AnaCris';
  workbook.title='Relatório de Pacientes';
  workbook.subject='Relatório administrativo de pacientes';
  workbook.calcProperties.fullCalcOnLoad=true;
  const summary=workbook.addWorksheet('Pacientes',{views:[{state:'frozen',ySplit:9}]});
  const full=workbook.addWorksheet('Cadastro completo',{views:[{state:'frozen',ySplit:5}]});
  decorateTitle(summary,10,'CLÍNICA ANACRIS   |   RELATÓRIO DE PACIENTES');
  decorateTitle(full,FULL_COLS.length,'CLÍNICA ANACRIS   |   CADASTRO COMPLETO DE PACIENTES');
  SUMMARY_COLS.forEach((col,i)=>{summary.getColumn(i+1).width=col.width;});
  FULL_COLS.forEach(([key,label],i)=>{
    full.getColumn(i+1).width=Math.min(Math.max(label.length+4,key==='name'?37:16),38);
  });
  styleHeader(summary,9,SUMMARY_COLS.map(c=>c.label));
  styleHeader(full,5,FULL_COLS.map(c=>c[1]));
  const start=10;
  for(let i=0;i<patients.length;i++){
    const patient=patients[i];
    const rowNumber=start+i;
    styleBodyRow(summary,rowNumber,SUMMARY_COLS.length);
    SUMMARY_COLS.forEach((spec,j)=>{
      const cell=summary.getCell(rowNumber,j+1);
      cell.value=labelValue(spec.key,patient);
      if(DATE_KEYS.has(spec.key))cell.numFmt='dd/mm/yyyy';
      if(INTEGER_KEYS.has(spec.key))cell.numFmt='0';
    });
    summary.getCell(rowNumber,2).font={name:'Aptos',size:10,bold:true,color:{argb:'FF'+NAVY}};
    styleBodyRow(full,6+i,FULL_COLS.length);
    FULL_COLS.forEach(([key],j)=>{
      const cell=full.getCell(6+i,j+1);
      if(key==='status'){
        cell.value={formula:"'Pacientes'!B"+rowNumber,result:labelValue('status',patient)};
      }else cell.value=labelValue(key,patient);
      if(DATE_KEYS.has(key))cell.numFmt='dd/mm/yyyy';
      if(INTEGER_KEYS.has(key))cell.numFmt='0';
    });
  }
  const active=patients.filter(x=>x.active).length;
  const last=Math.max(10000,start+patients.length+1000);
  const range='B'+start+':B'+last;
  summaryCard(summary,1,3,'TOTAL DE PACIENTES',patients.length,
    'COUNTA(A'+start+':A'+last+')');
  summaryCard(summary,4,6,'PACIENTES ATIVOS',active,
    'COUNTIF('+range+',"Ativo")');
  summaryCard(summary,7,9,'PACIENTES INATIVOS',patients.length-active,
    'COUNTIF('+range+',"Inativo")');
  summary.getRow(5).height=21;summary.getRow(6).height=22;summary.getRow(7).height=23;
  summary.getCell('A6').value={formula:'COUNTA(A'+start+':A'+last+')',result:patients.length};
  summary.getCell('D6').value={formula:'COUNTIF('+range+',"Ativo")',result:active};
  summary.getCell('G6').value={formula:'COUNTIF('+range+',"Inativo")',result:patients.length-active};
  summary.dataValidations.add('B10:B'+last,{
    type:'list',allowBlank:false,formulae:['"Ativo,Inativo"'],
    showErrorMessage:true,errorTitle:'Situação inválida',
    error:'Selecione Ativo ou Inativo.'
  });
  summary.getColumn(2).numFmt='@';
  const tableEnd=Math.max(10,start+patients.length-1);
  summary.autoFilter={from:{row:9,column:1},to:{row:tableEnd,column:10}};
  full.autoFilter={from:{row:5,column:1},to:{row:Math.max(6,5+patients.length),column:FULL_COLS.length}};
  full.sheetViews=[{state:'frozen',ySplit:5,xSplit:2}];
  summary.sheetViews=[{state:'frozen',ySplit:9,xSplit:1}];
  full.pageSetup={paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0};
  full.headerFooter.oddFooter='Clínica AnaCris | Página &P de &N';
  const bytes=await workbook.xlsx.writeBuffer();
  return {bytes,total:patients.length,active,inactive:patients.length-active};
}
export async function exportPatientsExcel(records){
  const {bytes}=await buildPatientsWorkbook(records);
  const url=URL.createObjectURL(new Blob([bytes],{
    type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  }));
  const a=document.createElement('a');
  a.href=url;
  a.download='Relatorio_Pacientes_AnaCris_'+new Date().toISOString().slice(0,10)+'.xlsx';
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
}
