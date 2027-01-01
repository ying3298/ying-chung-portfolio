// One small height field, solved on the CPU. The picture, the cards, the drops and every word read the same water,
// so whatever a wave does to one of them it does to all of them.
const C2 = .48, HZ = 120;

export class Water {
  constructor() { this.warp = 1; this.calm = 0; this.acc = 0; }
  resize(W, H) {
    this.W = W; this.H = H;
    const cell = this.cell = Math.max(4, Math.min(6.5, Math.sqrt(W * H / 38000)));
    const nx = this.nx = Math.ceil(W / cell) + 3, ny = this.ny = Math.ceil(H / cell) + 3;
    this.h = new Float32Array(nx * ny); this.v = new Float32Array(nx * ny); this.edge = new Float32Array(nx * ny);
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {      // waves thin out at the rim, a little still comes back
      const d = Math.min(x, y, nx - 1 - x, ny - 1 - y); this.edge[y * nx + x] = d < 9 ? .9 + .1 * d / 9 : 1;
    }
    const mx = this.mx = Math.ceil(nx / 2), my = this.my = Math.ceil(ny / 2);
    this.dye = new Float32Array(mx * my * 4); this.dye2 = new Float32Array(mx * my * 4); this.inked = 0;
  }
  get speed() { return Math.sqrt(C2) * this.cell * HZ * this.warp; } // px per second, so other things can time themselves to the front
  drop(x, y, r, a) {
    const { cell, nx, ny, h } = this, cx = x / cell + 1, cy = y / cell + 1, R = Math.max(1.3, r / cell), n = Math.ceil(R * 2.6);
    for (let j = Math.max(1, cy - n | 0); j <= Math.min(ny - 2, cy + n | 0); j++)
      for (let i = Math.max(1, cx - n | 0); i <= Math.min(nx - 2, cx + n | 0); i++) {
        const q = ((i - cx) ** 2 + (j - cy) ** 2) / (R * R); h[j * nx + i] -= a * (1 - q * .55) * Math.exp(-q);
      }
  }
  ink(x, y, r, [cr, cg, cb], a) {                                    // stored as what the pigment takes away from white
    const { cell, mx, my, dye } = this, c = cell * 2, cx = x / c + .5, cy = y / c + .5, R = r / c, n = Math.ceil(R * 2.4);
    for (let j = Math.max(1, cy - n | 0); j <= Math.min(my - 2, cy + n | 0); j++)
      for (let i = Math.max(1, cx - n | 0); i <= Math.min(mx - 2, cx + n | 0); i++) {
        const w = a * Math.exp(-((i - cx) ** 2 + (j - cy) ** 2) / (R * R)), k = (j * mx + i) * 4;
        dye[k] = Math.min(1.1, dye[k] + w * (1 - cr)); dye[k + 1] = Math.min(1.1, dye[k + 1] + w * (1 - cg)); dye[k + 2] = Math.min(1.1, dye[k + 2] + w * (1 - cb));
      }
    this.inked = 1;
  }
  tick(dt) {
    this.acc = Math.min(this.acc + dt * HZ * this.warp, 9);
    while (this.acc >= 1) { this.acc--; this.step(); }
    if (this.inked > .002) this.bleed(dt);
  }
  step() {
    const { nx, ny, h, v, edge } = this, damp = .9955 - this.calm * .016, k = C2 / 6;
    for (let y = 1; y < ny - 1; y++) for (let i = y * nx + 1, e = i + nx - 2; i < e; i++)
      v[i] = (v[i] + k * (4 * (h[i - 1] + h[i + 1] + h[i - nx] + h[i + nx]) + h[i - nx - 1] + h[i - nx + 1] + h[i + nx - 1] + h[i + nx + 1] - 20 * h[i])) * damp;
    for (let i = 0, n = h.length; i < n; i++) { v[i] *= edge[i]; h[i] = (h[i] + v[i]) * edge[i] * .9992; }
  }
  bleed(dt) {
    const { mx, my, dye: a, dye2: b, h, nx } = this, keep = Math.exp(-dt * (.13 + this.calm * .75)), s = Math.min(.2, dt * 5); let top = 0;
    for (let y = 1; y < my - 1; y++) for (let x = 1; x < mx - 1; x++) {
      const i = (y * mx + x) * 4, q = Math.min(h.length - nx - 2, y * 2 * nx + x * 2), gx = h[q + 1] - h[q - 1] || 0, gy = h[q + nx] - h[q - nx] || 0;
      const l = s * Math.max(.1, Math.min(1.6, 1 - gx * .5)), r = s * Math.max(.1, Math.min(1.6, 1 + gx * .5)), u = s * Math.max(.1, Math.min(1.6, 1 - gy * .5)), d = s * Math.max(.1, Math.min(1.6, 1 + gy * .5)), o = 1 - 4 * s;
      const sum = o + l + r + u + d;
      for (let c = 0; c < 3; c++) { const w = (a[i + c] * o + a[i - 4 + c] * l + a[i + 4 + c] * r + a[i - mx * 4 + c] * u + a[i + mx * 4 + c] * d) / sum * keep; b[i + c] = w; if (w > top) top = w; }
    }
    this.dye = b; this.dye2 = a; this.inked = top;
  }
  at(x, y, o) {                                                      // height and slope under a point
    const { nx, ny, h, cell } = this, fx = Math.max(1, Math.min(nx - 3.01, x / cell + 1)), fy = Math.max(1, Math.min(ny - 3.01, y / cell + 1)), i = fy | 0, j = fx | 0, u = fx - j, w = fy - i, k = i * nx + j;
    const a = h[k], b = h[k + 1], c = h[k + nx], d = h[k + nx + 1];
    o.h = (a * (1 - u) + b * u) * (1 - w) + (c * (1 - u) + d * u) * w;
    o.gx = ((b - a) * (1 - w) + (d - c) * w) / cell; o.gy = ((c - a) * (1 - u) + (d - b) * u) / cell; return o;
  }
}

