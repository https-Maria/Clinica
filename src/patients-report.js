/**
 * Relatório Excel de pacientes: apenas Nome completo, Situação, Telefone e Modalidade.
 * Editar Situação altera somente este arquivo; não modifica o Supabase.
 */
const NAVY='142D52';
const NAVY2='203D68';
const PALE='EAF3FC';
const PALE2='F2F7FD';
const INK='1F3352';
const WHITE='FFFFFF';
const BORDER='D8E4F1';

const COLS=[
  {key:'name',label:'Nome completo',width:37},
  {key:'status',label:'Situação',width:17},
  {key:'phone',label:'Telefone',width:20},
  {key:'service_category',label:'Modalidade',width:23}
];
function decorateTitle(ws){
  ws.mergeCells('A1:D2');
  for(let r=1;r<=2;r++){
    ws.getRow(r).height=24;
    for(let c=1;c<=4;c++)ws.getCell(r,c).fill={
      type:'pattern',pattern:'solid',fgColor:{argb:'FF'+NAVY}
    };
  }
  const cell=ws.getCell('A1');
  cell.value='CLÍNICA ANACRIS   |   RELATÓRIO DE PACIENTES';
  cell.font={name:'Aptos Display',size:18,bold:true,color:{argb:'FF'+WHITE}};
  cell.alignment={vertical:'middle',horizontal:'left',indent:1};
  ws.pageSetup={paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0};
  ws.headerFooter.oddFooter='Clínica AnaCris | Página &P de &N';
  ws.sheetViews=[{state:'frozen',ySplit:9,xSplit:1}];
}
function styleHeader(ws){
  const header=ws.getRow(9);
  header.height=34;
  for(let c=1;c<=COLS.length;c++){
    const cell=header.getCell(c);
    cell.value=COLS[c-1].label;
    cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF'+NAVY2}};
    cell.font={name:'Aptos',size:10,bold:true,color:{argb:'FF'+WHITE}};
    cell.alignment={vertical:'middle',wrapText:true};
    cell.border={bottom:{style:'medium',color:{argb:'FF'+NAVY}}};
  }
}
function styleBody(ws,rowNumber){
  const row=ws.getRow(rowNumber);
  row.height=24;
  for(let c=1;c<=COLS.length;c++){
    const cell=row.getCell(c);
    cell.fill={type:'pattern',pattern:'solid',
      fgColor:{argb:'FF'+(rowNumber%2===0?WHITE:PALE)}};
    cell.font={name:'Aptos',size:10,color:{argb:'FF'+INK}};
    cell.alignment={vertical:'middle',horizontal:'left'};
    cell.border={bottom:{style:'hair',color:{argb:'FF'+BORDER}}};
  }
}
function metric(ws,first,last,label,formula,result){
  if(first!==last){
    ws.mergeCells(5,first,5,last);
    ws.mergeCells(6,first,7,last);
  }else ws.mergeCells(6,first,7,last);
  for(let r=5;r<=7;r++)for(let c=first;c<=last;c++){
    ws.getCell(r,c).fill={
      type:'pattern',pattern:'solid',fgColor:{argb:'FF'+PALE2}
    };
  }
  const title=ws.getCell(5,first);
  title.value=label;
  title.font={name:'Aptos',size:9,bold:true,color:{argb:'FF'+NAVY}};
  title.alignment={horizontal:'center',vertical:'middle',wrapText:true};
  const value=ws.getCell(6,first);
  value.value={formula,result};
  value.font={name:'Aptos Display',size:23,bold:true,color:{argb:'FF'+NAVY}};
  value.alignment={horizontal:'center',vertical:'middle'};
}
function exportRows(records){
  return (records||[]).filter(x=>!x.deleted_at).slice()
    .sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'pt-BR',{sensitivity:'base'}));
}
export async function buildPatientsWorkbook(records){
  const module=await import('exceljs');
  const ExcelJS=module.default?.Workbook?module.default:module.Workbook?module:module.default;
  if(!ExcelJS?.Workbook)throw new Error('Biblioteca de exportação indisponível.');
  const patients=exportRows(records);
  const workbook=new ExcelJS.Workbook();
  workbook.creator='Clínica AnaCris';
  workbook.title='Relatório de Pacientes';
  workbook.subject='Relatório administrativo de pacientes';
  workbook.calcProperties.fullCalcOnLoad=true;
  const sheet=workbook.addWorksheet('Pacientes');
  COLS.forEach((column,i)=>{sheet.getColumn(i+1).width=column.width;});
  decorateTitle(sheet);
  styleHeader(sheet);
  for(let i=0;i<patients.length;i++){
    const patient=patients[i];
    const row=10+i;
    styleBody(sheet,row);
    sheet.getCell(row,1).value=patient.name||'';
    sheet.getCell(row,2).value=patient.active?'Ativo':'Inativo';
    sheet.getCell(row,3).value=patient.phone||'';
    sheet.getCell(row,4).value=patient.service_category||'';
    sheet.getCell(row,2).font={name:'Aptos',size:10,bold:true,color:{argb:'FF'+NAVY}};
  }
  const active=patients.filter(x=>x.active).length;
  const last=Math.max(10000,patients.length+1010);
  metric(sheet,1,1,'TOTAL', 'COUNTA(A10:A'+last+')',patients.length);
  metric(sheet,2,2,'ATIVOS','COUNTIF(B10:B'+last+',"Ativo")',active);
  metric(sheet,3,4,'INATIVOS','COUNTIF(B10:B'+last+',"Inativo")',patients.length-active);
  sheet.getRow(5).height=24;
  sheet.getRow(6).height=25;
  sheet.getRow(7).height=25;
  sheet.dataValidations.add('B10:B'+last,{
    type:'list',allowBlank:false,formulae:['"Ativo,Inativo"'],
    showErrorMessage:true,errorTitle:'Situação inválida',
    error:'Selecione Ativo ou Inativo.'
  });
  sheet.autoFilter={from:{row:9,column:1},to:{row:Math.max(10,9+patients.length),column:4}};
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
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
}
