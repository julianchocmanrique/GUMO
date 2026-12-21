import { componentTools } from "./mechanical-tags.js";
import * as THREE from "./vendor/three.module.js";

const TAU=2*Math.PI;

// Both cast wheels are 17 inch with different tyre sections. Rear drive is by
// chain on the rider's left; the E-Clutch motor and short exhaust are on the right.
function wheel(b,drawing,at,unit,front){
  let d = drawing;
  const x=front?615:129,y=front?316:313, r=(front?.2999:.3149)/unit,
    half=(front?.060:.090)/unit, bead=.2159/unit, rim=front?"front-rim":"rear-rim";
  const polar=(rr,a,z)=>[x+rr*Math.cos(a),y-rr*Math.sin(a),z];
  function ring(k,section){
    const g=new THREE.LatheGeometry(section.map(([rr,z])=>new THREE.Vector2(rr*unit,z*unit)),84);
    g.rotateX(Math.PI/2);const m=b.add(k,g);m.position.copy(at([x,y,0]));
  }
  const tireId = front ? "front-tire" : "rear-tire";
  b.mechanic(tireId, () => ring("cbRubber",[[bead-1,-half*.72],[bead+1,-half*.84],[bead+7,-half],[r-8,-half*.94],[r-3,-half*.64],[r-.4,-half*.25],[r,0],[r-.4,half*.25],[r-3,half*.64],[r-8,half*.94],[bead+7,half],[bead+1,half*.84],[bead-1,half*.72],[bead-1,-half*.72]]));
  ring(rim,[[bead+1,-half*.80],[bead+2,-half*.76],[bead+1,-half*.72],[bead-3,-half*.67],[bead-5,-half*.44],[bead-5,half*.44],[bead-3,half*.67],[bead+1,half*.72],[bead+2,half*.76],[bead+1,half*.80],[bead-2,half*.77],[bead-7,half*.40],[bead-7,-half*.40],[bead-2,-half*.77],[bead+1,-half*.80]]);
  for(const s of [-1,1]){
    const vv=[],ii=[];
    for(let i=0;i<39;i++)for(let j=0;j<=8;j++){
      const f=j/8,z=s*(.12+.75*f)*half,rr=r-.25-4.9*f*f+.12;
      for(const e of [-.0035,.0035]){const a=TAU*(i+(s>0?.38:0))/39+f*.072+f*f*.042+e;vv.push(...at(polar(rr,a,z)).toArray())}
      if(j<8){const k=(i*9+j)*2;ii.push(k,k+1,k+3,k,k+3,k+2)}
    }
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(vv,3));g.setIndex(ii);g.computeVertexNormals();b.mechanic(tireId, () => b.add("cbShadow",g));
  }
  for(let i=0;i<5;i++){
    const a=i*TAU/5+.24;
    d.rod(rim,polar(9,a,0),polar(36,a+.18,0),3.8,2.7,9);
    for(const sign of [-1,1])
      d.tube(rim,[polar(31,a+.15,0),polar(45,a+.19+sign*.11,1),polar(62,a+.19+sign*.20,1.7),polar(bead-4,a+.15+sign*.25,1.8)],2.05,14);
  }
  d.disc(rim,x,y,0,10.7,half*1.65,32);
  for(const s of front?[-1,1]:[1]){
    const discId = front ? (s < 0 ? "front-disc-left" : "front-disc-right") : "rear-disc";
    d = componentTools(b, drawing, discId);
    const z=s*(half*.82+2), outer=(front?.155:.12)/unit,inner=outer-8.4;
    const sh=new THREE.Shape();sh.absarc(0,0,outer*unit,0,TAU,false);
    const bore=new THREE.Path();bore.absarc(0,0,inner*unit,0,TAU,true);sh.holes.push(bore);
    for(let i=0;i<45;i++){const a=i*TAU/45,rr=(outer-2-(i%3)*1.8)*unit;
      const h=new THREE.Path();h.absarc(rr*Math.cos(a),rr*Math.sin(a),unit*.86,0,TAU,true);sh.holes.push(h)}
    const g=new THREE.ExtrudeGeometry(sh,{depth:.0015,bevelEnabled:false,curveSegments:5});
    b.mechanic(discId, () => b.add("cbRotor",g)).position.copy(at([x,y,z]));
    for(let j=0;j<7;j++){
      const a=j*TAU/7+.1,rs=front?"cbCast":"cbMetal";
      d.rod(rs,polar(9,a,z),polar(inner+2,a+.33,z),3.3,2.8,10);
      const [bx,by]=polar(inner+1,a+.33,z);
      d.disc("cbSteel",bx,by,z+s*.5,1.65,1.5,12);
    }
    d.disc("cbCast",x,y,z,10,3.3,32);
    d.disc("cbMetal",x,y,z+s*2,5.6,2.6,6);
  }
  if(!front){
    d = componentTools(b, drawing, "drivetrain");
    d.disc("cbChain",x,y,-half-1,24,1.8,42);
    for(let i=0;i<8;i++){const [xx,yy]=polar(16,i*TAU/8,-half-1);d.disc("cbShadow",xx,yy,-half-2.3,4.2,1,14)}
    const points=[[331,258,-32],[129,286,-31],[112,293,-31],[105,308,-31],[106,323,-31],[117,335,-31],[135,337,-31],[329,293,-32],[342,283,-32],[341,270,-32],[331,258,-32]];
    for(let j=0;j<points.length-1;j++)d.rod("cbChain",points[j],points[j+1],1.7,1.7,10);
  }
}