const HEAD = `#version 300 es
precision highp float;
uniform sampler2D uH,uDye;uniform vec2 uGrid,uDyeGrid,uView;uniform float uCell,uPx,uT;uniform vec4 uFront;
float H(vec2 p){                       // B-spline lookup: a coarse grid that still reads as a smooth skin of water
  vec2 q=p/uCell+1.,i=floor(q),f=q-i,f2=f*f,f3=f2*f;
  vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3,s0=w0+w1,s1=w2+w3;
  vec2 a=(i-.5+w1/s0)/uGrid,b=(i+1.5+w3/s1)/uGrid;
  return mix(mix(texture(uH,b).r,texture(uH,vec2(a.x,b.y)).r,s0.x),mix(texture(uH,vec2(b.x,a.y)).r,texture(uH,a).r,s0.x),s0.y);}
uniform vec4 uMus,uMb,uMt;uniform vec2 uPu[6];uniform vec3 uMA,uMB;      // the song: height, spacing, phase, presence · swell, shimmer, centre · where the words are · beats
float Mh(float r){float k=uMus.y,h=.35*sin(k*r-uMus.z)*exp(-r*.0009)+uMb.x*sin(k*.32*r-uMus.z*.45)*exp(-r*.0005)+uMb.y*sin(k*3.4*r-uMus.z*2.8)*exp(-r*.0018);
  for(int i=0;i<6;i++){float a=uPu[i].y;if(a<.004)continue;float g=uPu[i].x,x=r-g*430.;h+=a*exp(-x*x/16200.)*sin(k*1.3*x)*exp(-g*.9);}return h;}
vec4 W(vec2 p){float e=uCell*.8,c=H(p),l=H(p-vec2(e,0)),r=H(p+vec2(e,0)),u=H(p-vec2(0,e)),d=H(p+vec2(0,e));
  vec4 w=vec4((r-l)/(2.*e),(d-u)/(2.*e),c,(l+r+u+d-4.*c)/(e*e));
  if(uMus.w>.004){vec2 q=p-uMb.zw;float R=length(q)+.001;w.xy+=q/R*(Mh(R+1.5)-Mh(R))/1.5/uMus.y*uMus.x*uMus.w*8.;}return w;}
vec3 song(vec3 c,vec2 p){if(uMus.w<.004)return c;vec2 q=abs(p-(uMt.xy+uMt.zw*.5))-uMt.zw*.5;float calm=mix(1.,.45,1.-smoothstep(0.,90.,max(q.x,q.y))),L=dot(c,vec3(.3,.6,.1)),lt=mix(.30,1.,smoothstep(.12,.7,L));
  vec2 a=vec2(uView.x/uView.y,1.),v=p/uView;float g1=exp(-pow(distance(v*a,vec2(.02,.74)*a)/.42,2.)),g2=exp(-pow(distance(v*a,vec2(.98,.22)*a)/.38,2.));float h=Mh(length(p-uMb.zw)),b=clamp(uMus.x*7.,0.,.85)*uMus.w*calm;
  vec3 A=uMA*mix(.55,1.,lt),B=uMB*mix(.5,1.,lt);c=mix(c,B,g2*.50*uMus.w*lt);c=mix(c,A,g1*.46*uMus.w*lt*calm);c=mix(c,A*.95,clamp(h,0.,1.)*b*lt);return mix(c,B*.9+.05*lt,clamp(-h,0.,1.)*b*.7*lt);}
vec3 pigment(vec2 p){return texture(uDye,(p/(uCell*2.)+1.)/uDyeGrid).rgb;}
uniform sampler2D uNoise,uKoi,uPond,uSand;uniform int uN;uniform vec4 uLay[4],uK[10],uS[10],uL[10],uSplit;uniform vec3 uSky[6];uniform vec2 uNight,uRise;uniform vec4 uCalm[6];uniform float uClean,uShow;
const mat2 TW=mat2(.80,.60,-.60,.80),TX=mat2(.38,.925,-.925,.38);
vec4 N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return texture(uNoise,(i+f+.5)/256.);}
float fbm(vec2 p){return N(p).x*.5+N(TW*p*2.1+7.).y*.26+N(TX*p*4.3+3.).z*.15+N(TW*p*8.7).w*.09;}
vec2 amb(vec2 p,float t){vec4 a=N(TW*p/92.+vec2(t*.16,t*.11)),b=N(TX*p/41.-vec2(t*.21,-t*.15)),c=N(TX*p/vec2(210.,140.)+vec2(-t*.07,t*.09));return (a.xy-.5)*1.+(b.zw-.5)*.5+(c.xy-.5)*.8;}
float caus(vec2 p,float t){vec2 q=mod(p*6.2832/560.,6.2832)-250.,i=q;float c=1.;for(int n=0;n<4;n++){float k=t*(1.-3.5/float(n+1));i=q+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));c+=1./length(vec2(q.x/(sin(i.x+k)/.005),q.y/(cos(i.y+k)/.005)));}
  c/=4.;c=1.17-pow(c,1.4);return min(1.,pow(abs(c),8.));}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec3 sheet(vec2 p){vec3 c=vec3(.9647,.9608,.9451);vec2 q=p/uView,o=vec2(sin(uT*.11)*.06,cos(uT*.09)*.06);
  float a=smoothstep(.62,.0,length((q-vec2(.03,.76)-o)*vec2(1.,.8))),b=smoothstep(.55,.0,length((q-vec2(1.02,.2)+o)*vec2(1.,.8)));return mix(c,vec3(.866,.945,.55),(a*.62+b*.42)*.3);}
vec3 skyof(vec2 p,vec2 s,int k,float night,vec2 disc,float t){      // one of two skies lying on the water, with whatever is up in it
  vec3 c=mix(uSky[k],uSky[k+1],smoothstep(0.,1.,p.y/uView.y+(s.y)*.0008));
  float wide=min(uView.x,uView.y),r=wide*.048,d=length((p+s*2.2-disc)*vec2(1.,.92));
  c=mix(c,uSky[k+2],exp(-max(d-r,0.)/(wide*.12))*mix(.42,.22,night));c=mix(c,mix(uSky[k+2],vec3(1.),mix(.10,.45,night)),smoothstep(2.5,-2.5,d-r));
  float path=exp(-pow((p.x+s.x*3.4-disc.x)/(wide*(.035+.10*clamp((p.y-disc.y)/uView.y,0.,1.))),2.))*step(disc.y,p.y)*smoothstep(uView.y*.62,0.,p.y-disc.y);
  c+=(uSky[k+2]-c)*path*smoothstep(.45,.75,N(vec2(p.x/70.+s.x*.02,p.y/9.+t*.5)+s*.03).x)*.75;
  if(night>.01){vec2 g=(p+s*1.2)/54.,i=floor(g),f=fract(g)-.5;vec4 h=texture(uNoise,(i+.5)/256.);vec2 o=(h.xy-.5)*.8;c+=night*step(.52,h.z)*exp(-dot(f-o,f-o)*mix(900.,2600.,h.w))*(.55+.45*sin(t*(1.+h.x*2.)+h.y*40.))*vec3(.9,.95,1.);}
  return c;}
float groove(vec2 p){vec4 r=uS[3];float d=box(p-r.xy,r.zw*.5,16.);float a=d<74.?d:p.y+sin(p.x*.0042+.6)*22.;float base=.5+.34*sin(a*6.2832/12.4)*(1.-uClean);
  vec4 t=texture(uSand,p/uView);float h=mix(base,t.r,smoothstep(.2,.8,t.a)),q=1.;for(int i=0;i<6;i++){vec4 z=uCalm[i];if(z.z>1.)q=min(q,smoothstep(-6.,46.,box(p-z.xy,z.zw*.5+8.,12.)));}return mix(mix(.5,h,.07),h,max(q,t.g));}      // raked smooth wherever there is something to read
vec3 halo(vec2 p,vec2 l,float t){                                    // light with no edge: three soft layers that drift and breathe a little out of step
  float S=min(uView.x,uView.y);vec2 q=(p-l)/S,a=N(TW*p/330.+vec2(t*.10,-t*.07)).xy-.5,b=N(TX*p/170.+vec2(-t*.12,t*.09)).xy-.5;float br=1.+.07*sin(t*.7)+.05*sin(t*1.13+1.);
  vec2 u=q+a*.17,v=q+a*.09+b*.045,k=q+b*.022;return vec3(exp(-dot(u,u)/(.105*br)),exp(-dot(v,v)/(.020*br)),exp(-dot(k,k)/(.0034*br)));}
float bar(vec2 p,float a,float r0,float r1,float w){vec2 u=vec2(sin(a),cos(a));float s=clamp(dot(p,u),r0,r1);return length(p-u*s)-w*mix(1.,.62,(s-r0)/(r1-r0));}
vec4 dial(vec2 p,vec4 f,vec2 h){vec2 q=(p-f.xy)/f.z,e=abs(q)-vec2(1.);float px=1.4/f.z,d=length(q),bx=length(max(e+.012,0.))+min(max(e.x,e.y)+.012,0.)-.012;float A=smoothstep(px,-px,bx);if(A<=0.)return vec4(0.);
  vec2 u=q/max(d,.001);float D=.62*exp(-pow((d-.50)/.115,2.))-.92*exp(-pow((d-.80)/.115,2.));float s=dot(u,normalize(vec2(.80,-.60)))*-D;                      // one pressed sheet: a soft ring raised out of a square
  vec3 c=vec3(.962,.960,.925);c*=1.+.30*min(s,0.);c+=(1.-c)*max(s,0.)*.85;c*=1.-.035*smoothstep(-1.2,1.2,-q.x+q.y);c+=.03*smoothstep(-px*5.,-px*2.,bx)*step(q.y,0.);
  vec2 o=vec2(-.045,.060);float sh=bar(q-o,h.y,-.09,.40,.017),sm=bar(q-o*1.25,h.x,-.13,.84,.015);c*=1.-.16*smoothstep(.055,-.02,sh);c*=1.-.16*smoothstep(.060,-.02,sm);vec3 M=mix(vec3(.66,.62,.50),vec3(.86,.83,.72),smoothstep(-.02,.02,q.x*.6-q.y*.2));
  c=mix(c,M*.86,smoothstep(px,-px,bar(q,h.y,-.09,.40,.017)));c=mix(c,M,smoothstep(px,-px,bar(q,h.x,-.13,.84,.015)));c=mix(c,M*.92,smoothstep(px,-px,d-.040));c=mix(c,vec3(.97,.96,.90),smoothstep(px,-px,d-.026));return vec4(c,A);}
float day(vec2 p,vec4 f,float k){float d=clamp(length((p-f.xy+vec2(0.,f.z*.5))/uView.y)/1.05,0.,1.);return smoothstep(0.,1.,k*1.9-d*.9);}      // the far corners go first, and the last of it stays with her
float spot(vec2 p,vec4 f){vec2 d=p-f.xy;float H=f.z,y=-d.y/H,wide=H*mix(.46,.15,clamp(y/2.6,0.,1.));float cone=exp(-pow(d.x/wide,2.)*1.7)*smoothstep(2.7,.2,y)*smoothstep(-.03,.06,y)*.115;
  float s=length(d/(H*vec2(.58,.135)));return f.w*(cone+smoothstep(1.,.25,s)*.42+exp(-s*s*.35)*.07);}
vec3 plain(int id,vec2 p,inout vec4 w){                              // the same page for every piece: only what they touch is drawn
  float t=uT;vec2 m=amb(p,t);vec3 c=mix(vec3(.972,.969,.957),vec3(.948,.945,.932),smoothstep(0.,1.,p.y/uView.y));
  vec3 c0=c;if(uShow<.01)return c;
  if(id==3){vec2 q=p+w.xy*9.;float e=1.5,h=groove(q),gx=groove(q+vec2(e,0.))-h,gy=groove(q+vec2(0.,e))-h;vec4 T=texture(uSand,q/uView);float s=dot(vec2(gx,gy),vec2(-.5,-.75))*.74,stone=smoothstep(.2,.8,T.a)*T.g,under=texture(uSand,(q-vec2(6.,10.))/uView).g;
    c=mix(c,vec3(.33,.33,.33),stone);c*=1.+clamp(s*mix(.35,2.4,stone),-.30,.24);c+=stone*max(s,0.)*1.5;c-=(1.-stone)*smoothstep(.44,.24,h)*.20;c*=1.-.30*under*(1.-stone);}
  if(id==4){vec2 q=p+w.xy*60.+m*7.;c*=1.-vec3(.16,.17,.18)*textureLod(uKoi,(q-vec2(16.,30.))/uView,3.2).a;vec4 F=textureLod(uKoi,q/uView,0.);c=c*(1.-F.a)+F.rgb;}
  if(id==6){vec3 H=halo(p+w.xy*50.,uL[9].xy,uK[6].x);float g=uK[6].z;c*=mix(vec3(1.),vec3(.905,.895,.885),g*(1.-H.x));c=mix(c,vec3(1.,.895,.715),g*H.x*.62);c=mix(c,vec3(1.,.945,.80),g*H.y*.85);c=mix(c,vec3(1.,.995,.965),g*H.z);}
  if(id==7){c*=1.-vec3(.18,.19,.17)*textureLod(uPond,(p-vec2(9.,17.))/uView,3.).a;vec4 F=texture(uPond,(p+w.xy*34.+m*3.)/uView);c=c*(1.-F.a)+F.rgb;}
  if(id==8){vec4 f=uL[6],a=dial(p+w.xy*8.,f,uL[7].xy),b=dial(vec2(p.x+w.x*60.+m.x*7.,2.*f.w-p.y+m.y*7.),f,uL[7].xy);float dry=smoothstep(1.,-1.,p.y-f.w),y=max(p.y-f.w,0.),sh=smoothstep(f.z*.16,-f.z*.10,box(p-f.xy-vec2(-f.z*.05,f.z*.07),vec2(f.z),f.z*.05))*dry;c*=1.-.15*sh*(1.-a.a);c=mix(c,a.rgb,a.a*dry);c=mix(c,b.rgb*.94,b.a*(1.-dry)*.34*exp(-y/(f.z*.42)));}
  return mix(c0,c,uShow);}
vec3 world(int id,vec2 p,inout vec4 w){ if(uClean>.5&&id>1)return plain(id,p,w);                            // what the water is, for each piece
  float t=uK[id].x,k=uK[id].y;vec3 c;
  if(id==0||id==9)return sheet(p);
  vec2 m=amb(p,t);
  if(id==1){float e=uSplit.x>.5?uSplit.y-p.y:p.x-uSplit.y;float h=smoothstep(-uSplit.z,uSplit.z,e+w.x*40.);if(uView.x<761.)h*=smoothstep(90.,380.,p.y);          // one long evening: day on one side, night on the other, no line between them
    vec2 q=p+w.xy*40.+m*4.;float gA=day(q,uL[1],k),gB=day(q,uL[2],uK[1].z),g=mix(gA,gB,h);
    vec3 night=mix(vec3(.082,.083,.088),vec3(.150,.151,.156),smoothstep(0.,1.,p.y/uView.y)),noon=mix(vec3(.915,.912,.900),vec3(.974,.971,.958),clamp(1.15-length((q-mix(uL[1].xy,uL[2].xy,h))/uView.y),0.,1.));
    c=mix(night,noon,g);c+=vec3(1.,.985,.955)*(spot(q,uL[1])*(1.-g)+spot(q,uL[2])*(1.-g));
    vec4 l=uL[0];float d=length(p+w.xy*46.+m*5.-l.xy);c+=(vec3(1.,.985,.95)-c)*l.w*min(1.,exp(-d*d/26000.)*.34+exp(-d/60.)*.34+smoothstep(17.,10.,d));w.xy+=m*mix(.020,.036,g*(1.-g)*4.);}
  else if(id==2){vec4 r=uS[2];vec2 q=(p+w.xy*50.-r.xy-vec2(0.,r.w*.12))/max(uView.x*.5,uView.y*.6);vec2 z=q*2.3;vec2 f=vec2(fbm(z+vec2(t*.05,-t*.03)),fbm(z+vec2(5.2,1.3)-t*.04))-.5;f=vec2(fbm(z+f*3.7+t*.03),fbm(z+f*3.7+9.7-t*.02))-.5;
    float d=length(q)+f.x*1.5,reach=mix(.42,2.7,k),body=smoothstep(reach+.42,reach-.5,d),thread=smoothstep(.02,.22,abs(f.y))*1.;float D=body*(.32+k*.92)*(1.-.20*(1.-thread))+body*(1.-body)*.5;
    c=vec3(.984,.968,.925)*exp(-min(D,.92)*vec3(.16,1.42,1.02));c+=vec3(1.,.66,.68)*caus(p+w.xy*60.,t*.35)*.12*body;vec2 v=(p-uK[2].zw)/uView.y;v.x+=(N(vec2(p.x/90.,p.y/110.+t*.5)).x-.5)*.10;c=mix(c,vec3(1.,.99,.96),smoothstep(.40,.75,N(TW*p/62.+vec2(0.,t*.75)).y)*exp(-v.x*v.x/(.006+.03*max(-v.y,0.)))*smoothstep(.05,-.04,v.y)*smoothstep(-.42,-.08,v.y)*.42);w.xy+=m*.05;}
  else if(id==3){vec2 q=p+w.xy*9.;float e=1.5,h=groove(q),gx=groove(q+vec2(e,0.))-h,gy=groove(q+vec2(0.,e))-h;vec4 T=texture(uSand,q/uView);float g=N(p*.9).x*.6+texture(uNoise,p/256.*1.).y*.4;
    c=mix(vec3(.905,.872,.808),vec3(.935,.912,.862),fbm(p/240.))+(g-.5)*.045;float s=dot(vec2(gx,gy),vec2(-.5,-.75))*.74;float stone=smoothstep(.2,.8,T.a)*T.g,under=texture(uSand,(q-vec2(6.,10.))/uView).g;
    c=mix(c,mix(vec3(.24,.245,.25),vec3(.40,.40,.39),g),stone);c*=1.+clamp(s*mix(1.5,2.4,stone),-.30,.24);c+=stone*max(s,0.)*1.5;c-=(1.-stone)*(1.-h)*.045;c*=1.-.34*under*(1.-stone);}
  else if(id==4){vec2 q=p+w.xy*60.+m*7.;float y=uView.y*(1.-k)+(N(vec2(p.x/260.,t*.12)).x-.5)*90.+sin(p.x*.006+t*.5)*14.;float f=smoothstep(-uView.y*.16,uView.y*.62,q.y-y);
    c=mix(vec3(.975,.955,.925),vec3(.985,.735,.520),smoothstep(0.,.34,f));c=mix(c,vec3(.955,.475,.235),smoothstep(.25,1.,f));
    float sun=caus(p+w.xy*70.,t*.45);c+=(vec3(1.,.95,.82)-c)*sun*(.20+.34*f);
    vec2 u=q/uView;float sh=textureLod(uKoi,(q-vec2(16.,30.))/uView,3.2).a;c*=1.-vec3(.20,.34,.38)*sh;
    vec4 F=textureLod(uKoi,u,0.);vec3 fish=F.rgb*(1.+sun*.18);c=c*(1.-F.a)+fish;c=mix(c,vec3(.97,.60,.38),F.a*.10*f);w.xy+=m*.075;}
  else if(id==5){c=vec3(.040,.032,.052)+fbm(p/300.+t*.02)*vec3(.020,.014,.030);vec2 q=p+w.xy*70.+m*13.;
    for(int i=3;i<6;i++){vec4 l=uL[i];float d=length((q-l.xy)*vec2(1.,1.12));vec3 h=i==3?vec3(.96,.30,.60):i==4?vec3(.16,.70,.46):vec3(1.,.90,.72);
      c+=h*l.w*(exp(-d*d/(l.z*l.z*.85))*.40+smoothstep(l.z*.68,l.z*.60,d)*.17);}w.xy+=m*.06;}
  else if(id==6){vec4 l=uL[9];vec3 H=halo(p+w.xy*50.,l.xy,t);float pg=uK[6].z,S=max(uView.x,uView.y);
    c=mix(vec3(.030,.052,.045),vec3(.044,.080,.064),p.y/uView.y);c+=vec3(1.,.60,.28)*exp(-length(p-vec2(l.x,-S*.10))/(S*.17))*.30*(1.-pg);
    c+=pg*(vec3(1.,.55,.24)*H.x*.42+vec3(1.,.74,.44)*H.y*.46);c=mix(c,vec3(1.,.95,.84),pg*H.z*.92);w.xy+=m*.05;}
  else if(id==7){vec2 q=p+w.xy*34.+m*3.;c=mix(vec3(.875,.840,.985),vec3(.905,.965,.800),smoothstep(.1,1.,p.y/uView.y+(p.x/uView.x-.5)*.5+(N(p/330.+t*.03).x-.5)*.5));c+=(1.-c)*caus(p+w.xy*70.,t*.4)*.75;
    float sh=textureLod(uPond,(p-vec2(9.,17.))/uView,3.).a;c*=1.-vec3(.34,.36,.22)*sh;vec4 F=texture(uPond,q/uView);c=c*(1.-F.a)+F.rgb;w.xy+=m*.06*(1.-F.a);}
  else{c=mix(vec3(.752,.792,.748),vec3(.818,.848,.806),smoothstep(0.,1.,p.y/uView.y+(N(p/360.+t*.03).x-.5)*.4));vec4 f=uL[6];                 // a clock standing on quiet water
    vec4 a=dial(p+w.xy*8.,f,uL[7].xy),b=dial(vec2(p.x+w.x*60.+m.x*7.,2.*f.w-p.y+m.y*7.),f,uL[7].xy);float dry=smoothstep(1.,-1.,p.y-f.w),y=max(p.y-f.w,0.);
    float sh=smoothstep(f.z*.16,-f.z*.10,box(p-f.xy-vec2(-f.z*.05,f.z*.07),vec2(f.z),f.z*.05))*dry;c*=1.-.13*sh*(1.-a.a);c=mix(c,a.rgb,a.a*dry);c=mix(c,b.rgb,b.a*(1.-dry)*.34*exp(-y/(f.z*.42)));w.xy+=m*.045*(1.-dry*a.a);}
  return c;}
int top(vec2 p,vec4 w){int id=int(uLay[0].w);for(int i=1;i<uN;i++){vec4 l=uLay[i];if(length(p-l.xy)+w.z*2.2+dot(w.xy,vec2(30.))-l.z<0.)id=int(l.w);}return id;}
vec3 paper(vec2 p,inout vec4 w){                                     // the newest piece wins wherever its wave has already passed
  int id=int(uLay[0].w);float lip=0.;for(int i=1;i<uN;i++){vec4 l=uLay[i];float d=length(p-l.xy)+w.z*2.2+dot(w.xy,vec2(30.))-l.z;if(d<0.)id=int(l.w);lip=(d<0.?0.:lip)+exp(-d*d/300.);}
  vec3 c=song(world(id,p,w),p);c*=exp(-pigment(p+w.xy*26.)*vec3(.95));return c+(vec3(1.)-c)*min(lip,1.)*.80;}
vec3 light(vec3 c,vec4 w){
  float L=dot(c,vec3(.3,.6,.1)),k=mix(.30,1.,smoothstep(.12,.7,L));vec3 T=mix(min(c*3.2+.10,1.),vec3(1.),smoothstep(.1,.6,L));
  vec3 n=normalize(vec3(-w.xy*1.5,1.));float s=dot(n,normalize(vec3(-.46,-.62,.64)))-.64;
  c*=1.+clamp(s,-.6,.0)*.62;c+=(1.-c)*clamp(s,0.,1.)*1.25*k*T;       // folds of paper: shade on one side, light on the other
  c+=clamp(w.w*.55,-.035,.3)*vec3(1.,1.,.96)*k*T;                    // light gathers where the surface curves
  float g=pow(max(dot(n,normalize(vec3(-.3,-.42,.86))),0.),90.)-pow(.86,90.);
  return c+max(g,0.)*.35*smoothstep(.02,.2,length(w.xy));}
`;
const BG_V = `#version 300 es
in vec2 a;uniform vec2 uView;out vec2 s;void main(){s=vec2(a.x*.5+.5,.5-a.y*.5)*uView;gl_Position=vec4(a,0,1);}`;
const BG_F = HEAD + `in vec2 s;out vec4 o;
void main(){vec4 w=W(s);vec3 c=paper(s,w);c=light(c,w);
  float d=length(s-uFront.xy)+w.z*2.2+dot(w.xy,vec2(30.))-uFront.z,in_=smoothstep(26.,-26.,d);
  float A=uFront.w>.5?1.-in_:in_;                                   // 1: a hole opening in the water, 0: water spreading over the page
  float lip=exp(-d*d/900.)*step(.5,uFront.z);c+=lip*.10;
  float shade=clamp(-(dot(w.xy,vec2(-.46,-.62)))*-.5,0.,.16)*(1.-A)*exp(-abs(d)/170.);
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;o=vec4(c*A+vec3(.08,.09,.06)*shade,A+shade);}`;
const OB_V = `#version 300 es
in vec2 a;uniform vec2 uView,uPos,uSize;uniform vec3 uRot;uniform float uPad,uZ;out vec2 l;
void main(){l=a*(uSize*.5+uPad);vec3 p=vec3(l,uZ);
  float c=cos(uRot.z),s=sin(uRot.z);p.xy=mat2(c,s,-s,c)*p.xy;
  c=cos(uRot.x);s=sin(uRot.x);p.yz=mat2(c,s,-s,c)*p.yz;c=cos(uRot.y);s=sin(uRot.y);p.xz=mat2(c,s,-s,c)*p.xz;
  float w=1.-p.z/1500.;vec2 q=(uPos+p.xy/w)/uView*2.-1.;gl_Position=vec4(vec2(q.x,-q.y)*w,0.,w);}`;
