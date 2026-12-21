import { componentTools } from "./mechanical-tags.js";
// Section coordinates refer to the right elevation used in nmax-2026-model.
import * as THREE from "./vendor/three.module.js";
import { coolingFan, coolingMaterials, radiatorCore } from "./studio-cooling.js";

const turn = 2 * Math.PI;

function wheel(b, drawing, at, unit, front) {
  let d = drawing;
  const x = front ? 487 : 124, y = front ? 311.4 : 308.0;
  const radius = (front ? 0.2421 : 0.2561) / unit;
  const half = (front ? 0.055 : 0.065) / unit;
  const bead = 0.1651 / unit;
  const rim = front ? "front-rim" : "rear-rim";
  function ring(key, section, angleCount = 72) {
    const points = section.map(([r,z]) => new THREE.Vector2(r*unit,z*unit));
    const g = new THREE.LatheGeometry(points, angleCount);
    g.rotateX(Math.PI/2);
    const mesh = b.add(key,g);
    mesh.position.copy(at([x,y,0]));
    return mesh;
  }
  const tireId = front ? "front-tire" : "rear-tire";
  b.mechanic(tireId, () => ring("tire", [[bead-1,-half*.77],[bead,-half*.88],[bead+4,-half],[radius-7,-half*.94],[radius-2.3,-half*.66],[radius-.4,-half*.3],[radius,0],[radius-.4,half*.3],[radius-2.3,half*.66],[radius-7,half*.94],[bead+4,half],[bead,half*.88],[bead-1,half*.77],[bead-1,-half*.77]]));
  // Broken water channels sweep progressively off the shoulder rather than
  // projecting road knobs above the scooter tire. They use narrow dark strips.
  for(const side of [-1,1]){
    const verts=[],indices=[];
    for(let i=0;i<37;i++){
      for(let j=0;j<=8;j++){
        const t=j/8,n=side*(.09+.77*t),z=n*half;
        const r=radius+.055-4.65*t*t;
        const angle=(i+(side===1?.38:0))*turn/37+.105*t+.045*t*t;
        for(const w of [-.0038,.0038]){
          const a=angle+w,q=at([x+r*Math.cos(a),y-r*Math.sin(a),z]);verts.push(q.x,q.y,q.z);
        }
        if(j<8){const k=(i*9+j)*2;indices.push(k,k+1,k+3,k,k+3,k+2);}
      }
    }
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();b.add("inner",g);
  }
  ring(rim,[[bead+1,-half*.77],[bead+1.6,-half*.73],[bead-1.2,-half*.59],[bead-4,-half*.52],[bead-5,-half*.34],[bead-5,half*.34],[bead-4,half*.52],[bead-1.2,half*.59],[bead+1.6,half*.73],[bead+1,half*.77],[bead-2,half*.76],[bead-6,half*.45],[bead-8,0],[bead-6,-half*.45],[bead-2,-half*.76],[bead+1,-half*.77]]);
  const polar = (r,a,z) => [x+r*Math.cos(a),y-r*Math.sin(a),z];
  for(const s of [-1,1]) {
    ring("sidewall", [[bead+5,s*half*.984],[bead+5.4,s*half*.99],[bead+5.7,s*half*.984]]);
  }
  // The cast wheel uses paired, tapered arms which fork near the rim.
  for(let i=0;i<6;i++){
    const a=i*turn/6+.1;
    for(const fork of [-1,1]){
      const p1=polar(8,a,0), p2=polar(26,a+.12,0),p3=polar(bead-3,a+.12+fork*.145,0);
      d.rod(rim,p1,p2,2.65,2.2,9);
      d.rod(rim,p2,p3,2.1,1.7,9);
    }
  }
  d.disc(rim,x,y,0,9,half*1.65,32);
  const rotorSide=front ? 1 : -1;
  const discId = front ? "front-disc" : "rear-disc";
  d = componentTools(b, drawing, discId);
  const z=rotorSide*(half*.78+1.5), outer=front?31.4:30.4;
  // Perforations are open holes through the annulus, with separate dark carrier arms.
  const shape = new THREE.Shape();
  shape.absarc(0,0,outer*unit,0,turn,false);
  const bore=new THREE.Path();bore.absarc(0,0,(outer-7.4)*unit,0,turn,true);shape.holes.push(bore);
  for(let i=0;i<30;i++){
    const a=i*turn/30, r=(outer-3+(i%2?1:-1))*unit;
    const hole=new THREE.Path();hole.absarc(r*Math.cos(a),r*Math.sin(a),.86*unit,0,turn,true);shape.holes.push(hole);
  }
  const rotor=b.mechanic(discId, () => b.add("rotor",new THREE.ExtrudeGeometry(shape,{depth:.0013,bevelEnabled:false,curveSegments:5})));
  rotor.position.copy(at([x,y,z]));
  for(let i=0;i<5;i++){
    const a=i*turn/5+.18;
    d.rod("carrier",polar(6,a,z),polar(outer-5,a+.26,z),3.1,2.2,9);
    const [px,py]=polar(outer-8.8,a+.23,z);d.disc("hardware",px,py,z+rotorSide*.55,1.55,1.5,12);
  }
  d.disc("hardware",x,y,z,5.8,3,24);
  d.disc("carrier",x,y,z+rotorSide*1.9,3.6,1.8,6);
  d = componentTools(b, drawing, front ? "front-caliper" : "rear-caliper");
  d.oval("caliper",[x+(front?-24:23),y-13,z+rotorSide*3],[5.3,9.2,3.9],[0,0,front?-.25:.24]);
}