function engine(b,drawing){
  let d = componentTools(b, drawing, "engine");
  d.loft("cbEngine",[[291,244,258,17],[304,232,292,41],[329,219,314,49],[365,215,331,54],[394,219,337,50],[424,232,326,42],[444,247,311,35],[454,251,281,18]],.58);
  // Transversely mounted, forward-canted inline-four and its visible coolant passages.
  for(const z of [-40,-14,14,40]){
    d.rod("cbGraphite",[379,294,z],[444,206,z],15,15.8,12);
    for(let j=0;j<10;j++){
      const t=j/10,x=390+t*49,y=278-t*66;
      d.rod("cbCast",[x,y,z],[x+1.6,y-2.2,z],15.7,15.7,14);
    }
  }
  d.rod("cbBronze",[446,207,-56],[446,207,56],15,15,8);
  d.rod("cbEngine",[436,213,-57],[436,213,57],9,9,8);
  // The outer water jackets are broad cast sides, with longitudinal ribs and a
  // bronze cam-cover end plate above the near-vertical block of the four.
  d.loft("cbEngine",[[371,229,299,27],[393,210,292,43],[421,192,269,48],[444,188,242,50],[464,197,226,46],[473,209,224,32]],.6);
  for(const s of [-1,1]){
    const jacket=[[371,281],[382,252],[405,211],[423,194],[447,193],[467,206],[466,217],[448,240],[419,282],[404,295],[386,296]];
    d.skin("cbEngine",jacket,s,(x,y)=>51.8+2.8*Math.cos((y-239)/45),{thickness:8,n:5});
    const head=[[415,205],[420,193],[430,189],[447,190],[465,198],[472,205],[469,215],[457,218],[450,209],[430,202],[425,212]];
    componentTools(b, drawing, "engine-head").skin("cbBronze",head,s,()=>55.2,{thickness:8,n:4});
    for(const [x,y] of [[424,200],[464,209],[401,246],[387,276],[420,270],[440,230]])d.disc("cbGraphite",x,y,57*s,2.15,1.7,9);
    for(let i=0;i<4;i++)
      d.tube("cbCast",[[420+i*7,210+i*.6,55],[410+i*6.5,231+i*.8,55.4],[400+i*6,252+i,56],[389+i*6,274+i*.8,54]].map(p=>[p[0],p[1],p[2]*s]),1.1,20);
    for(let i=0;i<3;i++)d.tube("cbGraphite",[[405-i*5,230+i*9,55.7],[417-i*6,236+i*8,56.2],[435-i*6,241+i*8,55.6]].map(p=>[p[0],p[1],p[2]*s]),.7,10);
    d.rod("cbShadow",[444,202,35*s],[434,185,33*s],5.7,5,12);
  }
  d = componentTools(b, drawing, "engine-cover");
  // Bolt-on end covers, the right actuator casting and two servo cylinders.
  for(const s of [-1,1]){
    const cap=[[332,249],[343,236],[370,229],[389,235],[403,244],[414,265],[431,269],[439,282],[435,299],[421,309],[406,313],[398,326],[374,330],[353,322],[338,307],[331,283]];
    d.skin("cbBronze",cap,s,(x,y)=>55+5*Math.cos((x-381)/50)*Math.cos((y-276)/49),{n:5,thickness:7});
    d.disc("cbBronze",s>0?414:378,s>0?291:284,59*s,s>0?18:27,4,46);
    d.disc("cbDarkBronze",s>0?414:378,s>0?291:284,62*s,s>0?12.8:21,3,42);
    d.disc("cbGraphite",s>0?414:378,s>0?291:284,64*s,s>0?6.9:10,2,30);
    for(const [x,y] of [[340,254],[356,239],[381,237],[405,250],[430,276],[432,297],[412,310],[392,323],[363,320],[345,306],[335,277]])
      d.disc("cbMetal",x,y,61*s,1.7,1.7,8);
  }
  const gear=[[345,258],[348,245],[380,225],[389,226],[395,235],[394,244],[408,259],[399,270],[390,272],[373,263],[356,271]];
  d.skin("cbBronze",gear,1,(x,y)=>65+1.5*Math.cos((x-377)/32),{n:5,thickness:8});
  for(const [y,z] of [[254,69],[247,66]])d.rod("cbDarkBronze",[351,y,z],[379,y-15,z],3.6,3.6,14);
  d.rod("cbBronze",[376,245,69],[395,266,68],4.8,5.2,12);
  d.tube("cbDarkBronze",[[347,273,64],[350,289,65],[360,301,66],[373,307,65],[389,311,63],[402,309,62]],1.5,22);
  d.tube("cbDarkBronze",[[351,264,66],[360,269,67],[373,272,68],[384,273,69]],1.05,14);
  d.tube("cbGraphite",[[391,230,61],[393,220,57],[402,213,52],[409,205,45]],1.3,14);
  d.tube("cbShadow",[[413,312,44],[413,324,40],[395,334,37],[361,335,29],[348,326,27]],2,18);
  for(const [x,y] of [[349,255],[384,230],[397,261]])d.disc("cbMetal",x,y,69,1.5,1.6,8);
  d = componentTools(b, drawing, "exhaust");
  // All four primary headers leave separate ports and bend toward a common collector under the engine.
  for(const [i,z] of [-41,-14,14,41].entries()){
    const ofs=i*4.3;
    const pts=[[459,218,z],[464+ofs*.28,229,z],[466+ofs*.38,248,z+1],
      [456+ofs,281,z+4],[441+ofs*1.18,320+i*2,z+6],[430+ofs,331+i*4.8,z+9],
      [410+ofs*.55,337+i*5,z+10],[390,340+i*4.3,12+i*5],[368,347+i*2,13+i*4]];
    d.tube("cbHeader",pts,3.95,44);
    d.rod("cbDarkBronze",pts[0],pts[1],5.1,4.3,14);
  }
  d.rod("cbMetal",[335,352,14],[378,348,22],8,8,18);
  d.rod("cbMetal",[236,329,17],[342,352,14],10.5,10,20);
  const heat=[[219,326],[228,322],[244,318],[268,324],[299,336],[337,341],[358,342],[363,349],[359,361],[339,366],[309,365],[277,359],[249,352],[229,342]];
  d.skin("muffler",heat,1,(x,y)=>39+6*Math.sin((x-216)/150*Math.PI)+3*Math.cos((y-343)/26),{thickness:24,n:6});
  d.tube("cbGraphite",[[221,329,36],[232,322,39],[242,319,39]],2.8,14);
  for(const [x,y] of [[248,338],[328,358]])d.disc("cbSteel",x,y,46,1.6,1.6,8);
}

