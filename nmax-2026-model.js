import * as THREE from "./vendor/three.module.js";
import { studioBuilder } from "./r6-studio-model.js";
import { rallyTools } from "./kove-450-rally-geometry.js";
import { buildNmaxRunning } from "./nmax-2026-running.js";

// NMAX GPD155-A (BUB1), Yamaha Colombia. Right elevation station coordinates
// reference the axle centres. A 363-unit separation corresponds to 1340 mm.
// X grows forwards, image Y downwards, world Z towards the exhaust.
const unit = 1.34 / 363;
const at = ([x,y,z]) => new THREE.Vector3((x-305.5)*unit,(377-y)*unit,z*unit);
const pt = (s,p) => [p[0],p[1],p[2]*s];
const curve = (coords) => new THREE.CatmullRomCurve3(coords.map(p=>new THREE.Vector3(...p)),false,"centripetal");
const tau = Math.PI*2;

function paintAndMaterials(b) {
  const lacquer = {metalness:.24,roughness:.31,clearcoat:.68,clearcoatRoughness:.2};
  const polymer = {metalness:.045,roughness:.62,clearcoat:.08};
  const rim = {metalness:.5,roughness:.36,clearcoat:.24};
  for (const [id,name,color,props] of [
    ["center","Cubierta del túnel central",0x292a2f,polymer],
    ["left-panel","Pasta lateral izquierda",0xc73738,lacquer],
    ["right-panel","Pasta lateral derecha",0xc73738,lacquer],
    ["nose","Frontal bajo los faros",0x272b2e,polymer],
    ["tail","Pasta trasera y colín",0xc73738,lacquer],
    ["fender","Protectores laterales del guardabarros",0xc73738,lacquer],
    ["belly","Molduras inferiores",0xc73738,lacquer],
    ["front-rim","Rin delantero",0x24272b,rim],["rear-rim","Rin trasero",0x24272b,rim],
    ["seat","Tapizado del asiento",0x28292c,{...polymer,roughness:.84,clearcoat:0}],
    ["muffler","Protector del silenciador",0x2e3034,polymer],
  ]) b.paint(id,name,color,props);
  for(const [key,color,metal,rough] of [
    ["polymer",0x26282b,.06,.55],["inner",0x191c20,.08,.63],["step",0x33363b,.09,.57],["tread",0x424549,.09,.65],
    ["rimline",0x55595d,.39,.48],["tire",0x25272a,.015,.78],["sidewall",0x33363a,.035,.73],
    ["engine",0x292c30,.35,.48],["cast",0x44484b,.49,.43],["spring",0x2a2c2d,.52,.42],
    ["hardware",0xa9afb0,.75,.29],["chrome",0xb9c1c4,.84,.21],["carrier",0x454647,.55,.45],["rotor",0xaeb0af,.75,.3],
    ["caliper",0x373638,.36,.44],["exPipe",0x5a4c48,.65,.45],["rail",0x45464a,.36,.4],
    ["screen",0x383a42,.1,.32],["screenEdge",0x303238,.12,.32],["glazing",0x2e363b,.32,.19],
    ["lightRibbon",0xd2dbe0,.22,.21],["reflector",0x89949a,.63,.23],["projector",0x536575,.52,.18],
    ["redLamp",0x9b1621,.19,.26],["litRed",0xdc3a39,.1,.24],["mirror",0xa7b3b7,.72,.22],
    ["lcd",0x4d6164,.2,.31],["logo",0xb6b9b8,.5,.28],["stitch",0x424346,.03,.78],
  ]) b.material(key,color,metal,rough);
  b.mats.lightRibbon.emissive.setHex(0xbbd1df);b.mats.lightRibbon.emissiveIntensity=.32;
  b.mats.litRed.emissive.setHex(0x591015);b.mats.litRed.emissiveIntensity=.3;
  b.grain(b.mats.seat,11,6,.00013);
  b.decal("nmaxLetters","NMAX","italic bold 125px Arial","#d3d3d1");
}

// Sweep designer section lines to preserve the intersecting molded ridges.
function ribbon(d,key,rows,s=1,owner=key,nu=24){
  const rails=rows.map(curve);
  for(let j=0;j<rails.length-1;j++)d.grid(key,nu,4,(u,v)=>{
    const p=rails[j].getPoint(u).lerp(rails[j+1].getPoint(u),v);
    return [p.x,p.y,s*p.z];
  },owner);
}

