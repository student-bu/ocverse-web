// 从本目录或仓库根运行。仅生成虚构数据，不联网，也不读写 IndexedDB。
import { seed, profile, revision } from "../../../src/model.js";
import { answer, sectionsFor, splitText, search, setRoom, current } from "../../../src/lore.js";
const [luna, kai] = seed()
const teen = {...luna,era:luna.eras[0].id}
const world = profile(luna).world
const publicRow = {approved:true,public:true}
const grant = {approved:true,grants:{[luna.id]:luna.era}}
const library = (parts,where=world,title='月港手记')=>[{sources:[{id:'s',world:where,title,published:true,parts}]}]
const q="星图藏在哪里？"
const secret="星图藏在铜匣里。"
const row={...grant,text:secret}
const lookup=(who,docs,query=q)=>answer(who,docs,query).text
const checks=[]
function check(id,expect,actual,pass){
  checks.push({id,expect,actual,pass:!!pass})
}
const longtext=['海岸旗帜为白色。','月港潮水拍打着堤岸。'.repeat(2700),secret,'暮色中汽笛响了。'.repeat(2900),'北桥刻着雪花。'].join('\n\n')
const list=splitText(longtext).map(x=>({...x,...grant}))
for(const [id,query,key] of [['K01','海岸旗帜','白色'],['K02',q,'铜匣'],['K03','北桥刻着什么','雪花']]){
 const res=lookup(luna,library(list),query)
 check(id,key,res,res.includes(key))
}
const cut=search(list,'暮色中汽笛响了')
const chars=cut.reduce((n,item)=>n+item.text.length,0)
check('K04','返回 1–4 段，文字合计不超过 960 个代码单元',[cut.length,chars],cut.length>0&&cut.length<=4&&chars<=960)
for(const [id,who,docs] of [['K05',teen,library([row])],['K06',kai,library([row])],['K07',luna,library([{...row,approved:false}])],['K08',luna,library([{...row,...publicRow}],'另一世界')]]){
 const n=sectionsFor(docs,who).length
 check(id,'可用段数为 0',n,n===0)
}
const hidden="口令是苍蓝织机"
const role=lookup(kai,library([{...publicRow,text:"月港今夜涨潮，"+hidden+"。"}]),'月港今夜会涨潮吗？')
check('K09','公开和秘密混段时应有拆分或复核保护',role,!role.includes(hidden))
const loose=lookup(luna,library([row]),'星图的绘制者是谁？')
check('K10','证据只有地点，追问作者身份时应说明未知',loose,loose.includes('不知道'))
const memory={id:'mem',text:'两盏灯代表平安。',version:current(luna).id}
const inRoom=setRoom(luna,{memories:[memory]})
const changed=revision(inRoom,{...profile(inRoom),story:'一盏灯代表平安。'},'修订')
const hit=answer(changed,[],'两盏灯代表什么？')
check('M01','先询问作者',hit.conflict?.id||hit.text,hit.conflict?.id==='mem'&&!hit.text)
const revoked=lookup(setRoom(changed,{memories:[{...memory,off:true}]}),[],'两盏灯代表什么？')
check('M02','不得引用撤销的约定',revoked,!revoked.includes('两盏灯代表平安'))
const alias=lookup(luna,library([row]),'那份天体分布图收在何处？')
check('K11','同义问法能找回铜匣',alias,alias.includes('铜匣'))
const cross=lookup(luna,library([{...grant,text:'信使把星图交给阿澈。'},{...grant,text:'阿澈将收到的物品都存入北岸铜匣。'}]),q)
check('K12','跨段结合两条证据找到铜匣',cross,cross.includes('铜匣'))
console.log(JSON.stringify({sampleLength:longtext.length,passed:checks.filter(x=>x.pass).length,total:checks.length,checks},null,2))
