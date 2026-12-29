// Buildings and walls: geometry in tiles, façades drawn by one shader
import { inOcon } from './ocon.js';
import { byMouth, inCut, inFar, spans } from './pit.js';
import { openSquare } from './callao.js';
import { claim, heroShops } from './heroes.js';
import { POR, portrait, uPor } from './portraits.js';
import { courtShops } from './gerencia.js';
import { passageShops } from './pompidou.js';
import { muralWalls } from './soho.js';
import { steelEdge } from './coracha.js';
import { palaceBlock, byDrive } from './palacio.js';
import { T, U, lam, BOX, Buf, once } from './core.js';
import { Dressing, theme, quarter } from './dressing.js';
import { quayShops, PILLARS } from './muelle.js';
const TILE = 250;
export const ST = { modern: 0, old: 1, villa: 2, civic: 3, fort: 4, kiosk: 5, shed: 6, tile: 7, flat: 8, plain: 9, quay: 10, hedge: 11 };
class Bin { constructor() { this.p = new Buf(); this.n = new Buf(Int8Array); this.u = new Buf(); this.i = new Buf(Uint32Array); this.x = new Buf(Uint16Array); this.c = 0; } }
export class Quads {
  constructor() { this.b = new Map(); }
  bin(x, z) { const k = Math.floor((x - BOX.x0) / TILE) + 64 * Math.floor((z - BOX.z0) / TILE); let b = this.b.get(k); b || this.b.set(k, b = new Bin()); return b; }
  v(b, x, y, z, nx, ny, nz, u, v, l, h, st, fl, seed) { b.p.push(x, y, z); b.n.push(nx * 127, ny * 127, nz * 127, 0); b.u.push(u, v); b.x.push(Math.min(65535, l * 32), Math.min(65535, h * 32), st + fl * 16, seed); return b.c++; }
  // vertical wall a->b, outside on the right-hand side of a->b seen from above (x right, z down)
  wall(ax, az, bx, bz, y0a, y0b, y1a, y1b, vb, st, seed = 0, fl = 0, h = 0, th = 0) {
    const L = Math.hypot(bx - ax, bz - az); if (L < .02) return; const nx = (bz - az) / L, nz = -(bx - ax) / L, b = this.bin(ax, az), w = (x, y, z, u) => this.v(b, x, y, z, nx, 0, nz, u, y - vb, L, h, st, Math.min(fl, 63) + 64 * th, seed);
    const A = w(ax, y0a, az, 0), B = w(ax, y1a, az, 0), C = w(bx, y1b, bz, L), D = w(bx, y0b, bz, L); b.i.push(A, B, C, A, C, D);
  }
  tri(a, b, c, st, seed, uv, h = 0) {
    let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); const l = Math.hypot(nx, ny, nz); if (l < 1e-5) return; let s = ny < 0 ? -1 : 1; nx *= s / l; ny *= s / l; nz *= s / l;
    const B = this.bin(a[0], a[2]), k = [a, b, c].map((p, i) => this.v(B, p[0], p[1], p[2], nx, ny, nz, uv[i][0], uv[i][1], 0, h, st, 0, seed)); s > 0 ? B.i.push(k[0], k[1], k[2]) : B.i.push(k[0], k[2], k[1]);
  }
  poly(rings, y, st, seed, h = 0) {
    const all = rings.flat(), ix = T.ShapeUtils.triangulateShape(rings[0].map(p => new T.Vector2(p[0], p[1])), rings.slice(1).map(r => r.map(p => new T.Vector2(p[0], p[1])))), b = this.bin(rings[0][0][0], rings[0][0][1]), k = all.map(p => this.v(b, p[0], y, p[1], 0, 1, 0, p[0], p[1], 0, h, st, 0, seed));
    for (const [i, j, l] of ix) { const A = all[i], B = all[j], C = all[l]; if (!A || !B || !C) continue; ((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])) < 0 ? b.i.push(k[i], k[j], k[l]) : b.i.push(k[i], k[l], k[j]); }
  }
  box(x, z, w, d, rot, y0, y1, st, seed, top = st, vb = y0) {
    const c = Math.cos(rot), s = Math.sin(rot), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * w / 2 * c - b * d / 2 * s, z + a * w / 2 * s + b * d / 2 * c]);
    for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; this.wall(a[0], a[1], b[0], b[1], y0, y0, y1, y1, vb, st, seed, 0, y1 - vb); } this.poly([q], y1, top, seed); return q;
  }
  meshes(mat) {
    const g = new T.Group(); for (const b of this.b.values()) {
      const o = new T.BufferGeometry(); o.setAttribute('position', new T.BufferAttribute(b.p.out(), 3)); o.setAttribute('normal', new T.BufferAttribute(b.n.out(), 4, true)); o.setAttribute('aU', new T.BufferAttribute(b.u.out(), 2)); o.setAttribute('aI', new T.BufferAttribute(b.x.out(), 4)); o.setIndex(new T.BufferAttribute(b.c > 65535 ? b.i.out() : Uint16Array.from(b.i.out()), 1));
      o.computeBoundingSphere(); for (const k in o.attributes) once(o.attributes[k]); once(o.index); const m = new T.Mesh(o, mat); m.castShadow = m.receiveShadow = true; g.add(m);
    } this.b.clear(); return g;
  }
}