function passengerBody(b,d) {
  d.loft("inner",[[77,162,169,18],[90,157,181,34],[126,156,199,47],[177,165,214,50],[218,182,238,48],[254,205,255,40],[278,216,263,26]],.58);
  // Storage bucket, stepped passenger saddle and the continuous grab handle.
  d.loft("seat",[[81,138,144,8],[87,137,147,25],[106,138,153,38],[139,140,162,46],
    [166,144,174,47],[185,155,183,45],[212,166,195,43],[248,171,203,42],[274,173,211,38],
    [296,190,215,31],[310,206,216,19],[315,212,216,4]],.68);
  for(const s of [-1,1]){
    ribbon(d,"tail",[
      [[77,163,21],[93,157,37],[127,159,45],[170,174,48],[201,188,48],[239,203,44],[259,211,37]],
      [[75,168,22],[94,166,42],[128,169,51],[165,185,53],[199,197,53],[231,205,47],[259,211,38]],
      [[81,175,19],[104,187,37],[140,198,48],[171,205,48],[194,211,44],[230,214,38],[259,212,36]]
    ],s);
    ribbon(d,"rail",[
      [[76,136,18],[89,136,34],[112,138,44],[140,143,49],[163,149,51],[182,157,50]],
      [[74,139,18],[91,141,38],[111,143,47],[138,148,52],[160,153,54],[182,159,51]],
      [[80,144,18],[96,146,38],[120,149,45],[144,153,48],[166,157,51],[183,160,50]]
    ],s);
    d.tube("rail",[[76,138,18],[82,144,26],[93,153,35],[110,162,42]].map(p=>pt(s,p)),1.95,14,"tail");
    d.tube("polymer",[[81,173,22],[105,190,37],[143,200,47],[174,207,47],[210,212,43],[244,215,38]].map(p=>pt(s,p)),1.15,26,"tail");
    d.tube("stitch",[[95,142,34],[121,146,41],[154,153,45],[183,167,44],[211,178,42],[248,181,41],[278,186,34]].map(p=>pt(s,p)),.43,32,"seat");
    // Badge follows the small, swept trailing side panel.
    const badge=b.add("nmaxLetters",new THREE.PlaneGeometry(33*unit,6.4*unit),"tail");
    badge.position.copy(at([133,178.6,50.8*s]));
    badge.rotation.order="YXZ";badge.rotation.y=s===1?0:Math.PI;badge.rotation.z=-.24*s;
    d.rod("cast",[75,184,28*s],[64,194,29*s],1.35);
  }
  // Continuous rear lighting panel below grab rail, with two horizontal lens lobes.
  for(const s of [-1,1]){
    ribbon(d,"glazing",[
      [[76,154,3],[75,154,15],[76,154,27],[83,155,37],[94,157,41]],
      [[73,159,4],[73,161,15],[75,166,27],[81,167,34],[91,164,40]],
      [[74,164,4],[74,167,13],[76,170,25],[82,172,31],[93,168,39]]
    ],s,"tail",14);
    d.tube("redLamp",[[73.6,159,4],[72.8,161,14],[75,163,25],[80,163,33],[89,161,39]].map(p=>pt(s,p)),1.9,17,"tail");
    d.tube("litRed",[[73,160,4],[72,162,14],[74,164,25],[79,164,33],[89,162,39]].map(p=>pt(s,p)),.74,17,"tail");
  }
  d.loft("inner",[[39,246,256,5],[49,231,248,12],[63,211,234,13],[80,192,220,16],[91,188,210,17],[99,192,210,14]],.7);
  d.rod("inner",[63,194,-22],[63,194,22],2.5);
  d.oval("redLamp",[55,229,0],[2.7,3.4,9],[0,0,-.37]);
  d.grid("inner",2,1,(u,v)=>[49+17*v,247-28*v,(u-.5)*35]);
}

