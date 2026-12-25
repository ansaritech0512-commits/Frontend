/* =========================================================
   AAWAZ KE LINK — yahan apni sound badlo
   Quotes ke andar mp3/wav/ogg ka direct link ya file ka naam
   likho (jaise "jump.mp3", file index.html ke saath rakho).
   Khali "" chhodoge to sirf chhoti si beep bajegi.
   Link ki aawaz ek baar load hokar browser mein save ho jaati hai.
   File badlo par link wahi ho, to link ke aage ?v=2 laga do.
   ========================================================= */
const SOUNDS={
  start:    "https://www.myinstants.com/media/sounds/kyu-re-madarchod-cid.mp3",  // game shuru
  jump:     "https://www.myinstants.com/media/sounds/lwda-pakad.mp3",  // kood
  trap:    "https://www.myinstants.com/media/sounds/laude-lag-gaye.mp3",  // wheel aane par
  death:    "https://www.myinstants.com/media/sounds/ma-ka-bhosda-aag.mp3",  // MARNE PAR yahi bajegi
  crack:    "https://www.myinstants.com/media/sounds/lund-pakad-ke-tarazu-ki-tarah-cid.mp3",  // platform tootne par
  door:     "https://www.myinstants.com/media/sounds/maa-chud-gai.mp3",  // darwaza bhaagne par
  win:      "",  // level paar
  finalWin: "",  // poora game jeetne par
  music:    "lahnga.mp3"   // background music (loop)
};
const VOLUME=1;  // 0 se 1 tak

/* =========================================================
   SERVER SETTING
   ========================================================= */
const API=location.host==='mustak-production.up.railway.app'||location.port==='3000'
  ?'':'https://mustak-production.up.railway.app';
const MAIN_SITE='../index.html'; // jahan login / Pro page hai
const REQUIRE_PRO=true;          // false = har logged-in user khel sakta hai