export function facadeMaterial() {
  return lam({ side: T.DoubleSide }, {
    u: { uPor },
    vp: 'attribute vec2 aU;attribute vec4 aI;varying vec2 vU;varying vec3 vW;varying vec3 vN0;flat varying vec4 vI;',
    v: 'vU=aU;vI=aI;vW=transformed;vN0=normal;',
    fp: /* glsl */`flat varying vec4 vI;uniform highp sampler2D uPor;vec4 pt(int i){return texelFetch(uPor,ivec2(i,int(vI.w+.5)),0);}bool bit(float m,float b){return mod(floor(m/exp2(b)+.0001),2.)>.5;}uniform vec3 uEye;uniform float uDet;float im(float x,float y){return x-y*floor((x+.5)/y);}
    float brick(vec2 p,float a,out float id){float r=floor(p.y/.075);vec2 b=vec2(p.x/.26+fract(r*.5),p.y/.075),f=fract(b);id=h21(floor(b));return max(1.-smoothstep(.03,.03+a*4.,min(f.x,1.-f.x)*.26*4.),1.-smoothstep(.05,.05+a*14.,min(f.y,1.-f.y)))*clamp(1.-a*16.,0.,1.);}
    varying vec2 vU;varying vec3 vW;varying vec3 vN0;
    float bx(float x,float lo,float hi,float w){return smoothstep(lo-w,lo+w,x)-smoothstep(hi-w,hi+w,x);}
    vec3 street(float s,float k){ // colours read from photographs of each street
      if(k<1.5){return s<.28?vec3(.80,.70,.50):s<.5?vec3(.82,.77,.66):s<.66?vec3(.58,.59,.48):s<.82?vec3(.78,.55,.31):vec3(.85,.82,.75);}
      if(k<2.5){return s<.4?vec3(.84,.74,.52):s<.7?vec3(.86,.80,.67):s<.85?vec3(.80,.62,.38):vec3(.84,.82,.77);}
      if(k>3.5){
        if(k<4.5)return s<.2?vec3(.80,.50,.38):s<.4?vec3(.82,.63,.36):s<.6?vec3(.84,.81,.74):s<.74?vec3(.77,.42,.33):s<.86?vec3(.62,.70,.72):vec3(.80,.72,.52);
        if(k<5.5)return s<.4?vec3(.78,.74,.66):s<.6?vec3(.80,.68,.46):s<.75?vec3(.60,.57,.52):s<.88?vec3(.72,.50,.38):vec3(.84,.82,.77);
        if(k<6.5)return s<.45?vec3(.86,.84,.79):s<.62?vec3(.83,.63,.20):s<.76?vec3(.68,.25,.18):s<.9?vec3(.82,.74,.56):vec3(.70,.74,.74);
        return s<.34?vec3(.52,.27,.17):s<.5?vec3(.62,.36,.22):s<.72?vec3(.80,.73,.58):s<.84?vec3(.66,.22,.18):vec3(.84,.81,.74);}
      return s<.17?vec3(.72,.24,.11):s<.36?vec3(.84,.60,.28):s<.52?vec3(.85,.80,.70):s<.64?vec3(.81,.67,.42):s<.76?vec3(.77,.42,.28):s<.88?vec3(.60,.67,.64):vec3(.83,.52,.38);}
    vec3 pick(float s,float k){ // painted façades of the old town
      if(k<1.){ if(s<.30)return vec3(.80,.76,.68); if(s<.46)return vec3(.74,.66,.54); if(s<.58)return vec3(.66,.60,.53); if(s<.72)return vec3(.56,.345,.225); if(s<.84)return vec3(.72,.60,.42); return vec3(.60,.56,.52); }
      if(k<2.){ if(s<.16)return vec3(.80,.60,.33); if(s<.30)return vec3(.82,.75,.61); if(s<.42)return vec3(.62,.285,.17); if(s<.56)return vec3(.85,.81,.73); if(s<.68)return vec3(.80,.52,.38); if(s<.78)return vec3(.83,.69,.44); if(s<.86)return vec3(.60,.65,.63); if(s<.94)return vec3(.72,.42,.35); return vec3(.56,.60,.47); }
      if(k<3.){ return s<.62?vec3(.86,.83,.77):s<.8?vec3(.80,.66,.45):vec3(.74,.50,.36); }
      return vec3(.78,.67,.49); }
    `,
    f: /* glsl */`{
    float st=floor(mod(vI.z+.5,16.)),fz=floor((vI.z+.5)/16.),th=floor((fz+.5)/64.),fl=fz-th*64.,H=vI.y/32.,L=vI.x/32.;float sd=im(vI.w,101.)/101.,s2=im(vI.w*3.,97.)/97.,s3=im(vI.w*7.+13.,89.)/89.;
    vec2 uv=vU;float a=max(max(length(dFdx(uv)),length(dFdy(uv))),.002);
    vec2 lu=lightUV(vW.xz+vN0.xz*2.2);vec3 lt=texture2D(uLight,lu).rgb;
    float n1=texture2D(uNoise,vec2(uv.x*.05+sd*7.,uv.y*.016)).r,n2=texture2D(uNoise,uv*.31+sd).a;
    vec3 col=vec3(.7),em=vec3(0.);float up=uv.y;float occ=mix(mix(.45,1.,lt.r),1.,clamp(up/14.,0.,1.));
    vec3 V=normalize(cameraPosition-vW);float dist=distance(cameraPosition,vW);
    vec3 warm=vec3(1.,.66,.33);bool por=th==8.;vec4 p0=vec4(0.),p1=p0,p2=p0,p3=p0,p6=p0;if(por){p0=pt(0);p1=pt(1);p2=pt(2);p3=pt(3);p6=pt(6);if(abs(L-p6.x)>.12)p3.xy=vec2(p3.x>65000.?p3.x:0.,0.);}
    if(st<4.||st==5.){
      col=por?p0.rgb:th>.5?street(sd,th):pick(sd,st);bool old=st==1.||st==3.;float dE=distance(uEye.xz,vW.xz),farE=st==1.?smoothstep(uDet-14.,uDet-2.,dE):1.;bool bri=st==1.&&!por&&(th==2.||th==1.&&s3>.62||th<.5&&s3>.86);bool mez=por?p0.a>1.5:th==1.&&fl>4.;
      float G=old?4.05:3.9,F=3.15;col*=.93+.14*n1;
      if(L>(st==1.?.95:1.7)&&up>0.&&up<H-.2&&(up<fl*F+.95||st==5.)){
        float bay=st==0.?mix(2.9,4.,s2):st==1.?mix(2.6,3.3,s2):st==3.?3.6:st==5.?2.4:3.4;if(por)bay=p1.a;float nb=max(1.,floor(L/bay));float cell=L/nb;
        float bi=floor(uv.x/cell),cu=uv.x-(bi+.5)*cell;bool gnd=up<G;float fi=gnd?0.:floor((up-G)/F)+1.,fv=gnd?up:up-G-(fi-1.)*F;
        float id=im(vI.w*5.+vI.x*3.+bi*131.+fi*379.,1009.)/1009.;float door=st==1.&&nb>1.&&bi==im(vI.w+vI.x,nb)?1.:0.;bool att=st==1.&&fi==fl-1.&&fl>3.&&!gnd,mz=mez&&fi==1.;float f0=mez?2.:1.;bool glz=st==1.&&nb>1.&&fl>2.&&!att&&!gnd&&!mz&&im(vI.w*13.+vI.x,7.)<(th==2.?5.:3.)&&bi==im(vI.w*11.+vI.x,nb);
        float hw=st==0.?min(cell*.36,.95+s3*.5):st==5.?cell*.43:min(cell*.30,.56);float y0=st==0.?(s3>.55?.15:.85):st==1.?(att?.95:fi-f0<2.?.12:.75):st==3.?.7:st==5.?.5:.9,y1=att?1.95:2.45;if(mz&&!por){hw=min(cell*.36,1.05);y0=.5;y1=2.4;}float ty=0.;if(por&&!gnd){vec4 p4=pt(4),p5=pt(5);float k=min(fi,p5.a-p6.z);ty=k<1.5?p4.x:k<2.5?p4.y:k<3.5?p4.z:k<4.5?p4.w:k<5.5?p5.x:k<6.5?p5.y:p5.z;if(p6.z>.5&&fi==fl-1.)ty=6.;att=ty==6.;glz=!att&&bit(p3.y,bi)&&fi>=p3.z&&fi<=p3.w;hw=ty<2.5?min(cell*.36,1.05):min(cell*.30,.56);y0=att?.95:ty==1.?.5:ty==3.?.75:.12;y1=att?1.95:ty==1.?2.4:2.45;}
        if(gnd){ if(st==0.||st==1.){hw=min(cell*.42,1.5);y0=.16;y1=2.86;if(door>.5){hw=min(cell*.3,.8);y0=.1;y1=3.1;}} else if(st==2.){y1=2.3;} else if(st==5.){y1=min(H-.7,2.7);} else {y1=3.1;hw=.75;y0=.9;} }
        if(st==5.&&!gnd){hw=0.;}
        // parallax: look past the reveal to a recessed pane
        vec3 Tn=normalize(vec3(-vN0.z,0.,vN0.x));float vz=max(abs(dot(V,vN0)),.18);vec2 off=vec2(-dot(V,Tn),-V.y)/vz*.2*step(a,.25);
        float w=a*.75;float ins=bx(cu,-hw,hw,w)*bx(fv,y0,y1,w);
        vec2 q=vec2(cu,fv)+off;float pane=bx(q.x,-hw,hw,w)*bx(q.y,y0,y1,w);
        // frame and mullion
        float fr=1.-bx(q.x,-hw+.07,-.035,w)*1.-bx(q.x,.035,hw-.07,w);fr=max(fr,1.-bx(q.y,y0+.07,y1-.07,w));fr=clamp(fr,0.,1.);
        vec3 Rf=reflect(-V,vN0);float fz1=.05+.95*pow(1.-clamp(abs(dot(V,vN0)),0.,1.),4.);
        vec3 glass=vec3(.045,.055,.065)*(.6+id);float lit=step(gnd&&st<2.?.25:.56,fract(id*7.3))*uNight;
        float cur=step(.5,fract(id*13.))*smoothstep(-.2,.2,abs(q.x)-hw*.45);glass=mix(glass,vec3(.42,.38,.32),cur*.55);
        vec3 fcol=st==1.?mix(vec3(.16,.22,.17),vec3(.30,.17,.10),step(.5,s2)):vec3(.72,.71,.68);if(st==3.)fcol=vec3(.27,.17,.11);if(por)fcol=p6.y<.5?vec3(.05,.055,.055):p6.y<1.5?vec3(.24,.13,.075):vec3(.74,.72,.67);
        vec3 op=mix(glass,fcol,fr*(a<.3?1.:.35));vec3 oe=skyBase(normalize(vec3(Rf.x,abs(Rf.y)+.05,Rf.z)))*fz1*(1.-fr)*.8*(1.-.6*cur)*mix(.35,1.,lt.r);
        vec3 lc=mix(warm,vec3(1.,.86,.62),fract(id*3.7));oe+=lit*lc*(1.-fr*.85)*(.35+.9*fract(id*5.1))*(gnd?.55:.62)*(.7+.5*smoothstep(y0,y1,q.y));
        if(gnd&&lit>0.&&st>1.5){float sh=abs(fract(q.y*1.5+id)-.5);float it=h21(floor(vec2(q.x*4.+id*50.,q.y*1.5+id)));oe*=mix(1.,(.45+.75*it)*(1.-.5*smoothstep(.44,.5,sh)),clamp(1.-a*4.,0.,1.));}
        // roller blind
        if(!gnd&&st!=1.&&st!=5.){float bl=y1-(y1-y0)*floor(fract(id*3.3)*4.)*.22;float b=step(bl,q.y);op=mix(op,vec3(.70,.67,.6)*(.86+.14*step(.5,fract(q.y*9.))),b);oe*=1.-b;}
        // shop fronts: a real depth behind the glass, with a window display, shelves, floor and ceiling lamps
        if(gnd&&st<2.&&door<.5){
          float k=fract(id*7.7);vec2 sq=vec2(floor(q.x*3.+id*40.),floor(q.y*2.2));vec3 rc=mix(vec3(.30,.20,.12),vec3(.62,.56,.46),h21(sq))*(.6+.5*smoothstep(0.,2.6,q.y));vec3 room=rc*mix(vec3(1.,.90,.76),vec3(1.,.97,.92),fract(id*3.7))*mix(.5,lit>0.?1.05:.07,uNight);
          vec3 fc=k<.3?vec3(.02,.05,.035):k<.6?vec3(.025,.025,.03):k<.8?vec3(.22,.10,.045):vec3(.62,.60,.55);float ft=max(1.-bx(q.x,-hw+.08,hw-.08,w),1.-bx(q.y,y0+.07,y1-.08,w));ft=max(ft,bx(q.y,2.26,2.33,w));ft=max(ft,bx(abs(q.x),.0,.03,w)*step(1.2,hw));ft=max(ft,step(q.y,y0+.42)*step(.35,k));
          op=mix(vec3(.02),fc,ft);oe=(room+skyBase(normalize(vec3(Rf.x,abs(Rf.y)+.05,Rf.z)))*fz1*.7*mix(.35,1.,lt.r))*(1.-ft);
        }
        if(door>.5&&gnd){op=vec3(.16,.08,.045)*(.7+.5*step(.12,abs(fract(q.y*1.4)-.5)));oe=vec3(0.);}
        vec3 jam=col*.55;op=mix(jam,op,pane);oe*=pane;
        // moulding round old openings
        if(old){float m=bx(cu,-hw-.17,hw+.17,w)*bx(fv,y0-.05,y1+.2,w)-ins;col=mix(col,min(col*1.18+.05,vec3(.9)),clamp(m,0.,1.)*.75);}
        // louvred shutters
        if(st==1.&&!gnd&&!att&&(por?ty>2.5&&p2.a>0.:!mz)&&!glz){float o=step(por?1.-p2.a:th==1.?.12:.4,fract(id*9.1));float sw=hw*.92;float sh=max(bx(cu,-hw-sw,-hw,w),bx(cu,hw,hw+sw,w))*bx(fv,y0,y1,w)*o*step(hw+sw,cell*.5);float sl=mix(.8,.62+.45*smoothstep(.2,.8,fract(fv*11.)),clamp(1.-a*14.,0.,1.));
          vec3 sc=por?p2.rgb:th==1.?vec3(.018,.065,.05):s2<.45?vec3(.12,.27,.20):s2<.75?vec3(.33,.19,.11):vec3(.78,.76,.70);col=mix(col,sc*sl,sh);if(o<.5&&id>.62){op=mix(op,sc*sl,pane);oe*=.12;}}
        float dr=gnd&&st<2.?step(.9,1.):0.;
        col=mix(col,op,ins);em+=oe*ins;
        // shop fronts: awnings and signs
        if(gnd&&(st==0.||st==1.)){float dF=st==1.?farE*(1.-door):1.;float aw=dF*bx(cu,-hw-.15,hw+.15,w)*bx(fv,2.55,3.1,w)*step(.45,fract(id*4.9));vec3 ac=fract(id*17.)<.35?vec3(.55,.10,.09):fract(id*17.)<.6?vec3(.10,.26,.20):fract(id*17.)<.8?vec3(.78,.72,.6):vec3(.12,.20,.36);float sr=step(.5,fract(cu*2.4));ac=mix(ac,mix(ac,vec3(.82,.79,.72),sr),step(.5,fract(id*23.))*clamp(1.-a*4.,0.,1.));col=mix(col,ac,aw);em*=1.-aw;em+=aw*ac*uNight*.35;col*=1.-.3*bx(fv,2.35,2.55,w)*bx(cu,-hw-.15,hw+.15,w);
          float sg=dF*bx(fv,3.02,3.5,w)*bx(cu,-hw*.75,hw*.75,w)*step(.8,fract(id*31.));col=mix(col,vec3(.12,.11,.11),sg);em+=sg*mix(warm,vec3(.5,.8,1.),step(.6,fract(id*37.)))*uNight*.8;}
        // balconies: slab, shadow and iron rail
        if(!gnd&&(st==1.&&y0<.3&&!glz||st==0.&&s3>.55||st==2.&&id>.6)){
          float bw=st==0.?cell*.47:por&&ty==5.?cell*.5:hw+(ty==2.?.15:.32);float in2=bx(cu,-bw,bw,w);
          float slab=in2*bx(fv,-.02,.13,w);
          float bars=st==0.?(s2>.5?1.:.0):0.;float rail=in2*bx(fv,.92,1.0,w);float bar=in2*bx(fv,.13,.95,w)*mix(.34,1.-smoothstep(.013,.013+w,abs(fract(cu/.13+.5)-.5)*.13),clamp(1.-a*14.,0.,1.));
          vec3 ic=st==1.?vec3(.05,.055,.05):vec3(.75,.73,.69);
          if(bars>.5){vec3 bc=mix(col,pick(sd,st)*1.05,1.);col=mix(col,s2>.75?vec3(.42,.55,.55):bc,in2*bx(fv,.1,1.,w));em*=1.-in2*bx(fv,.1,1.,w)*.9;}
          else{float ra=clamp(rail+bar,0.,1.)*(st==1.?smoothstep(.34,.37,dE/uDet):1.);col=mix(col,ic,ra*.92);em*=1.-ra*.9;}
          col=mix(col,vec3(.66,.61,.54),slab);em*=1.-slab;
          float shd=in2*(fv>2.72?smoothstep(2.6,3.15,fv):0.);col*=1.-.42*shd;
          // geraniums
          if(st==1.&&id>.55){float gx=texture2D(uNoise,vec2(uv.x*.9,uv.y*.9)).a;float gm=farE*in2*bx(fv,.72,1.2,.12)*step(.52,gx);col=mix(col,mix(vec3(.13,.27,.09),vec3(.68,.09,.13),step(.66,gx)),gm*clamp(1.-a*3.,0.,1.));}
        }
        if(glz&&farE>0.){float gx=bx(cu,-hw-.36,hw+.36,w)*bx(fv,.0,2.7,w);float gp=bx(abs(cu),.05,hw+.3,w)*bx(fv,.8,2.4,w)*(1.-bx(fv,1.82,1.92,w));col=mix(col,mix(vec3(.80,.77,.70),vec3(.10,.12,.14),gp),gx*farE);em*=1.-gx*farE;}
        // string courses
        if(old||st==0.){float lnn=bx(fv,-.02,.10,w)*step(1.,fi);col=mix(col,min(col*1.14,vec3(.9)),lnn*(old?.8:.35));col*=1.-.22*bx(fv,F-.14,F-.02,w)*step(1.,fi)*(old?1.:.4);}
        if(st==1.&&(gnd||mz)){ // ashlar on the lower storeys
          float r=floor(up/.46);vec2 bf=fract(vec2(uv.x/1.05+fract(r*.5),up/.46));float jo=max(1.-smoothstep(.012,.012+a*1.5,min(bf.x,1.-bf.x)*1.05),1.-smoothstep(.014,.014+a*1.5,min(bf.y,1.-bf.y)*.46))*clamp(1.-a*7.,0.,1.);vec3 sc=mix(vec3(.62,.55,.43),vec3(.70,.65,.55),s2)*(.9+.16*h21(vec2(floor(uv.x/1.05+fract(r*.5)),r+sd*50.)));if(por)sc=p1.rgb*(.94+.1*h21(vec2(floor(uv.x/1.05+fract(r*.5)),r)));sc*=1.-jo*.42;float msk=(1.-ins)*(th==4.?0.:th>.5||s3>.3?1.:0.)*(gnd&&farE>0.?1.-farE*bx(fv,2.5,3.5,w):1.);col=mix(col,sc*(.88+.24*n1),msk);}
        if(por)bri=bit(p3.x,bi)&&!att||p3.x>65000.;if(bri&&!gnd&&!mz){float bi2;float mo=brick(uv,a,bi2);vec3 bc=mix(vec3(.43,.17,.085),vec3(.56,.26,.14),bi2*clamp(1.-a*10.,0.,1.)*.8+n1*.3);bc=mix(bc,vec3(.62,.55,.45),mo*.7);float shw=y0<.9&&!att?hw*1.95:hw;float ba=(1.-ins)*bx(abs(cu),-1.,cell*.5-.17,w)*bx(fv,.2,F-.28,w)*(1.-bx(cu,-hw-.17,hw+.17,w)*bx(fv,y0-.05,y1+.2,w));float pan=th==2.?1.:1.;if(!(fract(id*9.1)>(por?1.-p2.a:th==1.?.12:.4)&&abs(cu)<shw&&fv>y0&&fv<y1))col=mix(col,bc,ba*pan);}
        if(gnd&&old&&st==3.){col=mix(col,vec3(.56,.51,.45),bx(up,-1.,.55,w)*(1.-ins)*.85);}
      }
      else if(st==1.&&!por&&L<=.95&&up<G+(mez?F:0.)&&up>0.){float r=floor(up/.46);float jo=1.-smoothstep(.014,.014+a*1.5,min(fract(up/.46),1.-fract(up/.46))*.46);col=mix(vec3(.62,.55,.43),vec3(.70,.65,.55),s2)*(1.-.42*jo*clamp(1.-a*7.,0.,1.))*(.86+.24*n1);}
      if(th==4.&&st==1.){float pe=texture2D(uNoise,vec2(uv.x*.13+sd,uv.y*.11+s2)).g*.65+n2*.35;float k=smoothstep(.56,.62,pe)*step(.35,s3);col=mix(col,vec3(.66,.58,.46)*(.8+.4*n2),k*.8);if(up<1.05)col*=mix(vec3(1.),s2<.5?vec3(.62,.55,.50):vec3(.55,.62,.70),smoothstep(1.05,1.0,up)*.8);}
      if(st!=5.){float c=bx(up,H-.05-(old?.45:.2),H+.05,a);if(up<H+.1){col=mix(col,min(col*1.15+.03,vec3(.9)),c*.8);}col*=1.-.25*bx(up,H-.85,H-.5,.1+a)*(old?1.:.0);}
      col*=1.-.22*smoothstep(.55,.9,n1)*smoothstep(H,H-6.,up)*.7;col*=.95+.1*n2*clamp(1.-a*3.,0.,1.);
      if(st==3.){float br=max(bx(fract(uv.y/.5),0.,.05,a),0.);col*=1.-br*.15*clamp(1.-a*5.,0.,1.);em+=col*warm*uNight*(.42*exp(-max(up,0.)/9.)+.1);}
    }else if(st==4.){
      // rubble bound with courses and corners of thin brick, as in the walls of the Alcazaba
      vec2 g=vec2(uv.x/.46,up/.33);g+=.35*(vec2(n1,n2)-.5);vec3 sto=vec3(.385,.285,.20);float near=clamp(1.-a*7.,0.,1.);
      if(near>0.){vec2 ig=floor(g),fg=g-ig;float d1=9.,d2=9.;vec2 id=ig;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 o=vec2(float(i),float(j)),c=ig+o;vec2 e=o+.5+.8*(vec2(h21(c+sd),h21(c+sd+19.7))-.5)-fg;float d=dot(e,e);if(d<d1){d2=d1;d1=d;id=c;}else if(d<d2)d2=d;}
        float q=h21(id+3.1),jo=1.-smoothstep(.02,.16,sqrt(d2)-sqrt(d1));vec3 s1=q<.3?vec3(.42,.30,.20):q<.55?vec3(.30,.225,.17):q<.8?vec3(.46,.36,.255):vec3(.36,.225,.16);s1*=.8+.4*h21(id+9.);sto=mix(sto,mix(s1,vec3(.45,.36,.26),jo*.75),near);}
      float rb=floor(up/.075),bj=max(1.-smoothstep(.012,.012+a,min(fract(up/.075),1.-fract(up/.075))*.075),1.-smoothstep(.01,.01+a,min(fract(uv.x/.3+rb*.5),1.-fract(uv.x/.3+rb*.5))*.3))*clamp(1.-a*22.,0.,1.);vec3 bk=mix(vec3(.43,.255,.17),vec3(.35,.20,.135),h21(vec2(floor(uv.x/.3+rb*.5),rb))*near+.5*(1.-near));bk=mix(bk,vec3(.47,.38,.28),bj*.6);
      float edg=min(uv.x,L-uv.x),qu=L>4.6&&abs(L-6.)>.7?step(edg,.42+.24*step(.5,fract(up/.9))):0.,band=step(fract(up/1.7),.13);col=mix(sto,bk,max(qu,band));col*=.80+.36*n1;col=mix(col,vec3(.47,.375,.27),smoothstep(.55,.8,n2)*.45);col*=.92+.2*n2;
      if(fl>0.&&L>5.&&H>4.){float cell=L/floor(L/4.);float cu=abs(uv.x-(floor(uv.x/cell)+.5)*cell);float ar=1.9+sqrt(max(.16-cu*cu,0.));float o=(1.-smoothstep(.4-a,.4+a,cu))*bx(up-1.6,0.,ar-.7,a)*step(.4,h21(vec2(floor(uv.x/cell),vI.w)));col=mix(col,vec3(.07,.055,.045),o);}
      em+=col*vec3(1.,.60,.28)*uNight*(1.0*exp(-max(up+1.,0.)/5.5)+.16);
    }else if(st==6.){
      col=mix(vec3(.66,.66,.64),mix(vec3(.30,.42,.52),vec3(.62,.36,.24),step(.6,s2)),step(.55,sd)*.7);col*=.9+.14*n1;col*=1.-.16*step(.5,fract(uv.x*2.2))*clamp(1.-a*3.,0.,1.);
      float d=bx(up,0.,4.2,a)*bx(fract(uv.x/9.)*9.,2.5,6.5,a);col=mix(col,vec3(.25,.27,.29),d*.8);
    }else if(st==7.){
      float r=uv.y/.36;float cx=abs(fract(uv.x/.24+.5)-.5)*2.;float near=clamp(1.-a*7.,0.,1.);
      col=mix(vec3(.60,.305,.185),vec3(.70,.42,.27),h21(floor(vec2(uv.x/.24,r))+sd*9.)*mix(.4,1.,near));col*=mix(.82,.55+.55*cx,near)*(1.-.3*near*smoothstep(.82,1.,fract(r)));col=mix(col,vec3(.42,.36,.27),smoothstep(.55,.85,n1)*.45);col*=.9+.2*s2;occ=mix(.75,1.,lt.r);
    }else if(st==8.){
      float g=max(1.-smoothstep(.01,.01+a,abs(fract(uv.x/.4+.5)-.5)*.4),1.-smoothstep(.01,.01+a,abs(fract(uv.y/.4+.5)-.5)*.4))*clamp(1.-a*6.,0.,1.);
      col=sd<.52?vec3(.56,.325,.225):sd<.74?vec3(.63,.585,.52):sd<.9?vec3(.74,.72,.67):vec3(.42,.42,.41);float d=texture2D(uNoise,uv*.021+sd).g;col*=.78+.42*d;col*=1.-g*.2;occ=1.;
    }else if(st==9.){ col=mix(vec3(.80,.77,.71),pick(sd,1.),.45)*(.9+.15*n1);
    }else if(st==10.){ float r=floor(uv.y/.6);float bf=fract(uv.x/1.3+fract(r*.5));col=vec3(.46,.43,.385)*(.75+.5*n1)*(1.-.25*(1.-smoothstep(.02,.02+a,bf))*clamp(1.-a*3.,0.,1.));col=mix(vec3(.10,.12,.09),col,smoothstep(.1,.8,vW.y));
    }else{ col=mix(vec3(.09,.19,.06),vec3(.20,.31,.10),n2)*(.75+.5*n1); }
    col*=occ*mix(.72,1.,smoothstep(-.3,1.4,up+(st>6.5&&st<8.5?9.:0.)));
    diffuseColor.rgb=col;
    totalEmissiveRadiance+=em+col*warm*uNight*lt.g*(1.25*exp(-max(up,0.)/4.2)+.10)*(st==7.||st==8.?.12:1.);
    }`
  });
}

