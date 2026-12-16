import * as THREE from "./vendor/three.module.js";
import { studioBuilder } from "./r6-studio-model.js";
import { rallyTools } from "./kove-450-rally-geometry.js";
import { buildNinja500Chassis } from "./ninja500-chassis.js";

// ER500E profile, MY2025. The two axles are at 176.5 and 684.5 on an
// 850px reference. Mount the body on the 451 twin's 54.1-inch wheelbase.
const unit = 1.375 / 508;
const point = ([x, y, z]) => new THREE.Vector3((x - 430.5) * unit, .306 + (404 - y) * unit, z * unit);
const side = (p, s) => [p[0], p[1], p[2] * s];
const curve = points => new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, "centripetal");

function surface(d, material, rows, s, owner = material, steps = 24) {
  const rails = rows.map(curve);
  if (material === "tank") {
    const sections = Array.from({length:steps+1}, (_,i) =>
      new THREE.CatmullRomCurve3(rails.map(r => r.getPoint(i/steps)),false,"centripetal"));
    d.grid(material,steps,22,(u,v)=>side(sections[Math.round(u*steps)].getPoint(v).toArray(),s),owner);
    return;
  }
  for (let j = 0; j + 1 < rails.length; j++) {
    d.grid(material, steps, 6, (u, v) => side(rails[j].getPoint(u).lerp(rails[j+1].getPoint(u),v).toArray(),s),owner);
  }
}

function materials(b) {
  const black = {metalness:.41,roughness:.31,clearcoat:.49,clearcoatRoughness:.23};
  const satin = {metalness:.41,roughness:.45,clearcoat:.18};
  for (const [id,label,color,props] of [
    ["tank","Depósito Metallic Spark Black",0x292c2f,black],
    ["left-panel","Deflector izquierdo del depósito",0x24282b,black],
    ["right-panel","Deflector derecho del depósito",0x24282b,black],
    ["nose","Máscara del faro",0x292d30,black],["tail","Laterales del colín",0x404245,satin],
    ["fender","Guardabarros delantero",0x26292c,black],
    ["front-rim","Rin delantero",0x292b2d,satin],["rear-rim","Rin trasero",0x292b2d,satin],
    ["seat","Tapizado del asiento",0x27282c,{metalness:.035,roughness:.82,clearcoat:0}],
    ["muffler","Protector del silenciador",0xbabbbd,{metalness:.76,roughness:.32,clearcoat:.13}]
  ]) b.paint(id,label,color,props);
  for(const [id,color,metal,rough] of [
    ["zBlack",0x191d20,.2,.56],["zGraphite",0x3c4045,.46,.43],["zGray",0x55585c,.37,.48],
    ["zSilver",0xaaaeb2,.69,.35],["zGlint",0xd5d9da,.66,.25],["zLamp",0x667481,.48,.24],
    ["zFacet",0x909ca5,.60,.27],["zWindow",0x242c30,.49,.23],["zInk",0xa8acae,.21,.44],
    ["zGreen",0x4ca548,.27,.40],["zRed",0x9f2524,.29,.28],["zAmber",0xd0853c,.39,.31]
  ]) b.material(id,color,metal,rough);
  b.grain(b.mats.seat,11,5,.00019);
  b.decal("zBrand","Kawasaki","bold 116px Arial","#bfc0c1");
  b.decal("zTail","500","italic 112px Arial","#d2d5d4");
}

function lettering(b,key,textPos,width,height,s,owner,angle=0){
  const mesh=b.add(key,new THREE.PlaneGeometry(width*unit,height*unit),owner);
  mesh.position.copy(point(side(textPos,s)));mesh.rotation.order="YXZ";mesh.rotation.y=s>0?0:Math.PI;mesh.rotation.z=angle*s;
}

