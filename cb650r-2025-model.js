import { componentTools } from "./mechanical-tags.js";
import * as THREE from "./vendor/three.module.js";
import { studioBuilder } from "./r6-studio-model.js";
import { rallyTools } from "./kove-450-rally-geometry.js";
import { buildCb650Running } from "./cb650r-2025-running.js";

// Pearl Smoky Gray CB650RA, USA MY2025. The measured side elevation is
// scaled using American Honda's 57.0-inch wheelbase and the 17-inch rims.
const unit=1.4478/486;
const at=([x,y,z])=>new THREE.Vector3((x-372)*unit,(418-y)*unit,z*unit);
const turn=2*Math.PI;
const side=(p,s)=>[p[0],p[1],s*p[2]];
const curve=(pts)=>new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)),false,"centripetal");
function strip(d,key,rows,s,owner=key,n=27){
  const k=rows.map(curve);
  if(key==="tank"){
    const sections=Array.from({length:n+1},(_,i)=>new THREE.CatmullRomCurve3(k.map(line=>line.getPoint(i/n)),false,"centripetal"));
    d.grid(key,n,26,(u,v)=>side(sections[Math.round(n*u)].getPoint(v).toArray(),s),owner);
  }else{
    for(let j=0;j<k.length-1;j++)d.grid(key,n,5,(u,v)=>side(k[j].getPoint(u).lerp(k[j+1].getPoint(u),v).toArray(),s),owner);
  }
}

function materials(b){
  const pearl={metalness:.43,roughness:.32,clearcoat:.59,clearcoatRoughness:.22};
  const structural={metalness:.32,roughness:.44,clearcoat:.15};
  const castRim={metalness:.55,roughness:.37,clearcoat:.21};
  for(const [id,n,c,props] of [
    ["tank","Depósito Pearl Smoky Gray",0x828485,pearl],
    ["left-panel","Toma izquierda del radiador",0xb7b8b8,pearl],["right-panel","Toma derecha del radiador",0xb7b8b8,pearl],
    ["nose","Bisel del faro",0xacaeaf,structural],["tail","Pasta del colín",0x414347,pearl],
    ["fender","Guardabarros delantero",0x424347,pearl],
    ["front-rim","Rin delantero",0x76624e,castRim],["rear-rim","Rin trasero",0x76624e,castRim],
    ["seat","Tapizado del asiento",0x24262a,{metalness:.03,roughness:.82,clearcoat:0}],
    ["muffler","Protector del escape bajo",0xbab9b6,{metalness:.66,roughness:.32,clearcoat:.16}]
  ])b.paint(id,n,c,props);
  for(const [key,col,metal,rough] of [
    ["cbRubber",0x25272a,.015,.8],["cbShadow",0x16191e,.08,.62],["cbGraphite",0x30343a,.42,.42],
    ["cbCast",0x484b4f,.52,.37],["cbEngine",0x373a3d,.42,.51],["cbBronze",0x9e826b,.55,.40],
    ["cbDarkBronze",0x6d594a,.51,.43],["cbGold",0xb89355,.67,.31],["cbHeader",0xa39984,.67,.35],
    ["cbMetal",0x8e9496,.68,.32],["cbSteel",0xbac0c0,.69,.29],["cbChrome",0xc0c8cc,.84,.2],
    ["cbRotor",0xa4abac,.69,.32],["cbChain",0x706f65,.58,.44],["cbAmber",0xd97525,.26,.32],
    ["cbRed",0xa3242d,.18,.27],["cbClear",0x414a50,.25,.29],["cbLens",0x222b31,.16,.27],["cbLed",0xcfdbe1,.26,.24],
    ["cbLCD",0x4a545f,.24,.34],["cbMirror",0xa4aeb2,.76,.20],["cbStitch",0x4e4f52,.045,.68],
  ]) b.material(key,col,metal,rough);
  b.mats.cbLed.emissive.setHex(0xb0c5d5);b.mats.cbLed.emissiveIntensity=.32;
  b.grain(b.mats.seat,10,6,.00015);
  b.decal("cbWingWord","HONDA","bold 106px Arial","#292a2c");
  b.decal("cbSideWord","CB 650 R","italic bold 123px Arial","#27292f");
}

