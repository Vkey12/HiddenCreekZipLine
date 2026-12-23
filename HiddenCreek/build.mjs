import {build} from 'esbuild'
await build({entryPoints:['src/main.tsx'],bundle:true,jsx:'automatic',minify:true,legalComments:'inline',outfile:'public/main.js'})
await build({entryPoints:['src/api.ts'],bundle:true,platform:'node',format:'esm',outfile:'server/api.mjs'})