function body(b,d) {
  const tank = [
    [[362,226,0],[374,194,0],[405,168,0],[450,149,0],[477,151,0],[505,158,0],[534,174,0],[550,188,0]],
    [[363,231,18],[375,198,38],[405,173,49],[450,153,47],[477,155,48],[504,162,44],[532,179,34],[549,191,18]],
    [[365,238,34],[376,207,51],[404,184,63],[448,168,66],[476,169,64],[502,177,61],[528,187,44],[545,195,26]],
    [[375,246,37],[386,232,51],[410,223,61],[448,212,65],[475,204,63],[501,196,52],[526,194,36],[545,200,22]],
    [[380,246,17],[398,242,38],[419,239,44],[449,231,45],[477,220,42],[507,207,36],[526,201,29],[540,202,18]]
  ];
  d.loft("zBlack",[[365,222,244,20],[390,190,249,35],[434,175,245,44],[484,175,228,41],[529,185,212,25]],.67);
  for(const s of [-1,1]){
    surface(d,"tank",tank,s);
    // Wrap the tank wordmark to the shoulder so the lower edge follows the
    // folded flank in both the right and left views.
    const rails=tank.map(curve);
    d.grid("zBrand",22,5,(u,v)=>{
      const f=s>0?u:1-u;
      const station=.48+.25*f;
      const section=new THREE.CatmullRomCurve3(rails.map(r=>r.getPoint(station)),false,"centripetal");
      const p=section.getPoint(.56-.11*v+.065*f);
      return side([p.x,p.y,p.z+.48],s);
    },"tank");
    const panel = s>0 ? "right-panel" : "left-panel";
    const width=(x,y)=>68-0.0018*(x-536)**2-0.0024*(y-226)**2;
    d.skin(panel,[[472,207],[500,195],[525,197],[548,204],[575,213],[601,239],[621,258],[590,251],[554,249],[514,245],[491,239],[474,226]],s,width,{n:8,thickness:6});
    d.skin("zGraphite",[[474,222],[495,235],[528,244],[569,248],[620,258],[606,264],[586,267],[543,263],[511,267],[500,262]],s,(x,y)=>width(x,Math.min(y,246))-.7,{n:6,thickness:5,owner:panel});
    d.skin("zInk",[[510,202],[550,211],[575,214],[598,237],[606,249],[586,247],[572,223],[553,217]],s,width,{offset:.65,n:5,owner:panel});
    d.skin("zGreen",[[509,206],[552,215],[575,222],[588,247],[580,246],[570,226],[551,219]],s,width,{offset:1.05,n:5,owner:panel});
    // Thin Z side-panel emblem. Each face follows the deflector curvature.
    const mark=[[535,225],[550,226],[538,233],[550,236],[544,235],[532,233],[544,227],[534,227]];
    d.skin("zInk",mark,s,width,{offset:1.07,owner:panel,n:4});
    d.skin("zGray",[[345,253],[377,247],[419,241],[449,231],[469,224],[485,226],[501,242],[489,258],[471,277],[458,284],[427,285],[384,272],[362,268]],s,(x,y)=>44+7*Math.sin((x-340)/170*Math.PI),{n:6,thickness:8});
    d.skin("zBlack",[[284,263],[309,258],[338,253],[361,261],[383,278],[425,289],[453,290],[431,306],[401,321],[370,326],[348,313],[334,293],[304,282]],s,()=>41,{n:4,thickness:8});
  }
  // Front air-box bridge reaches the steering head behind the two side shrouds.
  d.loft("zBlack",[[506,179,204,24],[520,173,211,31],[535,177,211,32],[551,186,215,28],[571,196,218,24],[586,203,219,13]],.59);
  for(const s of [-1,1]){
    surface(d,"tank",[
      [[374,223,37],[386,205,51],[403,187,57],[417,180,59],[433,173,59]],
      [[375,228,39],[389,212,56],[405,196,62],[421,191,63],[443,190,61]],
      [[378,234,40],[394,226,52],[411,217,58],[431,211,62],[447,208,62]]
    ],s,"tank",20);
    d.tube("zGraphite",[[374,231,38],[396,231,51],[418,226,57],[447,217,61],[464,210,62]].map(p=>side(p,s)),.8,19,"tank");
    d.skin("zGraphite",[[376,319],[387,301],[413,287],[447,277],[470,278],[478,289],[462,301],[435,310],[410,315],[394,325]],s,()=>42,
      {n:4,thickness:5,holes:[[[416,301],[428,295],[451,286],[458,287],[445,296],[431,299]]]});
    for(const [x,y,r] of [[457,292,5.6],[388,318,2.6],[371,327,2.0]]) {
      d.disc("zBlack",x,y,44*s,r,1.7,14);d.disc("zSilver",x,y,45.5*s,r*.44,1.1,6);
    }
    // Cast edges, plugs and hoses visible outside the dark crankcase.
    d.skin("n5c-case",[[450,342],[458,320],[473,305],[505,305],[521,311],[514,321],[505,337],[496,354],[488,365],[475,360],[472,349]],s,()=>33,{n:4,thickness:6});
    for(let j=0;j<4;j++)d.tube("n5c-iron",[[462-j*2,322+j*6,33],[478-j*2,319+j*7,36],[501-j*2,323+j*6,35]].map(p=>side(p,s)),1.15,12);
    d.tube("zBlack",[[492,287,34],[511,284,37],[528,294,34],[532,311,35],[527,328,37]].map(p=>side(p,s)),2.7,17);
    d.tube("n5c-iron",[[474,348,36],[478,360,42],[481,375,48],[477,391,47]].map(p=>side(p,s)),2.15,18);
  }
  d.rod("zSilver",[461,151,0],[461,149.8,0],9,9,28);
  d.rod("zGraphite",[461,149.7,0],[461,149.2,0],6.6,6.6,24);
  // The rear trim blends into its compact two-level seat, with a narrow green
  // accent in the passenger panel, just above the LED tail light.
  d.loft("tail",[[117,152,156,5],[130,155,173,18],[160,163,190,27],[192,172,209,33],[223,184,229,38],[251,204,251,38],[279,225,268,39],[316,242,276,36],[350,245,265,29],[375,242,249,14]],.68);
  d.loft("seat",[[121,151,154,3],[135,147,160,21],[162,148,166,31],[195,151,175,35],[218,155,181,34],[234,164,188,28],[241,178,196,16]],.55);
  d.loft("seat",[[219,174,179,10],[237,182,202,25],[253,203,220,32],[275,216,238,36],[308,223,248,38],[338,224,252,39],[361,221,248,36],[380,215,240,28],[387,216,228,15]],.62);
  for(const s of [-1,1]){
    const tw=(x)=>22+(x-140)*.17;
    d.skin("zInk",[[143,162],[166,167],[199,181],[217,190],[228,203],[204,196],[194,183],[162,171]],s,tw,{offset:1.0,owner:"tail"});
    d.skin("zGreen",[[176,176],[205,187],[214,196],[206,193],[197,185]],s,tw,{offset:1.5,owner:"tail"});
    lettering(b,"zTail",[216,198,tw(216)+1.7],17,6,s,"tail",-.50);
  }
  d.loft("zRed",[[113,153,157,3],[120,153,165,16],[142,165,179,23],[154,173,183,18]],.65);
  d.loft("zBlack",[[65,211,218,5],[80,209,222,15],[114,204,225,15],[143,201,217,15],[165,194,206,14],[180,189,202,12]],.61);
  d.grid("zBlack",2,2,(u,v)=>[78-22*v,221+56*v,(u-.5)*49]);
  for(const s of [-1,1]){
    d.rod("zBlack",[91,215,s*11],[85,219,s*42],2.2,2.3,12);
    d.oval("zWindow",[84,219,s*46],[4.9,3.4,6.9]);
    d.rod("zBlack",[93,242,8*s],[93,251,24*s],2.8);
    d.disc("zBlack",93,252,26*s,8.6,3.0,25);d.disc("zRed",93,252,28*s,6.8,1.3,25);
  }
}