/* ===== GAME CORE: levels + physics (y neeche ki taraf) ===== */
const W=16,H=18,DT=1/60,GRAV=40,SPEED=6,JUMP=14,PW=.6,PH=.85;
const LEVELS=[
{name:"Pehla Dhokha",start:[1.5,13],door:[13.8,13],
 solids:[[0,0,16,1],[0,13,7,5],[9,13,7,5]],dashes:[],spikes:[],
 traps:[
  {box:[3.8,9,1,4],saws:[{x:17,y:12.35,vx:-7,r:.65}]},
  {box:[10,9,.8,4],saws:[{x:12.3,y:-1,vy:13,r:.8,floor:13,roll:-6}]}]},
{name:"Tooti Seedhiyan",start:[1,15],door:[14,4.4],
 solids:[[0,15,4,3],[9,4.4,7,1]],
 dashes:[[5,13.2,2,0],[8.5,11.4,2,1],[12,9.8,3,0],[8,8,2,1],[4,6.4,2,0]],spikes:[],
 traps:[
  {box:[5,10.5,2,2.7],saws:[{x:17,y:12.6,vx:-8,r:.55}]},
  {box:[12,7,1.5,2.8],saws:[{x:-1,y:9.2,vx:10,r:.55}]},
  {box:[4,3.5,1.5,2.9],delay:.15,saws:[{x:4.8,y:19,vy:-13,r:.7}]},
  {box:[10.5,1,.8,3.4],saws:[{x:17,y:3.8,vx:-6.5,r:.6}]}]},
{name:"Maut Ka Dabba",start:[1.6,9],door:[10.3,15],
 solids:[[5,4,9,1.4],[12,5.4,2,9.6],[1,9,2,9],[3,11,2,7],[5,13,2,5],[7,15,9,3]],
 dashes:[[3.2,7.4,1.6,1],[.4,5.7,1.8,0]],spikes:[[14,15,2]],
 traps:[
  {box:[5,9,1,4],saws:[{x:5.6,y:4.2,vy:9,r:.6,floor:13,roll:-4}]},
  {box:[8,11,.6,4],saws:[{x:11.6,y:14.4,vx:-5.5,r:.6}]},
  {box:[3,3,1.6,4.4],saws:[{x:-1,y:6.8,vx:8,r:.55}]},
  {box:[7,1,.8,3],saws:[{x:17,y:3.45,vx:-7,r:.55}]},
  {box:[9.6,1,.6,3],delay:.1,saws:[{x:10.8,y:-1.5,vy:12,r:.6}]}],
 runaway:{box:[9,5.4,1,9.6],to:[12,4]}},
{"name":"Peeche Dekho","start":[1.2,13],"door":[13.9,13],"solids":[[0,13,3.45,5],[4.84,13,2.65,5],[8.96,13,7.04,5]],"dashes":[],"spikes":[],"traps":[{"box":[3.03,7,0.7,6],"saws":[{"x":5.699999999999999,"y":-1,"vy":15.75,"r":0.59,"floor":13,"roll":5.03}]},{"box":[6.54,7,0.7,6],"saws":[{"x":8.39,"y":-1,"vy":17.11,"r":0.51,"floor":13,"roll":-7.72}]},{"box":[9.75,7,0.7,6],"saws":[{"x":-1,"y":12.41,"vx":9,"r":0.59}]}]},
{"name":"Uchhalta Chakkar","start":[14.8,13],"door":[0.7,13],"solids":[[11.64,13,4.36,5],[7,13,2.8,5],[0,13,5.13,5],[0,0,16,1]],"dashes":[],"spikes":[],"traps":[{"box":[12.33,7,0.7,6],"saws":[{"x":-1,"y":9.39,"vx":6.07,"r":0.52,"floor":13,"g":35,"b":12.4}]},{"box":[9.01,7,0.7,6],"saws":[{"x":-1,"y":12.3,"vx":7.3,"r":0.7}]},{"box":[5.03,7,0.7,6],"saws":[{"x":3,"y":-1,"vy":14.78,"r":0.66,"floor":13,"roll":4.09}]}]},
{"name":"Patli Gali","start":[1.2,13],"door":[13.9,13],"solids":[[0,13,3.35,5],[4.7,13,11.3,5],[0,0,16,2]],"dashes":[],"spikes":[],"traps":[{"box":[2.91,7,0.7,6],"saws":[{"x":17,"y":8.47,"vx":-5.45,"r":0.64,"floor":13,"g":35,"b":12.75}]},{"box":[8.26,7,0.7,6],"saws":[{"x":10.14,"y":-1,"vy":15.51,"r":0.55,"floor":13,"roll":5.92}]}]},
{"name":"Gaddha Hi Gaddha","start":[14.8,13],"door":[0.7,13],"solids":[[12.21,13,3.79,5],[8.61,13,1.7,5],[0,13,7.2,5],[0,0,16,6]],"dashes":[],"spikes":[],"traps":[{"box":[12.58,7,0.7,6],"saws":[{"x":11.08,"y":-1,"vy":17.55,"r":0.63,"floor":13,"roll":5}]},{"box":[9.99,7,0.7,6],"saws":[{"x":-1,"y":9.51,"vx":5.42,"r":0.54,"floor":13,"g":35,"b":12.28}]},{"box":[8.45,7,0.7,6],"saws":[{"x":7.47,"y":-1,"vy":12.23,"r":0.56,"floor":13,"roll":7.5}],"every":1.73},{"box":[6.32,7,0.7,6],"saws":[{"x":-1,"y":12.3,"vx":10.07,"r":0.7}]},{"box":[3.66,7,0.7,6],"saws":[{"x":3,"y":-1,"vy":17.6,"r":0.61,"floor":13,"roll":7.39}]}]},
{"name":"Bharosa Mat Karo","start":[15,15],"door":[9.69,6.05],"solids":[[13,15,3,3],[9.23,6.05,2.33,0.9]],"dashes":[[9.05,13.13,2.72,1],[4.81,11.27,2.62,0],[8.92,9.43,2.67,0],[13.12,7.65,2.49,0]],"spikes":[],"traps":[{"box":[14.1,12.6,0.8,2.3],"saws":[{"x":-1,"y":12.63,"vx":9.06,"r":0.46}]},{"box":[10.01,10.73,0.8,2.3],"saws":[{"x":17,"y":10.77,"vx":-8.44,"r":0.52}]},{"box":[9.86,7.03,0.8,2.3],"saws":[{"x":-1,"y":7.15,"vx":7.38,"r":0.51}]}]},
{"name":"Hawa Mahal","start":[1,15],"door":[5.8,6.43],"solids":[[0,15,3,3],[5.15,6.43,2.7,0.9]],"dashes":[[4.75,13.23,2.62,0],[9.11,11.55,2.75,0],[5.96,9.89,2.47,0],[9.16,8.09,2.42,1]],"spikes":[],"traps":[{"box":[5.66,10.83,0.8,2.3],"saws":[{"x":-1,"y":11.05,"vx":8.46,"r":0.52}]},{"box":[10.08,9.15,0.8,2.3],"saws":[{"x":17,"y":9.39,"vx":-7.12,"r":0.52}]}]},
{"name":"Aakhri Raahat","start":[1,15],"door":[11.86,5.85],"solids":[[0,15,3,3],[11.34,5.85,2.43,0.9]],"dashes":[[4.88,13.08,2.31,0],[0.52,11.28,2.53,0],[4.04,9.62,2.42,0],[7.35,7.73,2.21,1]],"spikes":[],"traps":[{"box":[1.1,12.6,0.8,2.3],"saws":[{"x":-1,"y":12.58,"vx":8.99,"r":0.47}]},{"box":[5.63,10.68,0.8,2.3],"saws":[{"x":-1,"y":10.78,"vx":8.02,"r":0.51}]},{"box":[4.85,7.22,0.8,2.3],"saws":[{"x":17,"y":7.23,"vx":-9.08,"r":0.47}]},{"box":[8.05,5.33,0.8,2.3],"saws":[{"x":-1,"y":5.35,"vx":9.49,"r":0.47}]}]},
{"name":"Narak Ka Gate","start":[15,15],"door":[10.3,6.03],"solids":[[13,15,3,3],[9.9,6.03,2.2,0.9]],"dashes":[[9.85,13.27,2.01,1],[6.53,11.49,1.69,1],[10,9.72,1.96,1],[5.82,7.77,1.85,1]],"spikes":[[0,17.9,13]],"traps":[{"box":[14.1,12.6,0.8,2.3],"saws":[{"x":17,"y":12.77,"vx":-9.15,"r":0.49}]},{"box":[11.26,11.27,0.6,1.8],"delay":0.13,"saws":[{"x":10.86,"y":19,"vy":-11.59,"r":0.6}]},{"box":[10.46,10.87,0.8,2.3],"saws":[{"x":-1,"y":10.99,"vx":9.28,"r":0.46}]},{"box":[6.98,9.09,0.8,2.3],"saws":[{"x":-1,"y":9.22,"vx":10.29,"r":0.47}]},{"box":[10.58,7.32,0.8,2.3],"saws":[{"x":17,"y":7.27,"vx":-11.55,"r":0.49}]},{"box":[6.34,5.37,0.8,2.3],"saws":[{"x":-1,"y":5.53,"vx":9.55,"r":0.49}]}]},
{"name":"Koi Raham Nahi","start":[1.2,13],"door":[13.9,13],"solids":[[0,13,4.12,5],[5.45,13,1.89,5],[8.67,13,7.33,5]],"dashes":[],"spikes":[],"traps":[{"box":[3.26,7,0.7,6],"saws":[{"x":-1,"y":12.23,"vx":10.71,"r":0.77}],"every":1.64},{"box":[5.74,7,0.7,6],"saws":[{"x":17,"y":12.28,"vx":-10.72,"r":0.72}]},{"box":[8.18,7,0.7,6],"saws":[{"x":9.66,"y":19,"vy":-12.21,"r":0.66}]},{"box":[10.5,7,0.7,6],"saws":[{"x":-1,"y":12.23,"vx":8.69,"r":0.77}]},{"box":[12.4,7,0.4,6],"delay":0.21,"saws":[{"x":-1,"y":12.45,"vx":8.04,"r":0.55}]}],"runaway":{"box":[13,7,0.5,6],"to":[0.3,13]}},
{"name":"Chakkar Pe Chakkar","start":[1,15],"door":[5.82,5.7],"solids":[[0,15,3,3],[5.42,5.7,2.2,0.9]],"dashes":[[5.05,13.38,2.09,1],[0.98,11.34,1.72,1],[4.69,9.34,1.81,1],[1.08,7.49,1.85,1]],"spikes":[[3,17.9,13]],"traps":[{"box":[5.69,10.98,0.8,2.3],"saws":[{"x":-1,"y":10.84,"vx":11.21,"r":0.48}]},{"box":[1.44,8.94,0.8,2.3],"saws":[{"x":17,"y":8.84,"vx":-10.37,"r":0.49}],"every":2.6},{"box":[4.69,7.34,0.6,1.8],"delay":0.16,"saws":[{"x":5.6,"y":19,"vy":-11.54,"r":0.6}]},{"box":[5.2,6.94,0.8,2.3],"saws":[{"x":-1,"y":6.99,"vx":11.01,"r":0.53}]},{"box":[1.08,5.49,0.6,1.8],"delay":0.12,"saws":[{"x":2,"y":19,"vy":-11.48,"r":0.6}]},{"box":[5.42,3.7,0.6,1.8],"delay":0.29,"saws":[{"x":6.37,"y":19,"vy":-14.54,"r":0.6}]}]},
{"name":"Saans Rok Lo","start":[14.8,13],"door":[0.7,13],"solids":[[12.33,13,3.67,5],[8.25,13,1.53,5],[0,13,6.03,5],[0,0,16,6]],"dashes":[],"spikes":[],"traps":[{"box":[12.47,7,0.7,6],"saws":[{"x":11.25,"y":-1,"vy":19.42,"r":0.77,"floor":13,"roll":9.04}]},{"box":[10.48,7,0.7,6],"saws":[{"x":9.07,"y":19,"vy":-12.77,"r":0.64}]},{"box":[8.23,7,0.7,6],"saws":[{"x":-1,"y":9.31,"vx":7.24,"r":0.61,"floor":13,"g":35,"b":13.41}]},{"box":[6.25,7,0.7,6],"saws":[{"x":-1,"y":12.23,"vx":11,"r":0.77}]},{"box":[4.04,7,0.7,6],"saws":[{"x":-1,"y":12.21,"vx":10.58,"r":0.79}]},{"box":[3.2,7,0.4,6],"delay":0.26,"saws":[{"x":17,"y":12.45,"vx":-9.6,"r":0.55}]}],"runaway":{"box":[2.5,7,0.5,6],"to":[14.3,13]}},
{"name":"Kismat Kharab","start":[15,15],"door":[10.19,5.51],"solids":[[13,15,3,3],[9.79,5.51,2.2,0.9]],"dashes":[[9.7,12.95,2.02,1],[12.6,11.23,1.77,1],[8.34,9.2,1.69,1],[6.13,7.3,1.61,1]],"spikes":[[0,17.9,13]],"traps":[{"box":[14.1,12.6,0.8,2.3],"saws":[{"x":-1,"y":12.45,"vx":9.67,"r":0.46}]},{"box":[10.31,10.55,0.8,2.3],"saws":[{"x":-1,"y":10.73,"vx":10.96,"r":0.51}]},{"box":[13.77,9.23,0.6,1.8],"delay":0.33,"saws":[{"x":13.49,"y":19,"vy":-12.17,"r":0.6}]},{"box":[9.43,7.2,0.6,1.8],"delay":0.14,"saws":[{"x":9.19,"y":19,"vy":-11.1,"r":0.6}]},{"box":[6.54,4.9,0.8,2.3],"saws":[{"x":17,"y":5.01,"vx":-11.14,"r":0.52}],"every":1.65}]},
{"name":"Phone Mat Todna","start":[1.2,13],"door":[13.9,13],"solids":[[0,13,3.73,5],[5.49,13,1.62,5],[9.85,13,6.15,5]],"dashes":[],"spikes":[],"traps":[{"box":[3.1,7,0.7,6],"saws":[{"x":17,"y":12.45,"vx":-10.79,"r":0.55}]},{"box":[4.98,7,0.7,6],"saws":[{"x":7.640000000000001,"y":-1,"vy":14.42,"r":0.59,"floor":13,"roll":6.32}]},{"box":[7.46,7,0.7,6],"saws":[{"x":8.68,"y":19,"vy":-14.78,"r":0.75}]},{"box":[9.12,7,0.7,6],"saws":[{"x":-1,"y":12.42,"vx":8.91,"r":0.58}]},{"box":[11.28,7,0.7,6],"saws":[{"x":17,"y":9.48,"vx":-6.37,"r":0.72,"floor":13,"g":35,"b":14.7}]},{"box":[12.4,7,0.4,6],"delay":0.33,"saws":[{"x":-1,"y":12.45,"vx":8.01,"r":0.55}]}],"runaway":{"box":[13,7,0.5,6],"to":[0.3,13]}},
{"name":"Yamraj Ka Ghar","start":[1,15],"door":[13.14,5.29],"solids":[[0,15,3,3],[12.74,5.29,2.2,0.9]],"dashes":[[4.79,13.13,1.65,1],[8.11,11.34,1.99,1],[4.47,9.25,1.78,1],[8.72,7.17,1.54,0]],"spikes":[[3,17.9,13]],"traps":[{"box":[1.1,12.6,0.8,2.3],"saws":[{"x":-1,"y":12.63,"vx":12.26,"r":0.51}]},{"box":[5.21,10.73,0.8,2.3],"saws":[{"x":17,"y":10.84,"vx":-12.46,"r":0.52}],"every":2.48},{"box":[8.11,9.34,0.6,1.8],"delay":0.35,"saws":[{"x":9.1,"y":19,"vy":-13.89,"r":0.6}]},{"box":[8.7,8.94,0.8,2.3],"saws":[{"x":-1,"y":8.75,"vx":9.83,"r":0.47}]},{"box":[4.96,6.85,0.8,2.3],"saws":[{"x":-1,"y":6.67,"vx":11.55,"r":0.48}]},{"box":[9.09,4.77,0.8,2.3],"saws":[{"x":-1,"y":4.79,"vx":12.05,"r":0.5}],"every":2.18},{"box":[12.74,3.29,0.6,1.8],"delay":0.32,"saws":[{"x":13.46,"y":19,"vy":-12.18,"r":0.6}]}]},
{"name":"Asambhav","start":[14.8,13],"door":[0.7,13],"solids":[[12.17,13,3.83,5],[8.47,13,1.74,5],[0,13,5.85,5],[0,0,16,7]],"dashes":[],"spikes":[],"traps":[{"box":[12.61,7,0.7,6],"saws":[{"x":11.3,"y":19,"vy":-17.97,"r":0.6}]},{"box":[9.9,7,0.7,6],"saws":[{"x":17,"y":12.38,"vx":-9.3,"r":0.62}],"every":2.31},{"box":[7.29,7,0.7,6],"saws":[{"x":-1,"y":12.28,"vx":11.8,"r":0.72}]},{"box":[4.24,7,0.7,6],"saws":[{"x":-1,"y":9.25,"vx":6.64,"r":0.69,"floor":13,"g":35,"b":12.24}]}]},
{"name":"Mat Khelo Bhai","start":[15,15],"door":[2.75,5.79],"solids":[[13,15,3,3],[2.35,5.79,2.2,0.9]],"dashes":[[10.39,13.01,1.59,1],[6.61,11.35,1.65,1],[10.62,9.41,1.44,1],[6.26,7.54,1.85,1]],"spikes":[[0,17.9,13]],"traps":[{"box":[14.1,12.6,0.8,2.3],"saws":[{"x":-1,"y":12.51,"vx":12.47,"r":0.54}],"every":2.17},{"box":[11.38,11.01,0.6,1.8],"delay":0.16,"saws":[{"x":11.19,"y":19,"vy":-11.34,"r":0.6}]},{"box":[10.79,10.61,0.8,2.3],"saws":[{"x":-1,"y":10.85,"vx":12.6,"r":0.48}],"every":2.3},{"box":[7.04,8.95,0.8,2.3],"saws":[{"x":-1,"y":8.91,"vx":11.92,"r":0.46}],"every":2.02},{"box":[11.46,7.41,0.6,1.8],"delay":0.31,"saws":[{"x":11.34,"y":19,"vy":-14.42,"r":0.6}]},{"box":[6.79,5.14,0.8,2.3],"saws":[{"x":17,"y":5.29,"vx":-11.83,"r":0.54}]}]},
{"name":"Antim Maut","start":[1.2,13],"door":[13.9,13],"solids":[[0,13,4.47,5],[5.95,13,1.73,5],[10.09,13,5.91,5],[0,0,16,7]],"dashes":[],"spikes":[],"traps":[{"box":[3.4,7,0.7,6],"saws":[{"x":5.029999999999999,"y":-1,"vy":20.7,"r":0.73,"floor":13,"roll":-6.51}],"every":2.09},{"box":[5.73,7,0.7,6],"saws":[{"x":-1,"y":12.24,"vx":8.56,"r":0.76}]},{"box":[8.01,7,0.7,6],"saws":[{"x":9.8,"y":19,"vy":-17.66,"r":0.58}]},{"box":[10.96,7,0.7,6],"saws":[{"x":12.99,"y":19,"vy":-18.32,"r":0.59}]}]}
];
function newGame(i){const L=LEVELS[i];return{L,x:L.start[0],y:L.start[1],vy:0,vx:0,ground:true,coyote:0,buffer:0,
 fired:L.traps.map(()=>-1),saws:[],crumble:L.dashes.map(()=>-1),door:L.door.slice(),moved:false,dead:false,won:false,ev:[]};}
