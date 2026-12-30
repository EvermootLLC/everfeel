// Each client installs one everfeel folder. Only Codex needs its agents metadata.
export const clients={
 Codex:{host:'Codex',folder:'.agents/skills/',command:'$everfeel'},
 Claude:{host:'Claude Code',folder:'.claude/skills/',command:'/everfeel'},
 Grok:{host:'Grok Bot',folder:'.grok/skills/',command:'Use EverFeel.'}
}
export function clientSkillFiles(client,files){
 const entries={}
 for(const [name,text] of Object.entries(files)){
  if(!name.startsWith('everfeel/'))continue
  if(client!=='Codex'&&name.startsWith('everfeel/agents/'))continue
  entries[name.slice('everfeel/'.length)]=text
 }
 return entries
}

export function skillFiles(templates,kit){
 const files={...templates}
 for(const name of ['author.mjs','catalog.mjs','game-profile.mjs','cli.mjs','runtime.mjs','standalone.js','game-profile.json','current.everfeel.json']){
  files['everfeel/assets/kit/'+name]=kit[name]
 }
 return files
}
