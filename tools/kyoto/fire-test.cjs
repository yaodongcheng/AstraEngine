const path=require('node:path'),assert=require('node:assert/strict')
const consumer=require('node:module').createRequire(path.resolve(process.env.ASTRA_CONSUMER||'D:/AstraProjects/Taikou3d','package.json'))
assert.equal(consumer('./node_modules/@astra/engine/package.json').version,'0.27.0')
const api=module.exports={...consumer('@astra/engine/elements'),...consumer('@astra/engine/fire'),...consumer('@astra/engine/navigation'),...consumer('@astra/engine/fx')}
assert.equal(typeof api.createFireWorld,'function')
if(require.main===module)require('./audit.cjs')