const OB_F = HEAD + `in vec2 l;out vec4 o;
uniform sampler2D uTex,uTex2;uniform vec2 uSize,uTexSize,uPage;uniform vec3 uRot;uniform float uSub,uOp,uLift,uPhone,uPart,uIsl,uGlow,uBez;uniform vec2 uWin;uniform vec2 uWinY;uniform vec3 uAir;
void main(){                                                        // a device is a stack of thin slices: shadow and back, sides, then the glass
  vec2 s=gl_FragCoord.xy/uPx;s.y=uView.y-s.y;vec4 w=W(s);vec2 p=l+w.xy*(uSub*95.);
  float R=uPhone>.5?uSize.x*.158:min(16.,uSize.x*.035),d=box(p,uSize*.5,R),soft=.75+uSub*16.,A=smoothstep(soft,-soft,d);
  vec2 q=abs(p)-uSize*.5+R,n2=normalize(vec2(max(q.x,.001),max(q.y,.001))*sign(p+.0001));if(q.x<0.)n2=vec2(0.,sign(p.y));if(q.y<0.)n2=vec2(sign(p.x),0.);
  float cz=cos(uRot.z),sz=sin(uRot.z);mat2 room=mat2(cz,-sz,sz,cz);float lit=q.x<0.&&q.y<0.&&d<-R*.5?.2:dot(n2,room*normalize(vec2(-.5,-.85)));   // light and shadow belong to the room, not to the phone
  vec3 metal=uPhone>.5?mix(vec3(.17,.175,.185),vec3(.80,.80,.79),smoothstep(-.7,1.,lit)):mix(vec3(.70,.69,.66),vec3(.97),smoothstep(-.8,.8,lit));
  if(uBez>.5)metal=mix(vec3(.055),vec3(.30),smoothstep(-.6,1.,lit));metal*=mix(vec3(1.),uAir*1.25,.72);vec3 c=metal;
  if(uPart>1.5){
    float in_=uPhone>.5?uSize.x*.036:uBez>.5?uSize.x*.0135:1.,ds=box(p,uSize*.5-in_,R-in_);vec2 sc=uSize-2.*in_,uv=p/sc+.5;
    float lod=log2(max(1.,uTexSize.x*uWin.y/(uSize.x*uPx)))*.85+uSub*5.;
    vec2 ax=uPage.y>.5?vec2(0.,1.):vec2(1.,0.);vec2 ua=uv+ax*uPage.x;float t=dot(ua,ax);
    vec3 pic=t<1.?textureLod(uTex,clamp(ua,.002,.998)*vec2(uWin.y,uWinY.y)+vec2(uWin.x,uWinY.x),lod).rgb:textureLod(uTex2,clamp(ua-ax,.002,.998)*vec2(uWin.y,uWinY.y)+vec2(uWin.x,uWinY.x),lod).rgb;
    if(uPage.x>.001)pic*=1.-.28*exp(-abs(t-1.)*26.);
    float S=smoothstep(.7,-.7,ds);
    vec3 bez=uPhone>.5?mix(vec3(.02),metal,smoothstep(-uSize.x*.013,-uSize.x*.006,d)):metal;c=mix(bez,pic,S);
    float isl=box(p-vec2(0.,-uSize.y*.5+uSize.x*.105),vec2(uSize.x*.145,uSize.x*.043),uSize.x*.043);c=mix(c,vec3(.01),uIsl*smoothstep(.6,-.6,isl));
    float g=p.x/uSize.x+p.y/uSize.x*.42+uRot.y*2.6-uRot.x*1.2+.62;c+=(1.-c)*(smoothstep(0.,.05,g)*smoothstep(.42,.05,g))*.13*clamp(abs(uRot.y)*3.+abs(uRot.x)*2.,.25,1.);   // a window's reflection slides across as it turns
    c+=(uRot.y*(p.x/uSize.x)-uRot.x*(p.y/uSize.y))*.35;
  }
  if(uSub>.004){vec4 w2=w;vec3 u=paper(s,w2);vec3 wet=light(mix(c,u,uSub*.5),w);c=mix(c,wet,smoothstep(0.,.25,uSub));}
  float a=A*mix(1.,.8,uSub);o=vec4(c*a,a);
  if(uPart<.5){float up=(1.-uSub)*(1.-smoothstep(0.,.5,uSub)),bl=16.+uLift*1.6,d2=box(l-room*vec2(uLift*.4,9.+uLift*1.3),uSize*.5-4.,R);
    float sh=smoothstep(bl,-bl*1.2,d2)*.3*up,ring=smoothstep(8.,0.,abs(d-4.-w.z*.2))*(1.-A)*.35*up*exp(-uLift*.05)*smoothstep(.72,.95,dot(uAir,vec3(.3333)));
    vec4 k=vec4(vec3(.16,.18,.13)*sh,sh);k=vec4(vec3(ring),ring)+k*(1.-ring);
    if(uGlow>.01){vec3 e=textureLod(uTex,vec2(.5),9.).rgb;float f=exp(-max(d,0.)/34.)*smoothstep(uPhone>.5?150.:150.,40.,d)*uGlow*up*.5;k.rgb+=e*f*(1.-k.a);}o=o+k*(1.-a);}
  o*=uOp;}`;

