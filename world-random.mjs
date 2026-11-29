const UINT32_RANGE=2**32;
const uint32=n=>Number.isInteger(n)&&n>=0&&n<UINT32_RANGE;
const rotate=(n,bits)=>(n<<bits)|(n>>>(32-bits));

export function validRandomState(value){
 const words=value?.words;
 return Array.isArray(words)&&words.every(uint32)&&
  (value.kind==='fixture'?words.length===1:value.kind==='world'&&words.length===4&&words.some(Boolean));
}

export function worldRandom(seed){
 const saved=validRandomState(seed)?seed:null;
 const kind=saved?.kind??(typeof seed==='number'?'fixture':'world');
 let words;
 if(saved)words=Uint32Array.from(saved.words);
 else if(kind==='fixture')words=Uint32Array.of(seed);
 else{
  words=new Uint32Array(4);
  do{globalThis.crypto.getRandomValues(words);}while(!words.some(Boolean));
 }
 const draw=kind==='fixture'?()=>{
  words[0]=Math.imul(words[0],1664525)+1013904223;
  return words[0]/UINT32_RANGE;
 }:()=>{
  const result=Math.imul(rotate(Math.imul(words[1],5),7),9)>>>0;
  const step=words[1]<<9;
  words[2]^=words[0];words[3]^=words[1];words[1]^=words[2];words[0]^=words[3];
  words[2]^=step;words[3]=rotate(words[3],11);
  return result/UINT32_RANGE;
 };
 draw.snapshot=()=>({kind,words:Array.from(words)});
 return draw;
}
