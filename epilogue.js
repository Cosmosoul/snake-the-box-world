// Story interlude before the staff roll. Keep the original text in reading order.
const Ouroboros=(()=>{
 const zh=[
 '《最后的衔尾蛇》',
 '在诸神尚未离去的年代，世界并非由土地与海洋构成，而是由一百枚永恒之石维系。',
 '掌管空间的古神以这些石头筑起山川、城邦与星空，又创造了一条能够穿行于万物之间的蛇，命它守护世界的秩序。\n那便是你。',
 '然而，凡人的国王并不满足于诸神赐予的疆土。他召集世间最伟大的术士，企图夺取空间的权柄，建立一个永无边界、永不衰亡的帝国。',
 '仪式失败了。',
 '大地四分五裂，城邦坠入虚空，太阳从天空消失。曾经辽阔的世界被折叠成无数彼此隔绝的方寸之地。',
 '为了阻止灾难继续蔓延，古神耗尽最后的神力，将破碎的世界封入一座巨大的牢笼，并以四道神印锁住了它的核心。',
 '而你，在漫长的沉睡中失去了神力与记忆，变成了一条再普通不过的小蛇。',
 '千年过去，诸神的名字早已无人记得，国王的帝国也只剩下尘埃。\n但古老的誓约从未失效。',
 '如今，一百枚永恒之石终于重新聚首。失落的疆土得以重合，熄灭的星辰重新亮起，久违的晨曦再一次照耀大地。',
 '你本可以取回神明的权柄，成为新世界唯一的主宰。\n但你没有这样做。',
 '你将永恒之石归还给了世界，把自由留给了尚未诞生的生命。',
 '从此，山川不再属于诸神，天空不再属于国王，世界也不再需要一位永恒的守护者。',
 '至于你——',
 '你只是一条终于可以自由旅行的蛇。',
 '而这一次，世界没有边界。',
 '—— 全篇完 ——'
 ]
 const en=[
 'The Last Ouroboros',
 'Before the gods departed, the world was held together by a hundred Stones of Eternity, older than land or sea.',
 'From them the god of space built mountains, cities and stars. To guard the order of creation, the god made a serpent who could pass between all things.\nThat serpent was you.',
 'A mortal king coveted more land than the gods had given him. He summoned the greatest sorcerers to seize dominion over space, to make an empire without end or border.',
 'The ritual failed.',
 'The earth split apart. Cities tumbled into the void and the sun vanished. A vast world folded into countless tiny places, each cut off from the next.',
 'With the last of divine power, the god of space confined the broken world in an immense cage. Four seals bound its heart.',
 'You slept until even your memories and powers slipped away. You awoke an ordinary little snake.',
 'A thousand years passed. The names of the gods faded. The empire crumbled to dust.\nThe old oath still held.',
 'At last, all one hundred stones have come together. Lost lands meet. The stars kindle again. For the first time in ages, dawn touches the earth.',
 'You could have reclaimed divine power and ruled this new world alone.\nYou chose otherwise.',
 'You gave the stones back to the world and left freedom to the lives still to come.',
 'The mountains belong to no god. The sky belongs to no king. The world has no more need of an eternal guardian.',
 'And you?',
 'You are a snake, free at last to travel.',
 'This time the world has no borders.',
 'The End'
 ]
 const lengths=[4,7,10,10,3,8,9,7,8,9,7,6,8,3,5,5,5]
 const end=lengths.reduce((a,b)=>a+b,0)
 function title(lang){return ['远行的起点','遠行的起點','A New Horizon','旅立ち','새로운 여정','Un nouvel horizon','Un nuevo horizonte','Ein neuer Horizont','Um novo horizonte','Un nuovo orizzonte','Новый горизонт','Yeni bir ufuk','Nowy horyzont'][Languages.codes.indexOf(lang)]||'A New Horizon'}
 function scene(g,t,w,h,still){
  let n=0,u=t
  while(n<lengths.length-1&&u>=lengths[n])u-=lengths[n++]
  const {star,smooth,rect}=Relics,zhMode=Languages.code.startsWith('zh'),s=(zhMode?zh:en)[n]
  const scale=Math.min(w/480,h/300),W=w/scale,H=h/scale
  g.save();g.setTransform(scale,0,0,scale,w/2,h/2)
  rect(g,-W/2,-H/2,W,H,'#0e0c17')
  g.globalAlpha=smooth(u/.7)*smooth((lengths[n]-u)/.65)
  const big=n===0||n===16,sz=big?21:zhMode?14:12
  g.font=sz+'px '+getComputedStyle(document.body).fontFamily;g.textAlign='center';g.textBaseline='middle'
  const lines=[]
  for(const part of s.split('\n')){
   let line=''
   for(const word of zhMode?[...part]:part.split(' ')){
    const v=line+(!zhMode&&line?' ':'')+word
    if(g.measureText(v).width>404&&!/^[。，、。]/.test(word)){lines.push(line);line=word}else line=v
   }
   lines.push(line)
  }
  lines.forEach((l,i)=>{g.fillStyle=big?'#ffda8a':'#fff1cd';g.fillText(l,0,(i-(lines.length-1)/2)*19,416)})
  g.globalAlpha=1-smooth(t/1.2)*smooth((end-t)/1.6)
  rect(g,-W/2,-H/2,W,H,'#030412')
  g.restore()
 }
 return {end,title,scene}
})()