// the bar: a pebble of paper floating on the water, under the small devices that stand in it
const PL_V = `#version 300 es
in vec2 a;uniform vec2 uView,uPos,uSize;out vec2 l;void main(){l=a*(uSize*.5+50.);vec2 q=(uPos+l)/uView*2.-1.;gl_Position=vec4(q.x,-q.y,0.,1.);}`;
const PL_F = HEAD + `in vec2 l;out vec4 o;uniform vec2 uSize;uniform float uOp;
void main(){vec2 s=gl_FragCoord.xy/uPx;s.y=uView.y-s.y;vec4 w=W(s);float R=min(uSize.x,uSize.y)*.5;vec2 b=uSize*.5-R;
  vec2 q=max(abs(l+w.xy*5.)-b,0.);float d=length(q)-R,A=smoothstep(.8,-.8,d);
  vec2 q2=max(abs(l-vec2(0.,12.))-b,0.);float sh=smoothstep(26.,-20.,length(q2)-R+6.)*.17;
  vec3 c=mix(sheet(s+l*.04),vec3(1.),.74);c=mix(c,light(c,w),.35);c+=smoothstep(2.,0.,abs(d+1.))*.12*step(l.y,0.);
  float rim=smoothstep(1.4,.2,abs(d))*.07;vec4 k=vec4(vec3(.16,.18,.12)*sh,sh);o=(vec4(mix(c,vec3(.1),rim)*A,A)+k*(1.-A))*uOp;}`;