const hit=(ax,ay,aw,ah,bx,by,bw,bh)=>ax<bx+bw&&ax+aw>bx&&ay<by+bh&&ay+ah>by;
function step(s,input){ // input={left,right,jump(naya press)}
 if(s.dead||s.won)return; const L=s.L; s.ev=[];
 s.vx=((input.right?1:0)-(input.left?1:0))*SPEED;
 s.buffer=input.jump?.1:Math.max(0,s.buffer-DT);
 s.coyote=s.ground?.08:Math.max(0,s.coyote-DT);
 if(s.buffer>0&&s.coyote>0){s.vy=-JUMP;s.buffer=s.coyote=0;s.ev.push('jump');}
 s.vy=Math.min(s.vy+GRAV*DT,18);
 // X
 s.x=Math.max(PW/2,Math.min(W-PW/2,s.x+s.vx*DT));
 for(const[a,b,c,d]of L.solids)if(hit(s.x-PW/2,s.y-PH,PW,PH,a,b,c,d))s.x=s.vx>0?a-PW/2:a+c+PW/2;
 // Y
 const oy=s.y; s.y+=s.vy*DT; s.ground=false;
 for(const[a,b,c,d]of L.solids)if(hit(s.x-PW/2,s.y-PH,PW,PH,a,b,c,d)){
  if(s.vy>0){s.y=b;s.ground=true;}else s.y=b+d+PH; s.vy=0;}
 L.dashes.forEach(([a,b,c,cr],i)=>{
  if(s.crumble[i]>=.35)return;
  if(s.vy>=0&&oy<=b+.001&&s.y>=b&&s.x+PW/2>a&&s.x-PW/2<a+c){s.y=b;s.vy=0;s.ground=true;
   if(cr&&s.crumble[i]<0){s.crumble[i]=0;s.ev.push('crack');}}});
 s.crumble=s.crumble.map(t=>t<0?t:t+DT);
 // trap boxes
 L.traps.forEach((t,i)=>{
  if(s.fired[i]<0){if(hit(s.x-PW/2,s.y-PH,PW,PH,...t.box)){s.fired[i]=0;s.ev.push('trap');}}
  else s.fired[i]+=DT;
  const d=t.delay||0;
  const a=s.fired[i]-d;
  if(s.fired[i]>=0&&a>=0&&(a<DT||(t.every&&a%t.every<DT)))for(const w of t.saws)s.saws.push({vx:0,vy:0,...w});});
 s.saws=s.saws.filter(w=>w.x>-5&&w.x<W+5&&w.y>-6&&w.y<H+5);
 for(const w of s.saws){
  if(w.g)w.vy+=w.g*DT;
  w.x+=w.vx*DT;w.y+=w.vy*DT;
  if(w.floor!==undefined&&w.y+w.r>=w.floor){w.y=w.floor-w.r;
   if(w.b)w.vy=-w.b;else{w.vy=0;w.vx=w.roll||0;delete w.floor;}}
  const nx=Math.max(s.x-PW/2,Math.min(w.x,s.x+PW/2)),ny=Math.max(s.y-PH,Math.min(w.y,s.y));
  if((w.x-nx)**2+(w.y-ny)**2<(w.r*.85)**2)s.dead=true;}
 for(const[a,b,c]of L.spikes)if(hit(s.x-PW/2,s.y-PH,PW,PH,a+.1,b-.35,c-.2,.35))s.dead=true;
 if(s.y-PH>H)s.dead=true;
 const R=L.runaway;
 if(R&&!s.moved&&hit(s.x-PW/2,s.y-PH,PW,PH,...R.box)){s.moved=true;s.door=R.to.slice();s.ev.push('run');}
 if(!s.dead&&hit(s.x-PW/2,s.y-PH,PW,PH,s.door[0]+.35,s.door[1]-1.4,.6,1.4))s.won=true;
}

