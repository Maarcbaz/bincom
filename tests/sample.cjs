// Exercise the real sample handlers without browser dependencies.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert');
class Element {
  value=''; children=[];
  append(...items){this.children.push(...items)}
  replaceChildren(...items){this.children=items}
  add(item){if(!this.children.length)this.value=item.value;this.append(item)}
  insertRow(){const e=new Element();this.append(e);return e}
  insertCell(){return this.insertRow()}
  setAttribute(){}
  click(){}
}
const nodes={},files=[];
const context=vm.createContext({
  document:{querySelector:key=>nodes[key]??=new Element(),createElement:()=>new Element()},
  Option:class{constructor(text,value){this.value=value}},TextEncoder,Blob,
  URL:{createObjectURL:file=>files.push(file)},setTimeout:()=>{}
});
for(const name of ['excel','collector','marketing','app'])
  vm.runInContext(fs.readFileSync(__dirname+'/../maplab/'+name+'.js','utf8'),context);
nodes['#demo'].onclick();
for(const [goal,count] of Object.entries({web:7,visibility:1,reputation:0,partner:2,all:7})){
  nodes['#goal'].value=goal;
  nodes['#goal'].onchange();
  assert.equal(nodes['#matches'].children.length,count);
}
nodes['#type'].value='cafe';
nodes['#type'].onchange();
assert.equal(nodes['#matches'].children.length,3);
nodes['#exportList'].onclick();
nodes['#save'].onclick();
nodes['#clean'].onclick();
nodes['#save'].onclick();
nodes['#contact'].checked=true;
nodes['#contact'].onchange();
assert(nodes['#exportList'].disabled);
nodes['#clear'].onclick();
assert.equal(nodes['#matches'].children.length,0);
if(process.argv[2])files.forEach(async(f,i)=>fs.writeFileSync(process.argv[2]+'/'+i+'.xlsx', Buffer.from(await f.arrayBuffer())));
console.log('Sample checks passed');
