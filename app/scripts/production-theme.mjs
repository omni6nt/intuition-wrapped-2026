const commonShader=/\.55\+\.45\*cos\(6\.28318\*\(([a-zA-Z]+)\+vec3\(0\.,\.67,\.33\)\)\)/g;
const violet='vec3(.412,.282,1.)',lavender='vec3(.651,.608,1.)',blue='vec3(.255,.529,1.)';
export function patchCosmic(scripts){
 for(const i of [1,4,6,7,10,11,12,13]){
  scripts[i]=scripts[i]
   .replace(/const palettes=\[\[[^;]*?(?=;)/g,block=>{
     const from=block.indexOf('],[[');
     if(block.includes('[[0x'))return 'const palettes=Array.from({length:4},()=>[0x6948ff,0xa69bff,0x4187ff]).map(p=>p.map(c=>new T.Color(c)))';
     if(block.includes("[['6948FF'"))return block.replace(/\[\['6948FF'[^)]*?\]\]/, "Array.from({length:4},()=>['6948FF','A69BFF','4187FF'])");
     if(block.includes('[[[105,72,255]'))return 'const palettes=Array.from({length:4},()=>[[105,72,255],[166,155,255],[65,135,255]])'+(block.includes('T.Vector3')?'.map(p=>p.map(c=>new T.Vector3(...c.map(v=>v/255))))':'');
     return block;
   })
   .replace(commonShader,(_,h)=>`mix(${violet},${blue},${h})`)
   .replace(/vec3\(\.55,\.45,1\.\)/g,lavender)
   .replace(/(col\s*=\s*mix\(col,)warm,/g,`$1${lavender},`);
 }
 return scripts;
}
