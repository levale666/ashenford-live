import{t as localize}from'./language/index.mjs';
export function createDiagnostics(limit=50){
 let serial=0;const errors=[];
 return{errors,record(operation,error,context={}){
  const entry={id:'E'+String(++serial).padStart(4,'0'),at:new Date().toISOString(),operation,name:String(error?.name||'Error'),message:String(error?.message||error||localize("diagnostics.unknown-error")).slice(0,1500),stack:String(error?.stack||'').slice(0,4000),storageCauses:error?.storageCauses,...context};
  errors.push(entry);if(errors.length>limit)errors.splice(0,errors.length-limit);return entry;
 }};
}
