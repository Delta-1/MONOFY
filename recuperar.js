const statusLine=document.getElementById('estado');
const resultList=document.getElementById('lista');
const request=indexedDB.open('monofy-academic');
request.onupgradeneeded=()=>request.transaction.abort();
request.onerror=()=>statusLine.textContent='Nenhum trabalho desse editor foi encontrado neste navegador.';
request.onsuccess=()=>{
 const db=request.result;
 if(!db.objectStoreNames.contains('projects')){db.close();statusLine.textContent='Nenhum trabalho encontrado.';return;}
 const query=db.transaction('projects','readonly').objectStore('projects').getAll();
 query.onerror=()=>{db.close();statusLine.textContent='Não foi possível acessar os trabalhos locais.';};
 query.onsuccess=()=>{
   db.close(); statusLine.textContent=query.result.length?query.result.length+' trabalho(s) encontrado(s).':'Nenhum trabalho encontrado.';
   for(const project of query.result){
     const row=document.createElement('li'), btn=document.createElement('button');
     row.append(document.createTextNode(String(project.title||'Trabalho')+' ')); btn.textContent='Baixar backup';
     btn.onclick=()=>{
       const packed=structuredClone(project);
       for(const s of packed.sources||[])if(s.data instanceof ArrayBuffer){let binary='';const a=new Uint8Array(s.data);for(let i=0;i<a.length;i+=32768)binary+=String.fromCharCode(...a.subarray(i,i+32768));s.data={base64:btoa(binary)};}
       const a=document.createElement('a');const uri=URL.createObjectURL(new Blob([JSON.stringify({format:'monofy-academic',version:1,project:packed})],{type:'application/json'}));
       a.download=String(project.title||'Trabalho').replace(/[\\/:*?"<>|]/g,'_')+'.monofy.json';a.href=uri;a.click();setTimeout(()=>URL.revokeObjectURL(uri),30000);
     };
     row.append(btn);resultList.append(row);
   }
 };
};