function frame(b, drawing) {
  let d = componentTools(b, drawing, "frame");
  for(const s of [-1,1]){
    d.tube("cbGraphite",[[523,120,23],[486,139,38],[439,161,51],[385,189,51],[346,209,45],[306,229,40]].map(p=>side(p,s)),7.1,31);
    d.tube("cbShadow",[[514,135,26],[476,157,38],[422,185,43],[358,218,39],[321,231,35]].map(p=>side(p,s)),4.1,22);
    d.skin("cbCast",[[284,210],[314,204],[335,215],[331,233],[319,254],[329,296],[313,322],[298,314],[286,266],[278,246]],s,(x,y)=>43+(x-300)*.035,{n:4,thickness:8});
    d.disc("cbGraphite",310,239,s*46,8,4,28);d.disc("cbMetal",310,239,s*49,3.5,2,6);
    d.tube("cbGraphite",[[118,127,23],[166,159,34],[219,184,40],[266,204,39],[306,228,37]].map(p=>side(p,s)),3.6,27);
    d.tube("cbShadow",[[194,168,23],[211,188,28],[255,211,35],[296,243,37]].map(p=>side(p,s)),4.4,25);
    d.skin("cbSteel",[[268,265],[274,264],[294,276],[305,281],[303,301],[315,313],[305,317],[283,306],[277,287]],s,()=>53,{n:3,thickness:3});
    d.rod("cbCast",[293,302,s*52],[288,305,s*69],3.1,2.3,10);
    d.rod("cbMetal",[242,199,s*35],[214,223,s*53],2.65,2.3,10);
    d.rod("cbMetal",[266,209,s*35],[214,223,s*53],2.35,2.35,10);
    d.rod("cbShadow",[216,224,s*53],[201,214,s*62],2,2,10);
  }
  d = componentTools(b, drawing, "rear-suspension");
  const a=[264,197,0],c=[224,251,0];
  d.rod("cbSteel",a,c,4.4,4.4,18);
  const spring=[];for(let i=0;i<=72;i++){const f=i/72,angle=f*turn*7;spring.push([260-31*f+5.4*Math.cos(angle),203+41*f+3.7*Math.cos(angle),6.3*Math.sin(angle)])}
  d.tube("cbShadow",spring,1.35,71);
  d = componentTools(b, drawing, "radiator");
  // The thick, canted radiator on the front of the four-cylinder bank.
  for(const s of [-1,1]) d.rod("cbShadow",[511,171,47*s],[489,251,45*s],4.2,4.2,10);
  d.grid("cbEngine",12,18,(u,v)=>[510-22*v,171+81*v,(-1+2*u)*47]);
  for(let i=0;i<27;i++){const t=i/26;d.rod("cbCast",[511-22*t,174+t*76,-46],[511-22*t,174+t*76,46],.65,.65,7)}
  d.grid("cbShadow",4,5,(u,v)=>[499-20*v,172+77*v,(2*u-1)*45]);
  for(const s of [-1,1]){
    d.skin("cbShadow",[[503,168],[511,172],[513,180],[494,249],[488,256],[480,252],[496,179]],s,()=>47,{thickness:5,n:3});
    d.tube("cbShadow",[[484,152,31],[467,163,39],[452,174,37],[437,195,32]].map(p=>side(p,s)),4.2,15);
  }
  d.tube("cbShadow",[[497,246,43],[489,264,42],[475,270,41],[458,267,40]],3.2,17);
  d = componentTools(b, drawing, "frame");
  d.loft("cbShadow",[[221,171,180,21],[237,172,193,30],[276,173,208,39],[303,177,212,37],[324,174,203,31]],.57);
}