/* ===== RENDER (three.js) ===== */
const $=id=>document.getElementById(id);
if(!window.THREE){$('msg').textContent='three.js load nahi hua. Internet check karke page dobara kholo.';$('go').classList.add('hide');throw new Error('three missing');}
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
$('stage').prepend(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x99cbc4);
const cam=new THREE.OrthographicCamera(0,W,0,-H,-10,10);
const mats={};
const mat=c=>mats[c]||(mats[c]=new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide}));
const DARK=0x20657a,PINK=0xd9c7d2,BLACK=0x0b0f12,RED=0xc2413b,WHITE=0xffffff;
function rect(g,x,y,w,h,c,z=0){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat(c));m.position.set(x+w/2,-(y+h/2),z);g.add(m);return m;}
function circle(g,x,y,r,c,z=0){const m=new THREE.Mesh(new THREE.CircleGeometry(r,24),mat(c));m.position.set(x,-y,z);g.add(m);return m;}
function sawMesh(r){
 const g=new THREE.Group(),sh=new THREE.Shape(),n=12;
 for(let i=0;i<=n*2;i++){const a=i/(n*2)*Math.PI*2,q=i%2?r*.68:r*1.05;sh[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q);}
 g.add(new THREE.Mesh(new THREE.ShapeGeometry(sh),mat(0x17323b)));
 circle(g,0,0,r*.42,RED,.1);circle(g,0,0,r*.15,WHITE,.2);circle(g,r*.26,0,r*.07,WHITE,.2);
 return g;}
