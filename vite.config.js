import {defineConfig} from 'vite';

// Bundle only the local coastlines, generated from the installed atlas.
export default defineConfig({
  resolve:{dedupe:['three']},
  plugins:[{
    name:'regional-atlas',
    resolveId(id){ if(id==='virtual:coast') return '\0virtual:coast'; },
    async load(id){
      if(id!=='\0virtual:coast') return;
      const {coast}=await import('./scripts/coast.mjs');
      return 'export default '+coast;
    }
  }]
});