function tunnel(b,d){
  d.loft("center",[[157,196,237,30],[183,197,260,35],[214,201,293,42],[257,210,311,42],[297,214,318,36],[327,223,321,31],[349,225,316,28],[370,218,301,26],[397,201,281,28],[416,186,260,32],[427,180,236,29]],.57);
  d.loft("inner",[[145,276,298,17],[170,285,314,29],[211,292,325,38],[260,301,331,42],[315,308,337,43],[363,299,335,43],[389,279,327,39],[419,248,291,29],[433,235,270,21]],.62);
  for(const s of [-1,1]){
    ribbon(d,"step",[
      [[158,199,43],[199,205,48],[236,215,48],[269,220,43],[308,225,36],[346,235,32],[368,232,33],[397,214,36],[418,198,36]],
      [[168,209,45],[197,218,48],[231,233,48],[271,235,47],[311,242,42],[346,249,36],[370,245,36],[395,230,38],[415,211,38]],
      [[180,233,40],[200,245,45],[231,264,49],[267,273,48],[307,269,43],[343,273,39],[368,275,37],[391,251,37],[411,224,37]]
    ],s,"center");
    // Separate two-level footrests on either side of the raised spine.
    const top=[[179,251,42],[214,276,48],[251,293,52],[298,301,54],[344,304,54],[366,302,53],[393,267,51],[420,235,47],[434,225,41]];
    const lip=[[180,260,44],[214,288,50],[253,304,56],[298,311,58],[344,313,58],[370,308,55],[396,273,54],[422,239,49],[435,230,43]];
    ribbon(d,"step",[top,lip],s,"center");
    ribbon(d,"belly",[lip,[[190,277,40],[221,303,47],[257,314,53],[301,322,57],[343,325,57],[374,319,55],[401,278,52],[426,243,47],[434,235,41]],
      [[193,283,34],[226,308,41],[263,321,48],[303,332,51],[350,339,51],[397,332,48],[412,293,47],[435,255,41],[447,242,35]]],s);
    // The insides of the guards and the floor pan remain solid when seen head-on.
    ribbon(d,"inner",[
      [[216,298,42],[258,307,47],[306,316,49],[350,319,49],[377,312,48],[403,270,46],[432,242,39]],
      [[218,306,28],[261,319,33],[305,330,33],[350,337,29],[391,326,26],[410,283,24],[438,247,24]],
      [[219,308,16],[262,319,16],[305,330,16],[350,335,17],[391,323,15],[410,281,14],[438,247,14]]
    ],s,"belly",22);
    for(let i=0;i<3;i++)d.tube("tread",[[220,281+i*2,47+i*2],[258,296+i*2,51+i*2],[303,304+i*1.8,53+i*1.8],[344,307+i*1.3,53+i*1.8],[362,304+i,52+i*1.8]].map(p=>pt(s,p)),.58,24,"center");
    d.disc("hardware",408,237,43*s,1.9,1,14);
    d.rod("cast",[188,243,39*s],[211,239,47*s],1.9);
  }
  d.loft("polymer",[[304,215,219,9],[314,213.5,220,16],[325,217,222,19],[340,221,226,17],[346,224,227,10]],.58);
}