// a figure standing in the water: dry above the line, bent and fading below it, and mirrored on the surface
const SP_V = `#version 300 es
in vec2 a;uniform vec2 uView;uniform vec4 uBox;void main(){vec2 q=mix(uBox.xy,uBox.zw,a*.5+.5)/uView*2.-1.;gl_Position=vec4(q.x,-q.y,0.,1.);}`;
const SP_F = HEAD + `out vec4 o;uniform sampler2D uTex;uniform vec2 uFoot,uImg,uAt,uScale;uniform float uRot,uAloft,uLine,uMir,uTall,uPv,uLod;uniform int uId;uniform vec3 uAir,uRim;
uniform vec4 uTea,uRing[4];uniform int uKind;
vec2 stir(vec2 e){vec2 s=(N(vec2(e*2.6+uT*.22)).xy-.5)*.030;for(int i=0;i<4;i++){vec4 r=uRing[i];if(r.w<=0.)continue;vec2 d=e-r.xy;float l=length(d)+.001,f=l-r.z*.85;s+=d/l*sin(f*21.)*exp(-f*f*16.)*r.w*exp(-r.z*1.5)*smoothstep(0.,.16,r.z)*.62;}return s*min(1.,.16/(length(s)+.001));}      // rings inside the cup
vec4 S(vec2 q){vec2 d=q-uFoot+vec2(0.,uPv);float c=cos(uRot),s=sin(uRot);d=vec2(c*d.x+s*d.y,-s*d.x+c*d.y)-vec2(0.,uPv);vec2 u=(d/uScale+uAt)/uImg;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec4(0.);return textureLod(uTex,u,uLod);}
vec4 lit(vec2 q){vec4 c=S(q);float e=max(1.2,uTall*.0045),r=c.a*(1.-S(q+vec2(-.75,-.66)*e*1.6).a)+c.a*(1.-S(q+vec2(.95,-.3)*e).a)*.6;c.rgb=c.rgb*uAir+uRim*(r*.75+c.a*.035);return c;}
void main(){vec2 s=gl_FragCoord.xy/uPx;s.y=uView.y-s.y;vec4 w=W(s);if(top(s,w)!=uId)discard;float y=s.y-uLine;vec4 c=vec4(0.);
  if(uKind==2){vec2 q=(s-uFoot)/uTall;float h=-q.y;float a=smoothstep(.0,.06,h)*smoothstep(.44,.12,h);vec2 v=vec2(q.x*7.+(N(vec2(h*5.-uT*.35,3.)).x-.5)*3.*h*4.,h*5.-uT*.55);float n=N(v).x*.6+N(v*2.1+9.).y*.4;a*=smoothstep(.46,.86,n)*exp(-q.x*q.x*46.)*.55;o=vec4(vec3(1.,.985,.96)*a,a);return;}
  vec2 te=uTea.z>0.?(s-uTea.xy)/uTea.zw:vec2(9.);float inTea=smoothstep(1.,.985,length(te));
  if(uKind==1){vec2 g=stir(te)*inTea;c=S(s+g*uTea.zw*.55);float sh=dot(g,vec2(-.55,-.83));c.rgb+=c.a*inTea*(vec3(1.,.52,.56)*max(sh,0.)*2.0-vec3(.30,.10,.12)*max(-sh,0.)*1.5);c.rgb=clamp(c.rgb,vec3(0.),vec3(c.a));if(uTea.z>0.&&te.y>1.6){float lit_=smoothstep(.10,.34,c.r-c.b)*c.a;c.rgb=min(c.rgb*(1.+lit_*(.05+.075*sin(uT*1.1))),vec3(c.a));}      // the coaster breathes
    if(uMir>.01&&y>-1.){vec4 r=S(vec2(s.x+w.x*60.,2.*uLine-s.y))*uMir*.6*exp(-y/(uTall*.10));c=mix(c,r,smoothstep(-1.,1.,y));}
    vec2 e=(s-vec2(uFoot.x,uLine-uTall*.012))/(uTall*vec2(.21,.045));float k=exp(-dot(e,e))*.42*(1.-uAloft);c+=vec4(vec3(.07,.055,.04)*k,k)*(1.-c.a);o=c;return;}
  if(uTea.z>0.){vec2 g=stir(te);float cv=(s.x-uFoot.x)/(uTall*.175),bend=uTall*.040*sqrt(max(0.,1.-cv*cv))-uTall*.012+g.y*uTea.w*.25;y-=bend;c=lit(s+g*uTea.zw*.10*smoothstep(-uTall*.03,0.,y));if(y>0.){vec4 u=lit(s+g*uTea.zw*.5),r=lit(vec2(s.x+g.x*uTea.z*.6,2.*(uLine+bend)-s.y+g.y*uTea.w*1.2));u=vec4(u.rgb*vec3(.8,.22,.26)+vec3(.27,.02,.06)*u.a,u.a)*.62*exp(-y/(uTall*.075));r=vec4(r.rgb*.8+vec3(.17,.01,.04)*r.a,r.a)*.40*exp(-y/(uTall*.22));u+=r*(1.-u.a);c=mix(c,u*inTea,smoothstep(-.8,.8,y));}
    float ml=exp(-y*y/3.)*inTea*S(vec2(s.x,uLine+bend-2.)).a*.42;c=mix(c,vec4(1.,.66,.68,1.),ml);o=c;return;}
  if(y<1.)c=lit(s+w.xy*5.)*smoothstep(1.,-1.,y);
  if(uMir<0.){o=c;return;}                                        // cut off clean: standing behind something
  if(y>-1.){vec2 m=amb(s,uT)*(3.+y*.10);vec4 u=lit(s+w.xy*42.+m)*.50*exp(-y/(uTall*.16));vec4 r=lit(vec2(s.x+w.x*60.+m.x*1.5,2.*uLine-s.y+m.y*2.))*uMir*exp(-y/(uTall*.26));u+=r*(1.-u.a);c+=u*smoothstep(-1.,1.,y)*(1.-c.a);}
  vec2 e=(s-vec2(uFoot.x,uLine+uTall*.004))/(uTall*vec2(.17,.030));float k=exp(-dot(e,e))*(uMir>.01?.20:.34)*(1.-uAloft);c+=vec4(vec3(.05,.05,.07)*k,k)*(1.-c.a);o=c;}`;

