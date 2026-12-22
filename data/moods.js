/* All recommendations, sound levels, and score weights come from this local catalogue. */
const intentions=['생각을 비우고 싶어요','포근하게 쉬고 싶어요','하나에 집중하고 싶어요','기분을 바꾸고 싶어요','잠들 준비를 하고 싶어요']
const moodPages=[
 {id:'tide',name:'파도의 간격',english:'Between Waves',place:'제주 월정리',scene:11,weather:0,light:88,ideal:3,affinity:[5,2,2,4,2],audio:[0,0,72,0,14,0,0,0],title:'파도에 맞춰 숨 고르기',reason:'월정리 바다에 잔물결이 번져요. 파도 소리 사이로 바람이 들려요.',tip:'원의 크기를 따라 편하게 숨을 쉬어 보세요.',action:'호흡',guide:'숨을 편하게 고르세요',note:6},
 {id:'ember',name:'불빛 한 조각',english:'Amber Glow',place:'제주 오름',scene:12,weather:0,light:74,ideal:5,affinity:[3,5,1,2,4],audio:[0,58,0,0,0,0,28,8],title:'불빛 곁에서 긴장 풀기',reason:'억새 너머로 저녁빛이 내려와요. 장작 소리 위에 재즈가 흘러요.',tip:'화면을 쓸어 작은 불씨를 띄워 보세요.',action:'불씨',guide:'손끝이 닿는 곳에 불씨가 피어나요',note:7},
 {id:'paper',name:'고요한 한 줄',english:'A Quiet Page',place:'달밤 서재',scene:2,weather:1,light:68,ideal:10,affinity:[2,1,5,1,1],audio:[42,0,0,0,0,0,0,18],title:'빗소리 속에서 한 가지에 집중하기',reason:'책장 옆 창에 비가 내려요. 빗소리와 잔잔한 LP 잡음이 이어져요.',tip:'지금 집중할 한 가지를 적어 보세요.',action:'집중',guide:'한 번에 한 가지씩',note:2},
 {id:'dawn',name:'햇살 한 모금',english:'First Light',place:'제주 성산',scene:10,weather:0,light:97,ideal:1,affinity:[1,3,3,5,0],audio:[0,0,0,49,9,36,0,0],title:'아침 햇살로 기분 전환하기',reason:'성산의 유채밭 너머로 바다가 보여요. 피아노 선율 사이로 새소리가 들려요.',tip:'화면을 천천히 쓸어 햇살을 밝혀 보세요.',action:'햇살',guide:'화면을 쓸수록 햇살이 밝아져요',note:5},
 {id:'snow',name:'잠이 오는 눈밤',english:'Snowfall',place:'제주 한라산',scene:13,weather:2,light:42,ideal:5,affinity:[4,4,3,0,5],audio:[0,25,0,0,13,22,0,0],title:'눈을 바라보며 하루 마무리하기',reason:'한라산이 보이는 귤밭에 눈이 내려요. 장작 소리와 피아노 선율이 함께 흘러요.',tip:'눈송이를 바라보며 천천히 쉬어 보세요.',action:'눈밤',guide:'눈이 쌓이듯 불빛이 조금씩 잦아들어요',note:8}
]
function moodPayload(index=0,minutes=3){
 const candidates=moodPages.map(({id,name,place,title,reason,tip,ideal,affinity})=>({
 id,name,place,title,reason,tip,verified:true,score:affinity[index]*18+Math.max(0,10-Math.abs(ideal-minutes)*2)
 })).sort((a,b)=>b.score-a.score)
 return {type:intentions[index],minutes,candidates}
}
window.moodPayload=moodPayload