const obb = pts => { // smallest rectangle round a footprint
  let best = null; for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .5) continue; const c = (b[0] - a[0]) / l, s = (b[1] - a[1]) / l; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const p of pts) { const u = p[0] * c + p[1] * s, v = -p[0] * s + p[1] * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const A = (u1 - u0) * (v1 - v0); if (!best || A < best.A) best = { A, c, s, w: u1 - u0, d: v1 - v0, x: (u0 + u1) / 2 * c - (v0 + v1) / 2 * s, z: (u0 + u1) / 2 * s + (v0 + v1) / 2 * c };
  } return best;
};
const area = r => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };

// the parapet of a flat roof has a thickness: its top and its inner face
function curb(Q, g, dir, w, top, par, seed) {
  const n = g.length, I = []; for (let i = 0; i < n; i++) { const p = g[(i + n - 1) % n], q = g[i], r = g[(i + 1) % n], a = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, b = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1, u = [-(q[1] - p[1]) / a * dir, (q[0] - p[0]) / a * dir], v = [-(r[1] - q[1]) / b * dir, (r[0] - q[0]) / b * dir], k = w / Math.max(.35, 1 + u[0] * v[0] + u[1] * v[1]); I.push([q[0] + (u[0] + v[0]) * k, q[1] + (u[1] + v[1]) * k]); }
  const y = top + par, O2 = [[0, 0], [1, 0], [1, 1]]; for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = g[i], b = g[j], c = I[j], d = I[i], P = q => [q[0], y, q[1]]; Q.tri(P(a), P(b), P(c), ST.plain, seed, O2); Q.tri(P(a), P(c), P(d), ST.plain, seed, O2); const [s, e] = dir > 0 ? [d, c] : [c, d]; Q.wall(e[0], e[1], s[0], s[1], top, top, y, y, top, ST.plain, seed, 0, par); }
}
export async function buildCity(D, S, Q, tick, places) {
  const W = Q.dress = new Dressing(), todo = []; const I = D.bi, R = D.br, P = D.bp; let r = 0, p = 0; const n = I.length / 8; const equi = [-472, 154], ART = muralWalls(D);
  for (let i = 0; i < n; i++) {
    if (i % 3000 === 0) await tick(i / n);
    let y = I[i * 8] / 64, lo = I[i * 8 + 1] / 64; const H = I[i * 8 + 2] / 64, mf = I[i * 8 + 3] / 64, fl = I[i * 8 + 5], nr = I[i * 8 + 7]; let seed = I[i * 8 + 6] + 32768, st = I[i * 8 + 4]; const rings = [];
    for (let k = 0; k < nr; k++) { const c = R[r++], a = []; for (let j = 0; j < c; j++, p += 2) a.push([P[p] / 16, P[p + 1] / 16]); rings.push(a); }
    const o = rings[0]; if (o[0][1] > 390 && o[0][0] > 60 && o[0][0] < 300) { const v = o.map(p => S.up(...p)), a = Math.min(...v); lo += a; y += o[0][1] > 505 ? v.reduce((p, q) => p + q) / v.length : a; } const A = Math.abs(area(o)), b = obb(o); if (!b) continue; const rnd = (seed * 16807 % 997) / 997, rn2 = (seed * 48271 % 991) / 991;
    let pitched = nr === 1 && o.length < 14 && A > 18 && A < 900 && A / b.A > .8 && Math.min(b.w, b.d) < 19 && mf === 0 && (st === 1 && rnd < .6 || st === 2 && rnd < .82 || st === 4 && rnd < .7);
    if (openSquare(S, rings)) continue; // the map puts a hut across the square beside Callejón Callao
    if (A < 60 && inCut(o.reduce((q, p) => q + p[0], 0) / o.length, o.reduce((q, p) => q + p[1], 0) / o.length)) continue; // a hut the map puts on the tunnel pavement
    if (o[0][1] > 20) { if (A < 60 && S.inPoly(rings, 221.5, 25)) continue; /* the shed of the lower square, see gerencia.js */ if (A > 9000 && S.inPoly(rings, 220, 320)) { quayShops(W, S, o, y); continue; } if (A < 420 && S.inPoly(rings, -380, 105) || A < 14 && PILLARS.some(q => Math.hypot(q[0] - o[0][0], q[1] - o[0][1]) < 4)) continue; } const brick = [[-440, 60], [-452, 62], [-425, 45], [-380, 30]].some(q => S.inPoly(rings, ...q)); if (brick) { st = 1; pitched = false; } // hand-made elsewhere, or red brick between cream pilasters
    if (A < 220 && o[0][0] > 30 && o[0][0] < 60 && (S.inPoly(rings, 44.5, -12) || S.inPoly(rings, 35.2, -3.4) || S.inPoly(rings, 58.6, -11.1))) continue; // the auditorium, see ocon.js, and two huts that are not there
    if (Math.hypot(b.x + 93.5, b.z + 168.3) < 2 && A < 60) continue; // a shed of the map in the middle of the drive
    if (palaceBlock(o) || claim(S, rings, y, H, fl, lo, b, i)) continue;
    const par = pitched ? 0 : st === 5 || st === 6 ? .25 : st === 4 ? .9 : fl < 2 && A < 40 ? .1 : .95, top = y + H, bot = mf ? y + mf : lo - 1.2;
    const pid = st === 1 ? portrait.get(i) : undefined; if (pid !== undefined) seed = pid; const th = pid !== undefined ? POR : brick ? 2 : st === 1 ? theme(S, o) : st === 0 ? quarter(o[0][0], o[0][1]) : 0; for (const g of rings) for (let j = 0; j < g.length; j++) { const u = g[j], v = g[(j + 1) % g.length], art = ART.get(u + ';' + v), at = t => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]; for (const [a, z, blank] of art ? [[0, art.a, 0], [art.a, art.b, 1], [art.b, 1, 0]] : [[0, 1, 0]]) { if (z - a < 1e-4) continue; const c = a ? at(a) : u, d = z < 1 ? at(z) : v; Q.wall(c[0], c[1], d[0], d[1], bot, bot, top + par, top + par, y, blank ? ST.plain : st, seed, fl, H, th); if (st < 3 && !blank) todo.push([c[0], c[1], d[0], d[1], y, H, Math.min(fl, 63), seed, th, st, mf]); } }
    if (!pitched && par > .2) for (const g of rings) curb(Q, g, (area(g) > 0) === (g === o) ? 1 : -1, A < 25 ? .16 : st === 4 ? .45 : .26, top, par, seed);
    if (mf) Q.poly(rings, bot, ST.plain, seed);
    S.solid(rings, mf ? bot : -50, top, st);
    if (pitched) {
      let { c, s, w, d } = b; if (w < d) { [w, d] = [d, w];[c, s] = [-s, c]; } const e = Math.max(0, (w - d * .92) / 2), rise = Math.min(3.6, d * .27), over = .38;
      const near = q => { const t = Math.max(-e, Math.min(e, (q[0] - b.x) * c + (q[1] - b.z) * s)); return [b.x + c * t, b.z + s * t, t]; };
      const eav = o.map(q => { const k = near(q), l = Math.hypot(q[0] - k[0], q[1] - k[1]) || 1; return [q[0] + (q[0] - k[0]) / l * over, q[1] + (q[1] - k[1]) / l * over, k]; });
      for (let j = 0; j < eav.length; j++) {
        const u = eav[j], v = eav[(j + 1) % eav.length], L = Math.hypot(v[0] - u[0], v[1] - u[1]); if (L < .05) continue; const dx = (v[0] - u[0]) / L, dz = (v[1] - u[1]) / L, U3 = [u[0], top - .08, u[1]], V3 = [v[0], top - .08, v[1]], a = [u[2][0], top + rise, u[2][1]], z = [v[2][0], top + rise, v[2][1]];
        const uv = q => { const px = q[0] - u[0], pz = q[2] - u[1], t = px * dx + pz * dz, k = Math.abs(-px * dz + pz * dx); return [t, Math.hypot(k, q[1] - U3[1])]; };
        Q.tri(U3, V3, z, ST.tile, seed, [U3, V3, z].map(uv)); if (Math.abs(u[2][2] - v[2][2]) > .05) Q.tri(U3, z, a, ST.tile, seed, [U3, z, a].map(uv));
      }
    } else {
      Q.poly(rings, top, st === 3 && nr > 1 ? ST.tile : ST.flat, seed);
      if (A > 70 && st < 4 && A / b.A > .5) { // stairheads, tanks and air conditioning on the terraces
        const rot = Math.atan2(b.s, b.c), inside = (x, z) => S.inPoly(rings, x, z); let k = Math.min(5, 1 + Math.floor(A / 130));
        for (let j = 0; j < k; j++) { const f1 = ((seed * (j + 3) * 7919) % 1009) / 1009 - .5, f2 = ((seed * (j + 5) * 6101) % 1013) / 1013 - .5, x = b.x + (b.w * f1 * b.c - b.d * f2 * b.s) * .7, z = b.z + (b.w * f1 * b.s + b.d * f2 * b.c) * .7; if (!inside(x, z) || !inside(x + 2, z + 1.5) || !inside(x - 2, z - 1.5)) continue; j === 0 ? Q.box(x, z, 3.2, 2.6, rot, top, top + 2.7, ST.plain, seed, ST.flat) : j % 2 ? Q.box(x, z, 1.1, .5, rot, top, top + .9, ST.shed, 100) : Q.box(x, z, 1.5, 1.5, rot, top, top + 1.5, ST.plain, seed + j); }
      }
    }
  }
  walls(D, S, Q); for (let i = 0; i < todo.length; i++) { if (i % 6000 === 0) await tick(1); W.wall(S, ...todo[i]); } heroShops(S, W); passageShops(W); courtShops(W); W.fit(S, places);
}
const crenel = x => x > 285; // the walls of the Alcazaba have lost their battlements; those of Gibralfaro keep them
// the rampart does not dip where the hill is cut for the mouths of the little tunnel
const lift = (S, x, z, k) => { const g = S.h(x, z); if (k !== 1 || x < 100 || x > 122 || z < -298 || z > -274) return g; const d = Math.hypot(x - 110.6, z + 285.2); return Math.max(g, 41 - Math.max(0, d - 5) * .8); };
function walls(D, S, Q) {
  const W = D.walls; let last = null;
  for (let i = 0; i < W.length; i += 5) {
    const A0 = [W[i] / 16, W[i + 1] / 16], B0 = [W[i + 2] / 16, W[i + 3] / 16], k = W[i + 4], L0 = Math.hypot(B0[0] - A0[0], B0[1] - A0[1]); if (k === 3) continue; let mark = k === 1;
    for (const [ax, az, bx, bz] of clearOf(S, A0, B0, L0, k === 1 ? 1.1 : k === 2 ? .4 : .2, k === 1)) { const L = Math.hypot(bx - ax, bz - az);
    const T_ = k === 1 ? .8 : k === 2 ? .35 : .13, h = k === 1 ? 6.2 : k === 2 ? 1.1 : 1.35, st = k === 1 || !k && ax > -120 && ax < 700 && az < -130 && S.h(ax, az) > 11 ? ST.fort : k === 2 ? ST.hedge : ST.plain, dx = (bx - ax) / L, dz = (bz - az) / L, n = Math.max(1, Math.ceil(L / (k === 1 ? (az < -270 && az > -330 && ax > 70 && ax < 125 ? 1.5 : 6) : byMouth(ax, az) || byMouth(bx, bz) || byMouth((ax + bx) / 2, (az + bz) / 2) ? 1 : S.fine((ax + bx) / 2, (az + bz) / 2) ? 4 : 12))), sd = 700 + (i % 3);
    for (let j = 0; j < n; j++) {
      if (k === 2 && steelEdge(ax + dx * L * (j + .5) / n, az + dz * L * (j + .5) / n)) continue; if (k !== 1 && inOcon(ax + dx * L * (j + .5) / n, az + dz * L * (j + .5) / n, 3.2)) continue; if (inCut(ax + dx * L * (j + .5) / n, az + dz * L * (j + .5) / n) && !(k === 1 && spans(ax + dx * L * (j + .5) / n, az + dz * L * (j + .5) / n)) || inFar(ax + dx * L * (j + .5) / n, az + dz * L * (j + .5) / n)) continue; const x0 = ax + dx * L * j / n, z0 = az + dz * L * j / n, x1 = ax + dx * L * (j + 1) / n, z1 = az + dz * L * (j + 1) / n; if (k !== 1 && (inCut(x0, z0) || inCut(x1, z1))) continue; /* it ends at the edge, it does not lean into the cutting */ const g0 = lift(S, x0, z0, k), g1 = lift(S, x1, z1, k), e = k === 1 && j === 0 ? T_ * .6 : 0, e1 = k === 1 && j === n - 1 ? T_ * .6 : 0;
      const p = [[x0 - dx * e + dz * T_, z0 - dz * e - dx * T_], [x1 + dx * e1 + dz * T_, z1 + dz * e1 - dx * T_], [x1 + dx * e1 - dz * T_, z1 + dz * e1 + dx * T_], [x0 - dx * e - dz * T_, z0 - dz * e + dx * T_]];
      let low = 2; for (const c of p) low = Math.max(low, Math.max(g0, g1) - S.h(c[0], c[1]) + .5); for (const t of [.25, .5, .75]) for (const s of [-1, 1]) low = Math.max(low, Math.min(g0, g1) - S.h(x0 + (x1 - x0) * t + dz * T_ * s, z0 + (z1 - z0) * t - dx * T_ * s) + 1);
      const arch = spans((x0 + x1) / 2, (z0 + z1) / 2) ?? spans(x0, z0) ?? spans(x1, z1), lo = v => arch === undefined ? v - low : Math.max(v - low, arch); // over the little tunnel the wall rides on its vault
      const q = (u, v, a, b) => Q.wall(p[u][0], p[u][1], p[v][0], p[v][1], lo(a), lo(b), a + h, b + h, (a + b) / 2, st, sd, 0, h);
      q(0, 1, g0, g1); q(2, 3, g1, g0); if (j === n - 1) q(1, 2, g1, g1); if (!j) q(3, 0, g0, g0);
      const Y = (i, g) => [p[i][0], g + h, p[i][1]], uv = [[0, 0], [1, 0], [1, 1]], tp = st === ST.fort ? ST.plain : st; Q.tri(Y(0, g0), Y(1, g1), Y(2, g1), tp, sd, uv); Q.tri(Y(0, g0), Y(2, g1), Y(3, g0), tp, sd, uv);
      S.seg(x0, z0, x1, z1, T_, Math.max(g0, g1) + h, arch);
      if (k === 1 && crenel(ax)) for (let t = .8; t < L / n; t += 1.9) { const x = x0 + dx * t, z = z0 + dz * t, y = g0 + (g1 - g0) * t / (L / n) + h, r = Math.atan2(dz, dx); for (const s of [-1, 1]) Q.box(x + dz * T_ * .75 * s, z - dx * T_ * .75 * s, 1.05, .42, r, y - .05, y + .95, ST.fort, sd); }
    }
    if (!k && byDrive((ax + bx) / 2, (az + bz) / 2)) continue;
    if (mark && (!last || Math.hypot(ax - last[0], az - last[1]) > 27) && L > 3) { mark = false; last = [ax, az]; tower(S, Q, ax, az, 5.4, Math.atan2(dz, dx), crenel(ax) ? 9.5 : 7.4 + 2.4 * Math.abs(Math.sin(ax * 3.7 + az))); }
    }
  }
}
// the stretches of a wall that leave roads and paths free: it steps up to 1.6 m aside where that is enough, and opens where a way goes through
function clearOf(S, a, b, L, T, wide) {
  const whole = [[a[0], a[1], b[0], b[1]]]; if (L < .3) return whole; const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = Math.max(1, Math.ceil(L / .5)), ok = (t, o) => [-1, 0, 1].every(s => S.rib.h(a[0] + u[0] * t - u[1] * (o + s * T), a[1] + u[1] * t + u[0] * (o + s * T)) === undefined), row = o => Array.from({ length: n + 1 }, (_, i) => ok(L * i / n, o));
  let best = row(0), off = 0, m = best.filter(v => v).length; if (m > n) return whole; if (wide) for (const o of [.4, -.4, .8, -.8, 1.2, -1.2, 1.6, -1.6]) { const r = row(o), c = r.filter(v => v).length; if (c > m + 1) { best = r; m = c; off = o; } }
  const out = []; for (let i = 0, s = -1; i <= n + 1; i++) { if (best[i] && s < 0) s = i; if (!best[i] && s >= 0) { if (i - 1 - s > (wide ? 2 : 1)) { const p = L * s / n, q = L * (i - 1) / n; out.push([a[0] + u[0] * p - u[1] * off, a[1] + u[1] * p + u[0] * off, a[0] + u[0] * q - u[1] * off, a[1] + u[1] * q + u[0] * off]); } s = -1; } } return out;
}
export function tower(S, Q, x, z, w, rot, h, seed = 702) {
  { const c = Math.cos(rot), s = Math.sin(rot), n = Math.ceil(w / .7), ok = (X, Z) => { for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const a = (i / n - .5) * (w + .8), b = (j / n - .5) * (w + .8); if (S.rib.h(X + a * c - b * s, Z + a * s + b * c) !== undefined) return false; } return true; }; // no tower stands on a road or path
    if (!ok(x, z)) { let g = null; for (let r = .5; r <= 7 && !g; r += .5) for (let i = 0; i < 16 && !g; i++) { const t = rot + i * Math.PI / 8, X = x + Math.cos(t) * r, Z = z + Math.sin(t) * r; if (ok(X, Z)) g = [X, Z]; } if (!g) return; [x, z] = g; } }
  const g = S.h(x, z), low = Math.min(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => S.h(x + (a * Math.cos(rot) - b * Math.sin(rot)) * w / 2, z + (a * Math.sin(rot) + b * Math.cos(rot)) * w / 2))), q = Q.box(x, z, w, w, rot, Math.min(g - 3, low - 1), g + h, ST.fort, seed, ST.flat, g); S.solid([q], -50, g + h, 4);
  if (!crenel(x)) curb(Q, q, (q[1][0] - q[0][0]) * (q[2][1] - q[1][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[1][0]) > 0 ? 1 : -1, .5, g + h, .8, seed);
  if (!crenel(x)) for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; Q.wall(a[0], a[1], b[0], b[1], g + h, g + h, g + h + .8, g + h + .8, g, ST.fort, seed, 0, h); }
  if (crenel(x)) for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 1.8); for (let j = 0; j < n; j++) { const t = (j + .5) / n; Q.box(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 1, .45, Math.atan2(b[1] - a[1], b[0] - a[0]), g + h - .1, g + h + 1, ST.fort, seed); } }
}