// tea in the air, and tea on the glass
const DR_V = `#version 300 es
in vec4 p;in vec3 q;uniform vec2 uView;uniform float uPx;out vec3 v;out float k;void main(){vec2 s=p.xy/uView*2.-1.;gl_Position=vec4(s.x,-s.y,0.,1.);gl_PointSize=p.z*2.7*uPx;v=q;k=p.w;}`;
const DR_F = `#version 300 es
precision highp float;in vec3 v;in float k;out vec4 o;void main(){vec2 u=(gl_PointCoord*2.-1.)*1.35;float an=atan(u.y,u.x),R=1.;if(k>.5){u.y-=.12;R=.84+.055*sin(an*2.+v.y)+.030*sin(an*3.+v.y*2.7)+.012*sin(an*7.+v.y*4.1);if(u.y>0.)R+=v.z*pow(max(sin(an),0.),22.)*.46;}else{float c=cos(v.y),z=sin(v.y);u=vec2(c*u.x+z*u.y,-z*u.x+c*u.y);u.y*=1.+.9*v.z;u.x*=1.-.12*v.z;}
  float d=length(u)/R,A=smoothstep(1.,.93,d);if(A<=0.)discard;vec3 n=normalize(vec3(u/R,sqrt(max(1.-d*d,.02))*(k>.5?1.6:1.)));float s=pow(max(dot(n,normalize(vec3(-.5,-.62,.72))),0.),k>.5?46.:30.),b=pow(max(dot(n,normalize(vec3(.4,.72,.45))),0.),3.);
  vec3 c=mix(vec3(.84,.15,.24),vec3(.40,.02,.08),smoothstep(.30,1.,d));c+=vec3(1.,.42,.46)*b*.50;float a=mix(k>.5?.40:.58,.92,smoothstep(.50,.98,d));c=mix(c,vec3(1.),min(s*1.2,1.));a=max(a,s);a*=A*v.x;o=vec4(c*a,a);}`;