export function buildCb650Running(b,d,at,unit){
  b.mechanic("front-wheel", () => wheel(b,d,at,unit,true));
  b.mechanic("rear-wheel", () => wheel(b,d,at,unit,false));
  const swing = componentTools(b, d, "swingarm");
  const fork = componentTools(b, d, "front-suspension");
  for(const s of [-1,1]){
    const caliper = componentTools(b, d, s < 0 ? "front-caliper-left" : "front-caliper-right");
    const shape=[[123,309],[202,281],[260,261],[291,254],[305,256],[306,265],[279,288],[238,302],[184,313],[129,326],[116,323]];
    swing.skin("cbGraphite",shape,s,(x,y)=>34+(x-120)*.05,{thickness:12,n:5});
    swing.disc("cbMetal",129,313,37*s,5.4,3,6);
    fork.rod("cbGold",[514,106,31*s],[575,248,32*s],6.7,7.3,24);
    fork.rod("cbChrome",[574,244,32*s],[598,293,32*s],4.6,4.6,20);
    fork.rod("cbCast",[591,276,32*s],[615,318,30*s],6.9,6,16);
    fork.disc("cbAmber",580,291,39*s,6.5,2.7,24);
    caliper.oval("cbCast",[570,308,32*s],[8.2,13,4.5],[0,0,-.38]);
    caliper.tube("cbShadow",[[518,117,35*s],[555,181,33*s],[567,212,33*s],[569,249,38*s],[578,276,38*s],[571,301,36*s]],1.15,25);
    for(const [x,y] of [[574,301],[566,318]])caliper.disc("cbSteel",x,y,38*s,2.1,1.2,8);
  }
  for(const [x,y] of [[518,119],[536,156]])fork.rod("cbCast",[x,y,-35],[x,y,35],5.6);
  engine(b,d);
}