function noseAndLights(b,d){
  // Inner leg shield, fascia spine and the two red outer shoulder panels.
  d.loft("inner",[[358,160,166,13],[364,142,180,30],[377,123,203,41],[394,116,230,46],[413,119,255,44],[434,125,253,39],[450,138,233,34],[467,157,215,29],[477,171,193,21]],.72);
  for(const s of [-1,1]){
    const skin = s<0?"left-panel":"right-panel";
    ribbon(d,skin,[
      [[365,155,19],[369,142,29],[377,131,39],[388,124,44],[401,117,45],[415,113,39],[430,121,30],[444,133,26],[467,151,22]],
      [[362,163,23],[371,161,37],[381,153,48],[397,143,53],[412,142,55],[423,142,53],[438,145,49],[451,149,42],[468,153,27]],
      [[364,165,23],[377,181,38],[391,190,45],[405,199,50],[417,209,52],[428,216,51],[445,218,43],[461,202,38],[475,187,29]],
      [[371,174,19],[382,194,30],[394,208,37],[409,229,43],[423,244,46],[442,254,46],[451,243,43],[462,218,38],[474,202,30]]
    ],s,skin);
    // Inner returns close the molded blade along its lower and front-facing edges.
    ribbon(d,skin,[
      [[371,174,19],[382,194,30],[394,208,37],[409,229,43],[423,244,46],[442,254,46],[451,243,43],[462,218,38],[474,202,30]],
      [[369,171,15],[382,193,24],[396,210,30],[412,231,35],[427,246,38],[443,253,40],[451,242,39],[461,216,33],[473,200,26]]
    ],s,skin);
    ribbon(d,"inner",[
      [[405,217,36],[421,235,39],[440,249,39],[449,240,38],[460,217,33],[472,198,24]],
      [[412,215,26],[430,229,26],[443,239,25],[452,232,23],[461,214,21],[466,200,16]]
    ],s,skin);
    ribbon(d,"polymer",[
      [[365,148,15],[372,132,22],[387,121,31],[403,113,37],[417,110,34]],
      [[359,161,16],[367,146,26],[382,131,36],[402,116,42],[418,112,36]]
    ],s,skin,17);
    // Black bonnet sweeps down between the lights. Full-depth luminous optics
    // occupy the front, not the sides of the scooter.
    ribbon(d,"nose",[
      [[466,139,0],[464,139,13],[459,139,26],[450,137,39]],
      [[482,161,0],[479,157,16],[469,152,31],[449,142,48]],
      [[488,177,0],[484,176,16],[470,172,33],[451,162,49]],
      [[477,204,0],[478,202,16],[472,196,30],[457,182,44]]
    ],s);
    const lens=[
      [[486,161,1],[484,162,11],[478,161,22],[469,155,33],[452,145,47]],
      [[490,169,2],[485,171,11],[479,171,22],[470,163,35],[456,151,46]],
      [[484,182,1],[483,184,11],[479,182,22],[469,178,34],[459,171,44]],
      [[480,192,2],[480,195,9],[476,192,20],[468,185,33],[460,177,42]]
    ];
    ribbon(d,"glazing",lens,s,"nose",24);
    ribbon(d,"reflector",[
      [[485,160,0],[482.5,155,5],[482.3,155,9],[479,160,13],[471,157,27],[453,145,46]],
      [[486,162,0],[484.5,157,5],[483.1,156.5,9],[479.4,162,13],[471.3,159,27],[453.5,146.4,46]]
    ],s,"nose",25);
    ribbon(d,"reflector",[
      [[482.6,190,1],[482.5,192,8],[478,191,16],[471.0,186,28],[460.5,178,41]],
      [[482,192,1],[481.8,194,8],[477.4,193,16],[470.4,188,28],[460.0,179.2,41]]
    ],s,"nose",18);
    d.tube("reflector",[[487,165,3],[484,168,12],[478,166,23],[470,161,35],[454,148,46]].map(p=>pt(s,p)),2,24,"nose");
    d.tube("lightRibbon",[[487.8,165,3],[485.1,168,12],[479.3,166,23],[471.3,161,35],[455.1,148,46]].map(p=>pt(s,p)),1.12,24,"nose");
    d.tube("reflector",[[459.5,155,44],[462,164,44],[466,173,40],[470,178,35]].map(p=>pt(s,p)),1.2,12,"nose");
    d.oval("projector",[483.8,178.1,s*5.8],[2.2,4,4],[0,0,.18],"nose");
    ribbon(d,"inner",[
      [[478,194,2],[475,197,14],[468,194,25],[456,191,39]],
      [[475,200,2],[472,204,13],[465,201,25],[455,196,37]],
      [[474,204,2],[471,207,13],[464,203,25],[456,197,36]]
    ],s,"nose",14);
    // Two recessed forks of the low nose intake.
    d.tube("spring",[[471,200,3],[469,201,14],[465,199,23]],.72,9,"nose");
    // Yamaha's round tuning-fork badge on the painted leg shield.
    const x=416,y=164,z=53.9*s;
    d.disc("logo",x,y,z,5.45,1.2,36);d.disc("inner",x,y,z+s*.7,4.7,.6,32);
    for(let a=0;a<3;a++){
      const e=a*tau/3-Math.PI/2,v=[Math.cos(e),Math.sin(e)],n=[-v[1],v[0]];
      const to=(f,h)=>[x+f*v[0]+h*n[0],y+f*v[1]+h*n[1],z+1.1*s];
      d.rod("logo",to(-.8,0),to(2.4,0),.35,.27,7);
      for(const side of [-1,1])d.tube("logo",[to(.5,0),to(1.6,side*.72),to(3.45,side*.72)],.25,5);
    }
  }

  for(const [y,x,r] of [[164,487.7,4.5],[181,483.8,4.8]]){
    d.oval("reflector",[x,y,0],[1.3,r+1.5,r+1.3],undefined,"nose");
    d.oval("projector",[x+1.15,y,0],[2.1,r,r*.9],undefined,"nose");
    d.oval("glazing",[x+2,y+.4,0],[1.3,r*.75,r*.66],undefined,"nose");
    d.oval("lightRibbon",[x+3,y-1.5,-.8],[.4,.65,.8],undefined,"nose");
  }

  // Rounded trapezoidal smoke screen, with four mounting screws and a thin lip.
  const shieldRows=[
    [[430,58,0],[429,58,13],[428,59,24],[425,63,31],[424,68,34]],
    [[440,86,0],[439,86,14],[436,87,25],[432,88,34],[428,89,38]],
    [[458,114,0],[455,113,16],[450,112,30],[443,109,38],[436,104,41]],
    [[474.5,144.5,0],[471,141,16],[462,137,29],[451,128,38],[440,117,41]]
  ];
  for(const s of [-1,1]){
    ribbon(d,"screen",shieldRows,s,"nose",22);
    d.tube("screenEdge",shieldRows[3].map(p=>pt(s,p)),.91,22,"nose");
    d.tube("screenEdge",shieldRows.map(row=>pt(s,row.at(-1))),.83,14,"nose");
    for(const [x,y,z] of [[437,83,23],[454.5,118,29]])d.oval("spring",[x,y,z*s],[1.35,1.35,1.3],undefined,"nose");
  }
}

