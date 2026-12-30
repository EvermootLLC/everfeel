// Use the same module resolution for the offline pages, test fixtures and runtime.
const fs=require('node:fs'),path=require('node:path')
const esbuild=require('esbuild')
const modules=path.dirname(path.dirname(path.dirname(require.resolve('three'))))
const pins=require('./package.json').devDependencies
if(esbuild.version!==pins.esbuild||require(path.join(modules,'three','package.json')).version!==pins.three){
 throw Error('Install the pinned dependencies from FEEL-Lab/pnpm-lock.yaml before building.')
}
const license=fs.readFileSync(path.join(modules,'three','LICENSE'),'utf8')
module.exports={modules,esbuild,license}