/* hero: apni local jagah, (0,0)=pair */
function heroMesh(){const g=new THREE.Group();
 rect(g,-.27,-.62,.54,.44,BLACK,1);circle(g,0,-.66,.27,BLACK,1);
 rect(g,-.23,-.2,.16,.2,BLACK,1);rect(g,.07,-.2,.16,.2,BLACK,1);
 rect(g,0,-.74,.08,.12,WHITE,1.1);rect(g,.14,-.74,.08,.12,WHITE,1.1);
 rect(g,-.3,-.5,.6,.1,RED,1.1);return g;}
function doorMesh(){const g=new THREE.Group();
 rect(g,0,-1.45,1.4,1.45,DARK,.2);circle(g,.3,-1.45,.3,DARK,.2);circle(g,1.1,-1.45,.3,DARK,.2);rect(g,.3,-1.75,.8,.3,DARK,.2);
 rect(g,.18,-1.5,1.04,1.5,PINK,.3);circle(g,1,-.75,.08,DARK,.4);return g;}

let level=0,state,deaths=0,playing=false,world,hero,door,dashG,sawG,parts=[],deadT=0,shake=0;
function clear(o){o.traverse(m=>m.geometry&&m.geometry.dispose());scene.remove(o);}
function load(){
 try{localStorage.setItem('kc-save',JSON.stringify({level,deaths}));}catch(_){}
 if(world)clear(world);parts=[];deadT=0;
 state=newGame(level);const L=state.L;world=new THREE.Group();scene.add(world);
 /* kinare wale blocks screen ke bahar tak jaate hain */
 for(const[x,y,w,h]of L.solids){const x0=x<=0?-60:x,x1=x+w>=W?W+60:x+w,y0=y<=0?-60:y,y1=y+h>=H?H+60:y+h;rect(world,x0,y0,x1-x0,y1-y0,DARK);}
 rect(world,-.2,-60,.2,H+120,DARK);rect(world,W,-60,.2,H+120,DARK);
 dashG=L.dashes.map(([x,y,w])=>{const g=new THREE.Group(),n=Math.round(w*1.6),p=w/n;
  for(let i=0;i<n;i++)rect(g,x+i*p+.05,y,p-.1,.22,DARK);world.add(g);return g;});
 for(const[x,y,w]of L.spikes)for(let i=0;i<w*3;i++){const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(1/6,.4);sh.lineTo(1/3,0);
  const m=new THREE.Mesh(new THREE.ShapeGeometry(sh),mat(0x17323b));m.position.set(x+i/3,-y,.5);world.add(m);}
 door=doorMesh();world.add(door);hero=heroMesh();world.add(hero);sawG=new Map();
 $('lvl').textContent=`${level+1}/${LEVELS.length} ${L.name}`;$('deaths').textContent='Maut: '+deaths;draw(0);}