function tankAndSeats(b,d){
  // A high broad shoulder with a recessed knee area, plus a black front cap.
  for(const s of [-1,1]){
    strip(d,"tank",[
      [[301,174,0],[308,150,0],[322,124,0],[344,107,0],[369,95,0],[397,87,0],[422,88,0],[449,94,0],[472,102,0],[482,114,0]],
      [[300,175,19],[309,151,30],[322,125,42],[344,108,45],[370,96,48],[398,88,49],[421,90,47],[449,96,43],[472,105,33],[483,116,19]],
      [[302,180,36],[310,153,45],[327,130,55],[348,115,61],[373,108,65],[400,105,65],[423,110,59],[450,114,55],[471,117,43],[483,122,24]],
      [[303,184,40],[310,172,48],[329,161,55],[349,158,58],[371,153,63],[398,146,66],[422,139,62],[450,128,53],[472,124,39],[482,126,23]],
      [[311,189,30],[320,183,38],[338,177,44],[356,169,49],[377,164,51],[400,155,50],[425,146,46],[450,136,40],[469,130,30],[479,127,20]]
    ],s);
    d.skin("cbGraphite",[[302,170],[323,165],[347,162],[380,153],[400,153],[388,167],[361,181],[324,196],[310,197],[301,187]],s,(x,y)=>45+6*Math.sin((x-297)/114*Math.PI),{n:4,thickness:6});
    // A compact Honda wing silhouette and wordmark on the tank shoulder.
    for(let j=0;j<5;j++) d.skin("cbGraphite",[[404+j*1.8,94+j*1.9],[407+j*1.8,95+j*2.1],[422+j*1.6,104+j*1.8],[416+j,103+j*2],[408+j*.8,100+j*2]],s,(x,y)=>51+(y-94)*.92,{owner:"tank",n:2});
    const dec=b.add("cbWingWord",new THREE.PlaneGeometry(20*unit,4.1*unit),"tank");dec.position.copy(at([419,109,60*s]));
    dec.rotation.order="YXZ";dec.rotation.y=s>0?0:Math.PI;dec.rotation.z=-.32*s;
  }
  d.loft("cbShadow",[[304,165,183,18],[324,155,195,37],[361,147,191,44],[411,141,171,46],[455,127,153,38],[479,122,143,22]],.67);
  d.loft("cbShadow",[[449,95,101,4],[458,95,107,21],[471,100,117,27],[484,105,128,27],[494,117,134,18],[499,125,131,6]],.59);
  d.rod("cbCast",[402,88,0],[402,86.7,0],9.2,9.2,32);
  d.rod("cbMetal",[402,86.6,0],[402,86,0],6.7,6.7,28);
  d.loft("tail",[[80,102,105,4],[91,105,118,21],[117,111,135,29],[155,119,150,37],[185,131,162,37],[210,150,175,38],[245,162,187,38],[273,167,190,34],[302,173,186,17]],.67);
  d.loft("seat",[[88,101,104,3],[103,103,110,20],[136,107,120,32],[168,111,124,36],[187,116,132,34],[199,126,141,24],[208,138,149,12]],.63);
  d.loft("seat",[[178,121,124,12],[195,127,146,29],[213,140,160,35],[239,146,171,37],[267,149,175,39],[292,144,173,38],[308,133,166,27],[319,127,144,7]],.58);
  for(const s of [-1,1]){
    d.tube("cbStitch",[[95,106,12],[133,110,29],[166,115,35],[187,120,32],[200,129,23]].map(x=>side(x,s)),.4,20,"seat");
    d.tube("cbStitch",[[202,138,27],[222,150,34],[250,155,37],[277,155,38],[301,148,31]].map(x=>side(x,s)),.43,20,"seat");
  }
  d.loft("cbRed",[[81,104,109,3],[89,107,113,19],[107,114,124,25],[117,122,128,20]],.59);
}