function drivetrain(b,drawing) {
  let d = componentTools(b, drawing, "engine");
  // The engine and CVT housing pivot together; there is no exposed final-drive chain.
  d.oval("engine",[211,300,0],[35,26,26],[0,0,-.1]);
  d.rod("engine",[201,299,0],[244,276,0],17,12.5,16);
  for(let i=0;i<6;i++) d.rod("cast",[215+i*3.3,293-i*1.7,0],[216+i*3.3,292-i*1.7,0],17-i*.45,17-i*.45,18);
  const head = componentTools(b, drawing, "engine-head");
  head.loft("cast", [[231,268,284,10],[238,261,292,16],[249,256,289,16],[258,259,283,11]],0.57);
  head.rod("cast",[246,268,12],[246,268,17],9,8,18);
  for (const x of [236,255]) for (const y of [264,281]) head.disc("hardware",x,y,16,1.4,1,8);
  d = componentTools(b, drawing, "rear-suspension");
  for(const s of [-1,1]){
    const bot=[132,297,21*s],top=[153,204,31*s];
    d.rod("cast",bot,top,3.1,3.2,16);
    d.rod("chrome",[139,267,s*24],[149,222,s*29],1.8,1.8,12);
    const spring=[];
    for(let i=0;i<=88;i++){
      const t=i/88,a=t*turn*8.2;
      spring.push([139+12*t+4.8*Math.cos(a),269-51*t+1.1*Math.cos(a),s*(25+4*t)+4.9*Math.sin(a)]);
    }
    d.tube("spring",spring,1,84);
    for(const q of [bot,top])d.disc("hardware",q[0],q[1],q[2],3,3,12);
  }
  d = componentTools(b, drawing, "cvt");
  const left=-1;
  const cvtShape=[[91,294],[102,280],[132,268],[162,269],[180,272],[213,273],[235,283],[241,300],[233,317],[215,326],[188,325],[160,327],[136,327],[114,325],[99,319],[90,309]];
  const cvtZ=(x,y)=>34+3.2*Math.cos((x-163)/80)+2.5*Math.cos((y-300)/27);
  d.skin("engine",cvtShape,left,cvtZ,{thickness:13,n:6});
  d.oval("cast",[132,307,-38.2],[18.5,15.4,3]);
  d.oval("engine",[132,307,-40],[14,11.5,2]);
  d.tube("cast",[[151,314,-38],[177,312,-38],[209,311,-37],[226,304,-37]],1.4,18);
  for(const [x,y] of [[103,299],[112,317],[156,322],[186,321],[223,317],[233,293],[203,278],[166,275],[128,277]])d.disc("hardware",x,y,-cvtZ(x,y)-.5,1.4,1.8,8);
  const filter=[[82,256],[97,246],[122,240],[150,240],[182,244],[197,252],[199,261],[191,275],[168,280],[141,276],[117,270],[99,268],[83,263]];
  d.skin("polymer",filter,-1,(x,y)=>31+2.5*Math.cos((x-140)/60),{thickness:15,n:5});
  d.rod("polymer",[179,260,-27],[215,253,-18],6,4.8,16);
  d = componentTools(b, drawing, "swingarm");
  // Short swingarm and angular exhaust shield are visible on the right.
  d.skin("cast",[[117,305],[129,301],[180,302],[211,294],[221,302],[205,318],[174,324],[127,319]],1,()=>25,{thickness:8,n:3});
  d = componentTools(b, drawing, "exhaust");
  d.tube("exPipe",[[239,279,7],[239,307,14],[226,321,21],[207,321,28],[176,310,36],[148,297,39]],3.2,28);
  d.rod("engine",[65,251,37],[177,311,39],9.2,13.8,20);
  const sh=[[52,241],[55,237],[66,240],[85,247],[110,259],[150,276],[181,291],[189,299],[184,310],[176,315],[158,311],[121,296],[83,277],[58,260],[52,254]];
  const iz=(x,y)=>48.4+3.8*Math.cos((x-114)/70)+2.1*Math.cos((y-275)/30);
  d.skin("muffler",sh,1,iz,{thickness:11,n:5});
  d.skin("cast",[[56,242],[59,242],[66,248],[66,252],[62,254],[57,252]],1,(x,y)=>iz(x,y)+.45,{owner:"muffler",n:2});
  for(const [x,y] of [[71,252],[148,289],[177,302]])d.disc("hardware",x,y,iz(x,y)+.6,1.65,1.15,10);
  d = componentTools(b, drawing, "frame");
  for(const s of [-1,1]) {
    d.rod("spring",[195,323,17*s],[177,347,21*s],2.25);
    d.rod("spring",[177,347,21*s],[157,347,21*s],2);
  }
  d.rod("spring",[174,347,-21],[174,347,21],1.8);
}