function draw(dt){
 hero.position.set(state.x,-state.y,0);hero.visible=!state.dead;
 if(state.vx)hero.scale.x=state.vx>0?1:-1;
 door.position.set(state.door[0],-state.door[1],0);
 state.crumble.forEach((t,i)=>{dashG[i].visible=t<.35;dashG[i].position.x=t>0?Math.sin(t*90)*.06:0;});
 for(const[w,m]of sawG)if(!state.saws.includes(w)){m.traverse(o=>o.geometry&&o.geometry.dispose());world.remove(m);sawG.delete(w);}
 for(const w of state.saws){let m=sawG.get(w);if(!m){m=sawMesh(w.r);world.add(m);sawG.set(w,m);}
  m.position.set(w.x,-w.y,2);m.rotation.z+=dt*(w.vx>0?-14:14);}
 for(const p of parts){p.vy+=20*dt;p.m.position.x+=p.vx*dt;p.m.position.y-=p.vy*dt;}
 shake=Math.max(0,shake-dt);
 cam.position.set(shake?(Math.random()-.5)*shake:0,shake?(Math.random()-.5)*shake:0,0);
 renderer.render(scene,cam);}
function resize(){const w=$('stage').clientWidth,h=$('stage').clientHeight;
 const top=document.querySelector('header').offsetHeight;
 const u=Math.min(w/(W+.4),(h-top)/H); /* 1 tile = u pixel */
 const ox=(w-W*u)/2,oy=top+(h-top-H*u)/2;
 renderer.setSize(w,h);
 cam.left=-ox/u;cam.right=(w-ox)/u;cam.top=oy/u;cam.bottom=-(h-oy)/u;cam.updateProjectionMatrix();
 if(state)renderer.render(scene,cam);}