function bodyDetails(b,d){
  for(const s of [-1,1]){
    const paint=s>0?"right-panel":"left-panel";
    // The intake sits on a broad black shoulder joined to the tank and the
    // radiator. The open mouth faces forwards and has a deep, dark return.
    strip(d,"cbGraphite",[
      [[448,104,28],[462,102,39],[476,107,45],[487,114,45],[500,121,42],[510,129,41]],
      [[449,111,35],[464,111,46],[479,117,51],[490,123,50],[503,128,48],[514,131,45]],
      [[448,129,34],[464,138,45],[477,145,44],[490,151,42],[504,155,39],[518,156,38]]
    ],s,paint);
    strip(d,paint,[
      [[461,134,28],[477,129,40],[495,129,48],[511,129,51],[523,130,50]],
      [[458,142,31],[469,141,46],[488,139,54],[507,135,56],[526,132,50]],
      [[460,158,32],[469,167,48],[489,172,52],[509,176,50],[522,177,42]],
      [[471,176,28],[481,178,36],[496,180,42],[508,182,42],[518,182,37]]
    ],s);
    strip(d,"cbShadow",[
      [[524,131,49],[525,140,49],[523,151,47],[521,164,44],[518,178,40]],
      [[526,132,36],[529,141,37],[527,152,36],[524,165,34],[522,178,30]]
    ],s,paint,17);
    d.grid("cbShadow",2,6,(u,v)=>[525-5*v,134+41*v,(28+u*17)*s],paint);
    for(let j=0;j<6;j++)d.rod("cbCast",[525-j*.7,139+j*6,32*s],[525-j*.7,139+j*6,43*s],.65,.65,7,paint);
    const badge=b.add("cbSideWord",new THREE.PlaneGeometry(15*unit,4.5*unit),paint);badge.position.copy(at([488,167,54*s]));badge.rotation.y=s>0?0:Math.PI;
  }
  // Front mudguard covers only the upper sector of the naked 17-inch wheel.
  const outline=curve([[530,268,11],[545,246,20],[563,228,22],[591,217,23],[614,215,24],[640,217,23],[660,225,15],[666,228,5]]);
  d.grid("fender",36,16,(u,v)=>{const p=outline.getPoint(u),n=2*v-1;return[p.x,p.y+6*n*n,n*p.z]},"fender");
  for(const s of [-1,1]){
    d.grid("fender",30,3,(u,v)=>{const a=outline.getPoint(u);return[a.x,a.y+6+v*(.8+2.4*Math.sin(u*Math.PI)),s*(a.z-v*.9)]});
    d.skin("fender",[[531,270],[549,245],[567,229],[588,225],[588,239],[584,252],[575,265],[568,280],[562,284],[560,263]],s,()=>24,{n:3,thickness:2});
  }
  d.loft("cbShadow",[[546,241,249,8],[553,236,245,16],[573,227,237,18],[589,223,232,16],[597,223,230,13]],.66);
  d.loft("cbShadow",[[13,173,182,5],[22,167,184,11],[57,160,172,10],[100,147,157,10],[137,139,149,13],[146,135,144,15]],.54);
  d.grid("cbShadow",2,2,(u,v)=>[22-24*v,175+49*v,(u-.5)*48]);
  for(const s of [-1,1]){
    d.rod("cbShadow",[18,175,12*s],[16,178,39*s],2.1,2.2,10);
    d.oval("cbClear",[14,178,42*s],[5,2.7,5],undefined);
    d.disc("cbShadow",14,215,19*s,8.5,2.3,24);
    d.disc("cbRed",14,215,20.8*s,6.6,1.5,24);
  }
}

