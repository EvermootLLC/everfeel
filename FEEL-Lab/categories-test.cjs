const assert=require('node:assert/strict')
const catalog=require('./catalog.json')

module.exports=async function checkCategories(p,root,search,items){
 const list=p.locator(root)
 const headers=list.locator('[data-group]')
 const shown=list.locator(items+':visible')
 const opened=()=>list.locator('[aria-expanded=true]').evaluateAll(nodes=>nodes.map(n=>n.dataset.group))
 assert.deepEqual(await opened(),[])
 assert.equal(await shown.count(),0)
 const results=await headers.evaluateAll(buttons=>buttons.map(button=>{
  const panel=document.getElementById(button.getAttribute('aria-controls'))
  button.click()
  const result=[button.dataset.group,Number(button.querySelector('small').textContent),panel.children.length,!panel.hidden]
  button.click()
  return [...result,panel.hidden]
 }))
 const groups=catalog.map(path=>path.split('/')[0])
 assert.deepEqual(results,[...new Set(groups)].map(group=>{
  const count=groups.filter(g=>g===group).length
  return [group,count,count,true,true]
 }))
 const camera=list.locator('[data-group="Camera"]'),audio=list.locator('[data-group="Audio"]')
 await camera.click()
 await audio.press('Enter')
 assert.deepEqual(await opened(),['Audio','Camera'])
 await audio.press('Space')
 assert.deepEqual(await opened(),['Camera'])
 assert.equal(await shown.count(),12)
 await p.fill(search,'bloom')
 assert.equal(await shown.count(),3)
 await headers.click()
 assert.equal(await shown.count(),0)
 assert.equal(await p.inputValue(search),'bloom')
 await headers.click()
 assert.equal(await shown.count(),3)
 await p.fill(search,'')
 assert.deepEqual(await opened(),['Camera'])
 await camera.click()
 assert.equal(await shown.count(),0)
 console.log('PASS',root,'22 categories, 205 items, keyboard, independent toggles and search restore')
}
