// Importação privada e assistida: o CSV é lido localmente e enviado somente ao Supabase autenticado.
// Registros com o mesmo nome são mantidos separados. Reexecuções ignoram linhas já importadas.
const CSV_COLUMNS=[
  'name','phone','email','birth_date','cpf','rg','sex','street','street_number',
  'neighborhood','city','state','postal_code','occupation','main_complaint',
  'insurance_provider','insurance_member_number','class_group','weekdays','service_category',
  'session_package_count','sessions_completed_count','active','import_source_status',
  'source_created_on','cpf_check_digit_valid','address','possible_duplicate_name',
  'import_source_filename','import_source_sha256','import_source_row'
];
const BOOLEAN_FIELDS=new Set(['active','cpf_check_digit_valid','possible_duplicate_name']);
const INTEGER_FIELDS=new Set(['session_package_count','sessions_completed_count','import_source_row']);
const DATE_FIELDS=new Set(['birth_date','source_created_on']);
function textNode(tag,text,attrs={}){
  const node=document.createElement(tag);
  node.textContent=text;
  for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
  return node;
}
function parseCsv(text){
  text=text.replace(/^\uFEFF/,'');
  const rows=[];let fields=[],cell='',quoted=false;
  const push=()=>{
    fields.push(cell);cell='';
    if(fields.some(x=>x.trim()!==''))rows.push(fields);
    fields=[];
  };
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){
      if(c==='"'&&text[i+1]==='"'){cell+='"';i++;}
      else if(c==='"')quoted=false;
      else cell+=c;
    }else if(c==='"'){
      if(cell.length)throw new Error('CSV com aspas malformadas.');
      quoted=true;
    }else if(c===','){fields.push(cell);cell='';}
    else if(c==='\r'||c==='\n'){
      push();
      if(c==='\r'&&text[i+1]==='\n')i++;
    }else cell+=c;
  }
  if(quoted)throw new Error('CSV com aspas não encerradas.');
  if(cell.length||fields.length)push();
  if(!rows.length)throw new Error('Arquivo CSV vazio.');
  const headers=rows.shift();
  if(headers.length!==CSV_COLUMNS.length||
      CSV_COLUMNS.some((column,index)=>headers[index]!==column)){
    throw new Error('Cabeçalhos diferentes do arquivo preparado para a Clínica AnaCris.');
  }
  if(rows.length>3000)throw new Error('CSV com mais de 3.000 registros. Divida o arquivo em lotes.');
  return rows.map((values,index)=>{
    if(values.length!==headers.length)throw new Error('Número de campos diferente na linha '+(index+2)+'.');
    const entry={};
    for(let j=0;j<headers.length;j++){
      const key=headers[j],raw=values[j].trim();
      if(raw===''){entry[key]=null;continue;}
      if(BOOLEAN_FIELDS.has(key)){
        if(raw!=='true'&&raw!=='false')throw new Error('Valor booleano inválido na linha '+(index+2)+'.');
        entry[key]=raw==='true';
      }else if(INTEGER_FIELDS.has(key)){
        if(!/^\d+$/.test(raw))throw new Error('Número inválido na linha '+(index+2)+'.');
        entry[key]=Number(raw);
      }else if(DATE_FIELDS.has(key)){
        if(!/^\d{4}-\d{2}-\d{2}$/.test(raw))throw new Error('Data inválida na linha '+(index+2)+'.');
        entry[key]=raw;
      }else entry[key]=raw;
    }
    if(!entry.name||entry.active===null||
       !entry.import_source_sha256||!entry.import_source_filename||!entry.import_source_row){
      throw new Error('Identificação incompleta na linha '+(index+2)+'.');
    }
    return entry;
  });
}
export function validatePatientCsv(text){
  const records=parseCsv(text);
  if(!records.length)throw new Error('Não há pacientes no arquivo.');
  const hash=records[0].import_source_sha256;
  const filename=records[0].import_source_filename;
  if(!/^[a-f0-9]{64}$/.test(hash))throw new Error('Identificador da origem inválido.');
  if(records.some(row=>row.import_source_sha256!==hash||row.import_source_filename!==filename)){
    throw new Error('O arquivo mistura planilhas diferentes.');
  }
  const lines=new Set(records.map(row=>row.import_source_row));
  if(lines.size!==records.length)throw new Error('O CSV tem números de linha de origem repetidos.');
  return {records,hash,filename};
}
export async function importPatientCsv(supabase,records,hash,onProgress=()=>{}){
  const {data:existing,error:readError}=await supabase.from('patients')
    .select('import_source_row').eq('import_source_sha256',hash).limit(3000);
  if(readError)throw new Error('Não foi possível verificar registros já importados: '+readError.message);
  const have=new Set((existing||[]).map(r=>r.import_source_row));
  const pending=records.filter(row=>!have.has(row.import_source_row));
  if(!pending.length)return {inserted:0,skipped:records.length};
  let inserted=0;
  for(let i=0;i<pending.length;i+=20){
    const batch=pending.slice(i,i+20);
    const {error}=await supabase.from('patients').insert(batch);
    if(error)throw new Error('Importação interrompida após '+inserted+' linhas. '+error.message+
      ' Reabra este arquivo para continuar sem duplicar as linhas já gravadas.');
    inserted+=batch.length;
    onProgress(inserted,pending.length);
  }
  return {inserted,skipped:have.size};
}
export function openPatientImport({supabase,refresh}){
  const overlay=textNode('div','',{class:'overlay'});
  const modal=textNode('section','',{class:'modal',role:'dialog','aria-modal':'true','aria-label':'Importar pacientes'});
  const heading=textNode('h2','Importar pacientes do CSV');
  const explanation=textNode('p','Envie o CSV de pacientes preparado para o Supabase. O arquivo não é enviado ao GitHub. Nomes repetidos são preservados; a origem de cada linha impede importação duplicada.');
  const caution=textNode('p','Confira o arquivo antes de importar. O sistema preservará cadastros existentes e não gerará atendimentos nem cobranças.',{class:'muted'});
  const label=textNode('label','Arquivo CSV (.csv)');
  const input=document.createElement('input');
  input.type='file';input.accept='.csv,text/csv';input.className='input';
  const preview=textNode('p','Nenhum arquivo selecionado.',{class:'muted'});
  const status=textNode('p','',{role:'status'});
  const actions=textNode('div','',{class:'actions modal-actions'});
  const close=textNode('button','Cancelar',{type:'button',class:'btn secondary'});
  const submit=textNode('button','Importar pacientes',{type:'button',class:'btn'});
  submit.disabled=true;
  actions.append(close,submit);
  modal.append(heading,explanation,caution,label,input,preview,status,actions);
  overlay.append(modal);document.body.append(overlay);
  let parsed=null,working=false;
  close.onclick=()=>{if(!working)overlay.remove();};
  overlay.addEventListener('click',event=>{if(event.target===overlay&&!working)overlay.remove();});
  input.addEventListener('change',async()=>{
    submit.disabled=true;parsed=null;status.textContent='';
    const file=input.files?.[0];if(!file)return;
    try{
      if(file.size>3*1024*1024)throw new Error('Arquivo maior que 3 MB.');
      parsed=validatePatientCsv(await file.text());
      const all=parsed.records;
      preview.textContent=all.length+' linhas · '+all.filter(r=>r.active).length+' ativos · '+
        all.filter(r=>r.active===false).length+' inativos · '+
        all.filter(r=>r.possible_duplicate_name).length+' com possível repetição. Todos serão mantidos.';
      submit.disabled=false;
    }catch(e){preview.textContent='Arquivo inválido: '+e.message;}
  });
  submit.onclick=async()=>{
    if(!parsed||working)return;
    if(!confirm('Importar '+parsed.records.length+' linhas no banco da clínica? As que já estiverem importadas serão ignoradas.'))return;
    working=true;submit.disabled=true;close.disabled=true;input.disabled=true;
    status.textContent='Conferindo registros já existentes…';
    try{
      const result=await importPatientCsv(supabase,parsed.records,parsed.hash,(inserted,total)=>{
        status.textContent='Gravadas '+inserted+' de '+total+' linhas novas…';
      });
      status.textContent='Importação concluída: '+result.inserted+' novos registros. Linhas já existentes foram preservadas.';
      close.textContent='Fechar';close.disabled=false;working=false;
      await refresh();
    }catch(e){
      status.textContent=e.message;
      status.className='notice bad';
      submit.disabled=false;input.disabled=false;close.disabled=false;working=false;
    }
  };
}