function lampsAndControls(b,d){
  // The new headlight is tall with flat sides, a perimeter light ring and
  // a split optic; it is not the earlier circular Neo Sports Café headlamp.
  const loop=curve([[0,-31,0],[13,-30,0],[23,-26,0],[28,-16,0],[29,-1,0],[27,14,0],[22,24,0],[12,29,0],[0,30,0],[-12,29,0],[-22,24,0],[-27,14,0],[-29,-1,0],[-28,-16,0],[-23,-26,0],[-13,-30,0],[0,-31,0]]);
  const lens=(t,scale,depth)=>{const a=loop.getPoint(t),h=a.y*scale;return[573+.17*h+depth,140+h,a.x*scale]};
  for(const [key,r1,dep,r2,dep2] of [["cbShadow",.57,-27,1.10,-8],["cbGraphite",1.10,-8,1.09,-1],["nose",1.09,-1,1.00,1],["cbLed",1.00,1,.94,1.5],["cbShadow",.94,1.5,.88,-.3],["cbLens",.88,-.3,.01,.9]]){
    d.grid(key,64,5,(u,v)=>lens(u,THREE.MathUtils.lerp(r1,r2,v),THREE.MathUtils.lerp(dep,dep2,v)),"nose");
  }
  // Two optical chambers separated by the black transverse bridge across the face.
  for(const [y,half,h] of [[128,16,6.3],[146,18,5.5]]){
    d.grid("cbClear",16,5,(u,v)=>{const z=(2*u-1)*half;
      return [575.3+(y-140)*.17 + .9*Math.sin(Math.PI*u),y+(2*v-1)*h+.012*z*z,z];},"nose");
    for(let j=-4;j<=4;j++){
      const z=j*3.1;
      d.rod("cbMetal",[575+(y-140)*.17,y-h+1,z],[576+(y-140)*.17,y+h-1,z+.5],.32,.32,6,"nose");
    }
    d.rod("cbSteel",[576+(y-140)*.17,y-h,-half*.82],[576+(y-140)*.17,y-h,half*.82],.70,.70,8,"nose");
  }
  d.grid("cbShadow",12,4,(u,v)=>[576+(v-0.5)*1.2,137+v*4.8,(2*u-1)*23],"nose");
  for(const s of [-1,1]){
    d.rod("cbGraphite",[518,134,28*s],[555,139,29*s],3.1,3.1,12);
    d.rod("cbShadow",[530,113,29*s],[536,112,51*s],1.9);
    d.oval("cbClear",[537,112,55*s],[5.7,2.5,4.8]);
  }
  d.loft("cbShadow",[[490,87,93,5],[500,82,94,14],[517,85,98,24],[535,92,104,22],[544,98,104,7]],.58);
  d.oval("cbLCD",[512,86,0],[9,1.8,21],[0,0,-.25]);
  for(const s of [-1,1]){
    d.tube("cbGraphite",[[511,99,0],[504,86,21],[489,76,42],[479,73,64]].map(x=>side(x,s)),2.9,18);
    d.rod("cbRubber",[480,73,54*s],[463,74,104*s],4.3,4.1,16);
    for(let j=0;j<10;j++){const f=j/10;d.rod("cbRubber",[479-16*f,73+f,(58+43*f)*s],[478.5-16*f,73+f,(59+43*f)*s],4.45,4.4,14);}
    d.rod("cbGraphite",[463,74,103*s],[460,74,110*s],4.3,4.2,12);
    d.oval("cbShadow",[480,71,51*s],[5.8,5.5,6.5]);
    d.tube("cbGraphite",[[490,71,47],[487,63,57],[473,64,87],[464,66,105]].map(x=>side(x,s)),1.4,18);
    d.tube("cbGraphite",[[484,72,53],[490,56,60],[493,44,73],[495,36,84]].map(x=>side(x,s)),1.2,19);
    strip(d,"cbShadow",[
      [[497,31,78],[497,19,81],[493,9,86],[487,3,92],[486,3,95]],
      [[501,35,80],[504,27,87],[501,18,96],[494,9,105],[487,5,108]],
      [[494,42,81],[499,42,89],[499,35,100],[494,22,108],[488,8,108]]
    ],s,"cbShadow",16);
    strip(d,"cbMirror",[
      [[495,31,80],[495,21,83],[491,11,89],[486.5,6,95],[486,6,96]],
      [[493,37,82],[495,35,91],[495,29,99],[490,18,105],[486,7,106]]
    ],s,"cbMirror",15);
  }
}

export function createCb650r2025StudioBike(){
  const b=studioBuilder();materials(b);
  const d=rallyTools(b,at,unit);buildCb650Running(b,d,at,unit);
  frame(b,d);tankAndSeats(b,d);bodyDetails(b,d);lampsAndControls(b,d);
  b.finish();b.root.name="Honda CB650R E-Clutch 2025 · Pearl Smoky Gray";
  return {root:b.root,parts:b.parts,dispose:b.dispose,description:"Reconstrucción exterior de la CB650R E-Clutch estadounidense de 2025 en Pearl Smoky Gray. El depósito, el faro y las tomas se trazaron a partir de fotografías del modelo; su batalla es de 57 pulgadas."};
}
