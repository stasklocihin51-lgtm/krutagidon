// Сборка для GitHub Pages: npx vite build --config github/vite.config.mjs  (результат в папке docs)
import {fileURLToPath} from 'node:url'
import {defineConfig} from 'vite'
const at=p=>fileURLToPath(new URL(p,import.meta.url))
export default defineConfig({
 define:{__BUILD__:Date.now()},
 root:at('.'),base:'./',publicDir:at('../public'),
 resolve:{alias:[{find:/^\.\/net$/,replacement:at('../app/p2p.js')}]},
 css:{postcss:{plugins:[]}},
 esbuild:{jsx:'automatic'},oxc:{jsx:{runtime:'automatic'}},
 build:{outDir:at('../docs'),emptyOutDir:true,chunkSizeWarningLimit:2000}
})