addEventListener('resize',resize);
document.addEventListener('fullscreenchange',resize);

/* ===== FULL SCREEN ===== */
const root=document.documentElement;
const canFull=!!(root.requestFullscreen||root.webkitRequestFullscreen);
if(!canFull)$('full').classList.add('hide');
const isFull=()=>document.fullscreenElement||document.webkitFullscreenElement;
function goFull(){try{const p=(root.requestFullscreen||root.webkitRequestFullscreen).call(root);p&&p.catch(()=>{});}catch(_){}}
function toggleFull(){if(!isFull())return goFull();(document.exitFullscreen||document.webkitExitFullscreen).call(document);}
$('full').onclick=e=>{toggleFull();e.currentTarget.blur();};
addEventListener('keydown',e=>{if(e.code==='KeyF')toggleFull();});

/* ===== SOUND + VOICE ===== */
let ac=null,muted=false;
try{ac=new(window.AudioContext||window.webkitAudioContext)();}catch(_){}
function beep(f,to,dur,type='square',vol=.12){if(muted||!ac)return;
 const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=type;
 o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+dur);
 g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
 o.connect(g).connect(ac.destination);o.start(t);o.stop(t+dur);}

const CACHE='kc-sounds-v1';
const buffers={},elements={},playingNow={};
/* pehle browser mein dhoondo, na mile to internet se lao aur save karo */
async function getSound(url){
 let store=null,res=null;
 try{store=await caches.open(CACHE);res=await store.match(url);}catch(_){}
 if(!res){res=await fetch(url);if(!res.ok)throw new Error(res.status);
  if(store)try{await store.put(url,res.clone());}catch(_){}}
 return res.arrayBuffer();}
async function loadSound(name,url){
 try{const data=await getSound(url);
  buffers[name]=await new Promise((ok,no)=>ac.decodeAudioData(data,ok,no));
  if(name==='music'&&playing)music();}
 catch(e){/* link save nahi ho saka (CORS): seedha link se chalao */
  const a=new Audio(url);a.preload='auto';a.volume=VOLUME;a.loop=name==='music';elements[name]=a;
  if(name==='music'&&playing)music();
  console.warn('Sound save nahi hua:',name,url,e);}}
for(const name in SOUNDS)if(SOUNDS[name])loadSound(name,SOUNDS[name]);

function stopSound(name){const p=playingNow[name];if(p){try{p.stop();}catch(_){}delete playingNow[name];}
 const e=elements[name];if(e){e.pause();e.currentTime=0;}}
function playSound(name){
 if(buffers[name]){stopSound(name);
  const src=ac.createBufferSource(),g=ac.createGain();src.buffer=buffers[name];src.loop=name==='music';
  g.gain.value=VOLUME;src.connect(g).connect(ac.destination);src.start();playingNow[name]=src;return true;}
 const e=elements[name];
 if(e&&!e.error){e.currentTime=0;e.play().catch(()=>{});return true;}
 return false;}
/* link ho to link wali aawaz, warna beep */
function sfx(name,fallback){if(muted)return;if(!playSound(name))fallback&&fallback();}
function music(){if(muted)stopSound('music');else if(!playingNow.music)playSound('music');}
function hush(){for(const name in SOUNDS)stopSound(name);}

/* ===== INPUT ===== */
const inp={left:false,right:false,jump:false};
/* tap = jump, ungli kheencho = chalna */
const stage=$('app'),fingers=new Map();let mover=null;
const DEAD=14,TRAIL=40,FLICK=30;
function stopTouch(){fingers.clear();mover=null;inp.left=inp.right=inp.jump=false;}
stage.addEventListener('pointerdown',e=>{
 if(!playing||e.target.closest('button,#screen'))return;e.preventDefault();
 try{stage.setPointerCapture(e.pointerId);}catch(_){}
 const f={ax:e.clientX,x:e.clientX,y:e.clientY,low:e.clientY,moved:false,jumped:false,t:performance.now()};
 /* ek ungli chal rahi hai to doosri ka tap turant jump */
 if(mover!==null){inp.jump=true;f.jumped=true;}
 fingers.set(e.pointerId,f);});
stage.addEventListener('pointermove',e=>{const f=fingers.get(e.pointerId);if(!f)return;
 if(Math.hypot(e.clientX-f.x,e.clientY-f.y)>DEAD)f.moved=true;
 /* upar jhatka = jump */
 f.low=Math.max(f.low,e.clientY);
 if(f.low-e.clientY>FLICK){inp.jump=true;f.jumped=true;f.low=e.clientY;}
 if(mover===null&&Math.abs(e.clientX-f.ax)>DEAD)mover=e.pointerId;
 if(mover===e.pointerId){
  const dx=e.clientX-f.ax;inp.right=dx>DEAD;inp.left=dx<-DEAD;
  /* anchor saath chale, taaki palatna turant ho */
  if(dx>TRAIL)f.ax=e.clientX-TRAIL;if(dx<-TRAIL)f.ax=e.clientX+TRAIL;}});