function frontFender(d){
  // The red pieces are fork covers; the arch itself is unpainted black.
  const arch=curve([[430,262,8],[444,248,14],[464,237,17],[482,235,18],[502,240,18],[521,249,16],[535,264,10],[538,268,4]]);
  d.grid("polymer",36,18,(u,v)=>{
    const a=arch.getPoint(u),z=(2*v-1)*a.z;
    return [a.x,a.y+5.7*(2*v-1)**2,z];
  },"fender");
  for(const side of [-1,1])d.grid("polymer",36,4,(u,v)=>{
    const a=arch.getPoint(u);return [a.x,a.y+5.7+v*(1+2.7*Math.sin(u*Math.PI)),side*(a.z-v)];
  },"fender");
  for(const s of [-1,1]){
    const bracket=[[461,247],[466,246],[476,249],[482,256],[485,271],[498,299],[498,306],[489,314],[482,306],[476,289],[466,270],[462,261]];
    d.skin("fender",bracket,s,(x,y)=>20.4+1.6*Math.cos((y-275)/25),{n:5,thickness:2.2});
    for(const [x,y] of [[475,257],[486,290]])d.disc("spring",x,y,22.8*s,1.45,1,10);
  }
}

function controls(b,d){
  d.loft("inner",[[349,98,105,8],[359,92,111,20],[376,92,118,30],[393,99,125,29],[409,109,132,17]],.67);
  d.oval("lcd",[372,94.7,0],[10,1.8,20],[0,0,.28]);
  for(const s of [-1,1]){
    d.tube("cast",[[390,115,0],[378,104,23],[363,100,43],[351,102,58]].map(p=>pt(s,p)),2.85,17);
    d.rod("inner",[351,102,s*47],[340,101,s*77],3.45,3.65,16);
    d.oval("polymer",[352,101,s*48],[5.9,5.7,5.5]);
    d.tube("cast",[[348,99,42],[345,96,55],[337,98,70],[334,101,80]].map(p=>pt(s,p)),1,18);
    d.tube("spring",[[361,101,45],[357,89,49],[356,76,54],[353,65,62],[346,54,80]].map(p=>pt(s,p)),.95,22);
    // The mirrors have broad, four-cornered shells with a clipped outer tip.
    const shell=[
      [[346,53,70],[345,50,77],[343,46,87],[341,43,93],[340,43,97]],
      [[347,55,70],[348,53,77],[347,50,87],[345,47,94],[342,45,98]],
      [[345,58,70],[344,59,78],[342,57,89],[340,52,95],[340,45,97]]
    ];
    ribbon(d,"inner",shell,s,"inner",15);
    ribbon(d,"mirror",[
      [[344,53,72],[342.8,50,78],[341,47,86],[339.4,44,93],[339.3,44,95]],
      [[343.8,55.8,72],[342.5,56.9,79],[341,54.2,88],[339.2,50.7,93],[339.2,45,95]]
    ],s,"mirror",15);
  }
}

export function createNmax2026StudioBike(){
  const b=studioBuilder();
  paintAndMaterials(b);
  const d=rallyTools(b,at,unit);
  buildNmaxRunning(b,d,at,unit);
  passengerBody(b,d);tunnel(b,d);noseAndLights(b,d);frontFender(d);controls(b,d);
  b.finish();
  b.root.name="Yamaha NMAX Connected 2026 · Colombia · GPD155-A BUB1";
  const cooling = { label: "Catálogo Yamaha BUB1 · Figura 6", url: "https://www.incolmotos-yamaha.com.co/wp-content/uploads/2021/03/N-MAX-BUB1_2026.pdf#page=11" };
  return {root:b.root,parts:b.parts,dispose:b.dispose,
    mechanicalSources: { cooling, radiator: cooling, "radiator-cover": cooling, "mechanical-fan": cooling, "coolant-hoses": cooling },
    description:"Reconstrucción exterior de la NMAX Connected colombiana GPD155-A BUB1 en rojo VRC1. Se tomaron como referencia el carenado, las luces y las ruedas de 13 pulgadas de Yamaha y la distancia entre ejes de 1.340 mm."};
}