export function painter(canvas) {
  const g = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); if (!g) return null;
  const build = (vs, fs, names = ['a']) => {
    const p = g.createProgram();
    for (const [t, src] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) { const s = g.createShader(t); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(s)); g.attachShader(p, s) }
    names.forEach((n, i) => g.bindAttribLocation(p, i, n)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const k = g.getActiveUniform(p, i).name; u[k] = g.getUniformLocation(p, k) } return { p, u };
  };
  const bg = build(BG_V, BG_F), ob = build(OB_V, OB_F), pl = build(PL_V, PL_F), sp = build(SP_V, SP_F), dr = build(DR_V, DR_F, ['p', 'q']), figs = {};
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const dv = g.createVertexArray(), db = g.createBuffer(); g.bindVertexArray(dv); g.bindBuffer(g.ARRAY_BUFFER, db); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 4, g.FLOAT, false, 28, 0); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 3, g.FLOAT, false, 28, 16); g.bindVertexArray(null);
  const tex = mip => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return t };
  const tH = tex(), tD = tex(), tN = tex(), lay = { koi: tex(true), pond: tex(true), sand: tex() };
  { const n = new Uint8Array(256 * 256 * 4); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 256; g.bindTexture(g.TEXTURE_2D, tN); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.REPEAT); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.REPEAT); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 256, 256, 0, g.RGBA, g.UNSIGNED_BYTE, n) }
  for (const k in lay) { g.bindTexture(g.TEXTURE_2D, lay[k]); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)) }
  const flat = a => new Float32Array(a.flatMap(v => [...v]));
  g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
  return {
    resize(W, H, dpr) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); this.dpr = dpr },
    picture(body, src, w, h) { if (!body.tex) body.tex = tex(true); g.bindTexture(g.TEXTURE_2D, body.tex); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); g.generateMipmap(g.TEXTURE_2D); body.pw = w; body.ph = h },
    figure(name, img, meta) { const t = figs[name] = { t: figs[name]?.t || tex(true), m: meta, w: img.width }; g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, t.t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.generateMipmap(g.TEXTURE_2D) },
    draw(w, bodies, t, front, pill, wd, air, glow, cast, rings = new Float32Array(16), bits = [], jam = null) {
      g.viewport(0, 0, canvas.width, canvas.height);
      g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tH); g.texImage2D(g.TEXTURE_2D, 0, g.R16F, w.nx, w.ny, 0, g.RED, g.FLOAT, w.h);
      g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, tD); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, w.mx, w.my, 0, g.RGBA, g.FLOAT, w.dye);
      for (const [i, k] of [[5, 'koi'], [6, 'pond'], [7, 'sand']]) { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, lay[k]); const b = wd[k]; if (b.dirty) { b.dirty = false; g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, k !== 'sand'); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, b.c); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); if (k !== 'sand') g.generateMipmap(g.TEXTURE_2D) } }
      g.activeTexture(g.TEXTURE4); g.bindTexture(g.TEXTURE_2D, tN);
      const cut = wd.split(), LY = new Float32Array(16); wd.lay.forEach((l, i) => LY.set([l.x, l.y, l.R, l.id], i * 4)); const U = { uK: flat(wd.k), uS: flat(wd.s), uL: flat(wd.L), uSky: flat([wd.A.top, wd.A.low, wd.A.disc, wd.B.top, wd.B.low, wd.B.disc]) }, arc = v => Math.sin(Math.PI * v);
      const PU = new Float32Array(12); if (jam) jam.pu.slice(-6).forEach((p, i) => { if (p[0] >= 0 && p[0] < 6) PU.set(p, i * 2) });
      const worlds = u => { g.uniform4f(u.uMus, jam ? jam.amp : 0, jam ? jam.k : .02, jam ? jam.ph : 0, jam ? jam.lvl : 0); if (jam) { g.uniform4f(u.uMb, jam.bsw, jam.shim, jam.cx || 0, jam.cy || 0); g.uniform4f(u.uMt, ...jam.box); g.uniform2fv(u['uPu[0]'], PU); g.uniform3f(u.uMA, ...jam.a); g.uniform3f(u.uMB, ...jam.b) } g.uniform1i(u.uNoise, 4); g.uniform1i(u.uKoi, 5); g.uniform1i(u.uPond, 6); g.uniform1i(u.uSand, 7); g.uniform1i(u.uN, wd.lay.length); g.uniform4fv(u['uLay[0]'], LY); g.uniform4fv(u['uK[0]'], U.uK); g.uniform4fv(u['uS[0]'], U.uS); g.uniform4fv(u['uL[0]'], U.uL); g.uniform3fv(u['uSky[0]'], U.uSky); g.uniform4fv(u['uCalm[0]'], wd.calm); g.uniform1f(u.uClean, wd.clean ? 1 : 0); g.uniform1f(u.uShow, wd.show ?? 1); g.uniform4f(u.uSplit, cut.v, cut.at, cut.w, 0); g.uniform2f(u.uNight, wd.A.night, wd.B.night); g.uniform2f(u.uRise, arc(wd.A.up), arc(wd.B.up)) };
      const common = ({ p, u }) => { g.useProgram(p); g.uniform1i(u.uH, 0); g.uniform1i(u.uDye, 1); g.uniform2f(u.uGrid, w.nx, w.ny); g.uniform2f(u.uDyeGrid, w.mx, w.my); g.uniform2f(u.uView, w.W, w.H); g.uniform1f(u.uCell, w.cell); g.uniform1f(u.uPx, this.dpr); g.uniform4f(u.uFront, front.x, front.y, front.R, front.hole ? 1 : 0); g.uniform1f(u.uT, t); worlds(u) };
      g.disable(g.BLEND); common(bg); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
      g.enable(g.BLEND);
      const actors = near => { const L = cast.filter(a => !!a.front === near && figs[a.p] && a.op > .01); if (!L.length) return; common(sp); const u = sp.u; g.activeTexture(g.TEXTURE2); g.uniform1i(u.uTex, 2); 
        for (const a of L) { const F = figs[a.p], m = F.m, aloft = a.o?.aloft && !a.fly, k = a.h / 2133, top = (m[5] - m[6]) * k * a.sy, half = Math.max(m[4] - m[0], m[0] + m[2] - m[4]) * k * a.sx + 14 + (aloft ? 60 : a.h * .2), R = a.fly ? a.h : 0; g.bindTexture(g.TEXTURE_2D, F.t);
          g.uniform4f(u.uBox, a.x - half - R - (aloft && (a.pv || a.r) ? a.h * .6 : 0), a.foot - top - 14 - R * .3 - (aloft ? 60 + (a.pv || a.r ? a.h * .6 : 0) : 0), a.x + half + R + (aloft && (a.pv || a.r) ? a.h * .6 : 0), a.fly ? Math.min(a.foot + R, a.line) : aloft ? a.foot + (m[1] + m[3] - m[5]) * k * a.sy + 60 + (a.pv || a.r ? a.h * .6 : 0) : Math.max(a.foot, a.line) + a.h * .5); g.uniform2f(u.uFoot, a.x, a.foot); g.uniform2f(u.uImg, m[2], m[3]); g.uniform2f(u.uAt, m[4] - m[0], m[5] - m[1]); g.uniform2f(u.uScale, k * a.sx * a.f, k * a.sy); g.uniform1f(u.uRot, a.r); g.uniform1f(u.uAloft, a.o?.aloft ? 1 : 0); g.uniform1f(u.uLine, aloft ? 1e5 : a.dry && !a.fly ? Math.min(a.line, a.foot) : a.line); g.uniform1f(u.uMir, a.o?.cut ? -1 : a.dry || a.fly ? 0 : a.o?.mir ?? .30); g.uniform1f(u.uTall, a.h); g.uniform1f(u.uPv, a.pv * a.h); g.uniform1f(u.uLod, Math.max(0, Math.log2(F.w / (m[2] * k * this.dpr)) - .35)); g.uniform1i(u.uId, a.id); g.uniform4f(u.uTea, ...(a.o?.tea || [0, 0, 0, 0])); g.uniform1i(u.uKind, a.p === 'steam' ? 2 : a.p === 'cupback' ? 1 : 0); g.uniform4fv(u['uRing[0]'], rings); g.uniform3f(u.uRim, ...a.rim); g.uniform3f(u.uAir, ...air.map(v => Math.min(1, v * .3 + .72) * (a.lum ?? 1))); g.drawArrays(g.TRIANGLE_STRIP, 0, 4) } };
      if (cast) actors(false);
      if (pill && pill.op > .004) { common(pl); const u = pl.u; g.uniform2f(u.uPos, pill.x + pill.w / 2, pill.y + pill.h / 2); g.uniform2f(u.uSize, pill.w, pill.h); g.uniform1f(u.uOp, pill.op); g.drawArrays(g.TRIANGLE_STRIP, 0, 4) }
      common(ob); const u = ob.u; g.activeTexture(g.TEXTURE2); g.uniform1i(u.uTex, 2);
      g.uniform1i(u.uTex2, 3); g.uniform1f(u.uPad, 90); g.uniform3f(u.uAir, ...air);
      for (const b of bodies) {
        const A = b.show || b, B = b.show2 || A; if (b.op < .004 || !A.tex || b.w < 4) continue;
        g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, B.tex || A.tex); g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, A.tex);
        g.uniform2f(u.uTexSize, A.pw, A.ph); g.uniform2f(u.uPos, b.x, b.y); g.uniform2f(u.uSize, b.w, b.h); g.uniform2f(u.uPage, b.frac || 0, b.axis || 0); g.uniform3f(u.uRot, b.rx, b.ry, b.rz + (b.flip || 0));
        g.uniform1f(u.uSub, Math.max(0, Math.min(1, b.sub))); g.uniform1f(u.uOp, Math.max(0, Math.min(1, b.op))); g.uniform1f(u.uLift, Math.max(0, b.lift)); g.uniform1f(u.uPhone, b.phone ? 1 : 0); g.uniform1f(u.uBez, b.form === 'lap' ? 1 : 0); g.uniform2f(u.uWin, ...(b.win || [0, 1])); g.uniform2f(u.uWinY, ...(b.winY || [0, 1])); g.uniform1f(u.uIsl, b.isl ? 1 : 0);
        const mini = b.w < 160 && b.h < 160, N = b.sub > .4 ? 0 : mini ? 3 : 7, wide = mini ? 34 : glow > .01 ? 150 : 90, tight = b.sub > .02 ? wide : 3, T = b.phone ? b.w * .06 : Math.min(9, b.w * .03);
        g.uniform1f(u.uGlow, mini ? 0 : glow); g.uniform1f(u.uPad, wide); g.uniform1f(u.uPart, 0); g.uniform1f(u.uZ, -T); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
        g.uniform1f(u.uPad, tight); g.uniform1f(u.uPart, 1); for (let i = 1; i < N; i++) { g.uniform1f(u.uZ, -T * (1 - i / N)); g.drawArrays(g.TRIANGLE_STRIP, 0, 4) }
        g.uniform1f(u.uPart, 2); g.uniform1f(u.uZ, 0); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
      }
      const wet = on => { const L = bits.filter(b => !!b.on === on && b.a > .01); if (!L.length) return; g.useProgram(dr.p); g.uniform2f(dr.u.uView, w.W, w.H); g.uniform1f(dr.u.uPx, this.dpr); g.bindVertexArray(dv); g.bindBuffer(g.ARRAY_BUFFER, db); g.bufferData(g.ARRAY_BUFFER, new Float32Array(L.flatMap(b => [b.x, b.y, b.r, b.on ? 1 : 0, b.a, b.s, b.v || 0])), g.DYNAMIC_DRAW); g.drawArrays(g.POINTS, 0, L.length); g.bindVertexArray(null) };
      wet(true); if (cast) actors(true); wet(false);
      g.activeTexture(g.TEXTURE0);
    }
  };
}