function lift(e){const f=fingers.get(e.pointerId);if(!f)return;fingers.delete(e.pointerId);
 if(e.type==='pointerup'&&!f.moved&&!f.jumped&&performance.now()-f.t<350)inp.jump=true;
 if(mover===e.pointerId){mover=null;inp.left=inp.right=false;}}
for(const t of['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(t,lift);
stage.oncontextmenu=e=>e.preventDefault();
const KEYS={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'jump',KeyW:'jump',Space:'jump'};
addEventListener('keydown',e=>{const k=KEYS[e.code];if(!k)return;e.preventDefault();if(k==='jump'&&e.repeat)return;inp[k]=true;});
addEventListener('keyup',e=>{const k=KEYS[e.code];if(k&&k!=='jump')inp[k]=false;});
addEventListener('blur',stopTouch);
$('mute').onclick=e=>{muted=!muted;e.target.textContent=muted?'🔇':'🔊';if(muted)hush();else music();e.target.blur();};

/* ===== FLOW ===== */
function screen(title,msg,btn){playing=false;stopTouch();$('title').textContent=title;$('msg').innerHTML=msg;$('go').textContent='▶ '+btn;$('screen').classList.remove('hide');}
let next=()=>{};
function begin(){if(!window.THREE||playing)return;
 if(!access){checkUser();return;}$('screen').blur();
 if(canFull&&!isFull()&&matchMedia('(pointer:coarse)').matches)goFull(); /* phone/tablet */
 try{ac&&ac.resume();}catch(_){}
 $('screen').classList.add('hide');next();next=()=>{};stopTouch();playing=true;music();sfx('start');}
$('screen').onclick=begin;
$('screen').onkeydown=e=>{if(e.code==='Enter'||e.code==='Space'){e.preventDefault();begin();}};
function die(){deaths++;deadT=.9;shake=.5;try{localStorage.setItem('kc-save',JSON.stringify({level,deaths}));}catch(_){}$('deaths').textContent='Maut: '+deaths;
 sfx('death',()=>{beep(300,40,.45,'sawtooth',.25);});
 for(let i=0;i<22;i++){const m=rect(world,0,0,.14,.14,i%3?BLACK:RED,3);m.position.set(state.x,-Math.min(state.y-.4,H-.5),3);
  parts.push({m,vx:(Math.random()-.5)*9,vy:-Math.random()*9});}}
function win(){const tune=()=>[523,659,784,1047].forEach((f,i)=>setTimeout(()=>beep(f,f,.18),i*110));
 if(level<LEVELS.length-1){sfx('win',()=>{tune();});screen('PAAR HO GAYE!',`Maut ab tak: ${deaths}`,'AGLA LEVEL');next=()=>{level++;load();};try{localStorage.setItem('kc-save',JSON.stringify({level:level+1,deaths}));}catch(_){}}
 else{sfx('finalWin',()=>{tune();});screen('TUM JEET GAYE!',`Saare level paar. Total maut: ${deaths}`,'PHIR SE');next=()=>{level=0;deaths=0;load();};}}

let last=0,acc=0;
function loop(t){requestAnimationFrame(loop);
 const dt=Math.min(.05,(t-last)/1000||0);last=t;
 if(playing){acc+=dt;
  while(acc>=DT&&playing){acc-=DT;
   if(deadT>0){deadT-=DT;inp.jump=false;if(deadT<=0)load();continue;}
   step(state,inp);inp.jump=false;
   for(const e of state.ev){
    if(e==='jump')sfx('jump',()=>beep(280,620,.12));
    if(e==='trap')sfx('trap',()=>beep(900,120,.3,'sawtooth'));
    if(e==='crack')sfx('crack',()=>beep(120,60,.2,'triangle',.3));
    if(e==='run')sfx('door',()=>{beep(400,1200,.35,'sine',.2);});}
   if(state.dead)die();else if(state.won)win();}}
 draw(playing?dt:0);}
function start(){let d={};try{d=JSON.parse(localStorage.getItem('kc-save'))||{};}catch(_){}
 level=(d.level|0)%LEVELS.length;deaths=d.deaths|0;load();resize();requestAnimationFrame(loop);}

/* ===== SERVER: login / Pro check ===== */
let access=false,checking=false;const intro=$('msg').innerHTML;
async function checkUser(){
 if(checking)return;checking=true;$('msg').textContent='Server se jud rahe hain...';$('go').textContent='';
 let token=null;try{token=localStorage.getItem('ja_token');}catch(_){}
 try{
  const res=await fetch(API+'/api/me',{credentials:'include',headers:token?{Authorization:'Bearer '+token}:{}});
  if(res.status===401){$('msg').innerHTML=`Pehle <a href="${MAIN_SITE}#/login">log in</a> karo.`;return;}
  if(!res.ok)throw new Error(res.status);
  const data=await res.json();
  if(REQUIRE_PRO&&!data.user?.pro){$('msg').innerHTML=`🔒 Ye game Pro members ke liye hai. <a href="${MAIN_SITE}#/pro">Get Pro</a>`;return;}
  access=true;$('msg').innerHTML=intro;$('go').textContent='▶ Khelne ke liye tap karo';
 }catch(_){$('msg').textContent='Server tak nahi pahunch paaye.';$('go').textContent='↻ Dobara try karne ke liye tap karo';}
 finally{checking=false;}}
start();checkUser();