export function buildNmaxRunning(b,d,at,unit) {
  b.mechanic("front-wheel", () => wheel(b,d,at,unit,true));
  b.mechanic("rear-wheel", () => wheel(b,d,at,unit,false));
  const fork = componentTools(b, d, "front-suspension");
  for(const s of [-1,1]){
    fork.rod("cast",[487,309,s*20],[471,263,s*21],5.6,5.7,16);
    fork.rod("chrome",[471,264,s*21],[448,202,s*22],3.6,3.6,20);
    fork.rod("polymer",[451,214,s*22],[431,154,s*20],5.7,5.5,16);
    fork.tube("spring",[[459,198,21*s],[459,225,23*s],[473,252,23*s],[465,284,24*s],[460,297,24*s]],.72,20);
  }
  fork.rod("cast",[448,201,-23],[448,201,23],4);
  drivetrain(b,d);
  radiator(b,d,at);
}


// BUB1 uses a right-side radiator mounted next to the unit-swing engine.
function radiator(b, drawing, at) {
  coolingMaterials(b);
  const core = (depth, down, width) => [213 + width, 276 + down, 37 + depth];
  b.mechanic("radiator", () => radiatorCore(b, {
    at: (q, y, w) => at(core(q, y, w)), width: 47, height: 35, depth: 6, rows: 19,
  }));
  const d = componentTools(b, drawing, "radiator");
  for (const x of [188,238]) d.rod("cool-rail", [x,256,37], [x,296,37], 3.2, 3.4, 14);
  d.rod("cast", [232,257,36], [232,252,36], 3.4, 4.1, 12);
  d.rod("hardware", [232,252,36], [232,250,36], 4.4, 4.2, 14);
  const cover = componentTools(b, drawing, "radiator-cover");
  for (const x of [186,240]) cover.rod("polymer", [x,256,41.6], [x,297,41.6], 2.1, 1.9, 12);
  for (const y of [255,264,274,284,296])
    cover.rod("polymer", [186,y,41.6], [240,y,41.6], 1.35, 1.45, 10);
  for (const x of [185,241]) for (const y of [266,288]) cover.disc("hardware",x,y,42,1.55,1.2,9);
  b.mechanic("mechanical-fan", () => {
    const fan = (q,y,w) => core(q-6,y,w);
    coolingFan(b, {
      at: (q,y,w) => at(fan(q,y,w)),
      rod: (key,a,end,r) => drawing.rod(key,fan(...a),fan(...end),r,r,12),
      radius: 17.5, blades: 7, motor: false,
    });
  });
  const hoses = componentTools(b, drawing, "coolant-hoses");
  hoses.tube("polymer", [[236,257,37],[231,247,30],[238,242,22],[252,254,17]], 2.8, 18);
  hoses.tube("inner", [[190,294,36],[191,302,26],[209,302,17],[226,284,15]], 2.5, 18);
}