function cooling(d){
  // Visible upright alloy radiator, with folded fins and black end tanks.
  d.grid("zSilver",14,15,(u,v)=>[596-37*v,265+80*v,(u-.5)*107]);
  d.rod("zSilver",[596,265,-52],[596,265,52],2,2,10);
  d.rod("zSilver",[560,344,-50],[560,344,50],2,2,10);
  for(let j=0;j<28;j++){
    const t=j/27;d.rod("zGray",[596.4-37*t,267+76*t,-52],[596.4-37*t,267+76*t,52],.43,.43,8);
  }
  for(const s of [-1,1]){
    d.skin("zGraphite",[[579,263],[598,262],[587,292],[558,348],[549,346],[550,333],[564,287]],s,()=>54,{n:4,thickness:6});
    d.tube("zBlack",[[553,338,43],[545,348,42],[531,346,40],[518,330,37]].map(p=>side(p,s)),3.1,16);
  }
  d.loft("zBlack",[[553,318,344,39],[561,296,331,46],[573,276,311,47],[585,265,285,43]],.62);
}

function faceAndBars(b,d) {
  // In front view each eye is a separate, upward-swept trapezoidal optic.
  // The V between the eyes and the lower centre recess remain dark.
  for(const s of [-1,1]){
    surface(d,"nose",[
      [[611,159,0],[633,174,0],[655,194,0],[672,209,0]],
      [[605,154,20],[627,160,26],[650,178,32],[671,202,24]],
      [[601,163,31],[622,165,43],[648,178,48],[670,197,42]],
      [[602,178,31],[624,182,45],[646,190,48],[674,206,39]]
    ],s,"nose");
    surface(d,"zGraphite",[
      [[603,182,25],[629,188,37],[649,198,40],[667,214,27]],
      [[606,212,36],[627,222,47],[647,234,43],[672,226,27]],
      [[615,234,26],[636,244,39],[652,246,31],[672,231,18]]
    ],s,"nose");
    const eye=[
      [[673,213,1],[670,212,10],[667,207,24],[660,201,38],[651,199,44]],
      [[673,218,5],[673,220,12],[671,222,26],[665,217,37],[651,200,44]]
    ];
    surface(d,"zLamp",eye,s,"nose",22);
    for(let j=0;j<5;j++){
      const f=(j+1)/6,a=curve(eye[0]).getPoint(f),c=curve(eye[1]).getPoint(f+.025);
      d.rod("zFacet",side([a.x+.35,a.y+.5,a.z],s),side([c.x+.4,c.y-.3,c.z],s),.6,.82,8,"nose");
    }
    surface(d,"zSilver",[
      [[674,218,5],[674,221,13],[671,223,26],[665,218,37],[652,201,43]],
      [[673,219,5],[674,222,13],[671,225,26],[665,220,37],[652,202,43]]
    ],s,"nose");
    surface(d,"zGray",[
      [[674,219,2],[674,223,13],[671,226,25],[664,222,38],[649,208,45]],
      [[674,224,3],[672,233,14],[667,234,30],[659,228,40],[643,220,46]],
      [[667,230,2],[670,235,13],[662,238,29],[650,232,37],[634,227,41]]
    ],s,"nose");
    // The small meter cover sits above the headlight and tapers to its tip.
    surface(d,"zGraphite",[
      [[604,125,0],[622,137,0],[643,163,0],[658,187,0],[665,199,0]],
      [[602,125,15],[618,132,21],[641,157,27],[657,183,22],[665,198,5]],
      [[595,132,25],[611,137,33],[631,155,37],[647,181,31],[657,193,19]]
    ],s,"nose",22);
    for(const [x,y,z] of [[623,153,33],[635,172,33]])d.disc("zSilver",x,y,z*s,1.4,1.1,8);
    d.rod("zBlack",[589,170,s*24],[608,186,s*40],3.6,3.2,12);
    d.rod("zBlack",[597,157,s*25],[598,156,s*60],2,2.6,12);
    d.oval("zSilver",[599,155,s*65],[5.3,3.3,7.5]);d.oval("zAmber",[602,156,s*65],[2.8,2,4.4]);
    // Upright tubular handlebar, conventional levers and stem-mounted mirrors.
    d.tube("zGraphite",[[578,152,0],[573,147,23],[563,139,42],[551,140,64]].map(p=>side(p,s)),2.9,18);
    d.rod("zBlack",[551,141,s*58],[532,153,s*110],4.3,4.1,17);
    for(let j=0;j<10;j++)d.rod("zGraphite",[542-j*.9,147+j*.55,s*(82+j*2.6)],[541.7-j*.9,147.3+j*.55,s*(83+j*2.6)],4.2,4.2,12);
    d.oval("zBlack",[555,140,s*55],[5.4,5.1,6.5]);d.tube("zSilver",[[562,139,53],[557,137,63],[545,142,91],[537,143,112]].map(p=>side(p,s)),1.3,16);
    d.tube("zGraphite",[[551,142,52],[551,126,62],[551,116,71],[553,101,87],[551,96,94]].map(p=>side(p,s)),1.52,20);
    surface(d,"zBlack",[
      [[547,100,86],[541,94,92],[538,82,98],[536,69,104],[538,63,106]],
      [[554,100,88],[558,92,100],[563,79,114],[547,65,125],[540,62,122]],
      [[557,98,91],[559,95,101],[565,79,115],[550,69,127],[541,63,122]]
    ],s,"zBlack",18);
    surface(d,"zSilver",[
      [[546,96,90],[545,85,95],[540,70,100],[540,65,103]],
      [[553,96,94],[555,87,98],[559,77,107],[540,65,114]]
    ],s,"zSilver",14);
  }
  d.loft("zBlack",[[595,166,176,16],[615,164,224,32],[642,183,240,32],[659,198,241,22],[669,213,234,10]],.56);
  d.grid("zWindow",4,4,(u,v)=>[670+3*v,225+9*v,(u-.5)*23]);
  d.loft("zBlack",[[570,141,151,8],[579,132,148,24],[590,129,147,29],[598,134,149,22],[603,141,148,9]],.57);
  d.oval("zWindow",[585,134,0],[7,1.8,23],[0,0,.35]);
}

export function createZ5002025StudioBike(){
  const b=studioBuilder();materials(b);
  // Kawasaki's ER500E and EX500 share the 451 twin, steel trellis, wheelbase,
  // wheel/tyre sizes, conventional fork and 310/220-mm disc arrangement.
  buildNinja500Chassis(b);
  const d=rallyTools(b,point,unit);
  body(b,d);b.mechanic("cooling", () => cooling(d));faceAndBars(b,d);b.finish();
  b.root.name="Kawasaki Z500 ABS 2025 · ER500E";
  return {root:b.root,parts:b.parts,dispose:b.dispose,description:"Reconstrucción exterior de la Z500 ABS estadounidense de 2025, en Metallic Spark Black y Metallic Matte Graphenesteel Gray. La máscara, el depósito, los deflectores y el colín siguen los perfiles de fábrica de la ER500E."};
}
