// Open water at a depth set by uDepth: 0 just under the surface, 1 in the
// midnight zone. There is no sea floor: the view sinks through open water, the
// light from above fading as it goes, and every term changes smoothly with depth.
uniform float uDepth;
// How far the view has gone down past the surface's own picture, in screens.
uniform float uDown;
float bokeh(vec2 P, float cell, float r, float seed, float density, out vec3 tint){
  vec2 g=P/cell, id=floor(g), f=fract(g)-.5; float acc=0.; tint=vec3(0);
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 o=vec2(x,y), c=id+o+seed;
    if(hash(c)>density) continue;
    vec2 p=o+vec2(hash(c+1.3),hash(c+2.7))-.5-f;
    float rr=r*(.4+hash(c+4.1)*.9);
    float d=length(p)*cell;
    float v=smoothstep(rr,rr*.6,d)*(.3+.7*hash(c+5.5));
    acc+=v; tint+=v*mix(vec3(.4,1.,.95),vec3(.3,.6,1.),hash(c+8.));
  }
  return acc;
}
vec3 scene(vec2 P){
  vec2 uv=P/R; float D=uDepth;
  // How much daylight reaches this depth: falls off quickly, as it does in water.
  float L=exp(-D*4.2)-exp(-4.2)*D;

  // Water colour: turquoise in the shallows, blue lower, ink-dark navy at depth.
  vec3 shallowTop=vec3(.16,.62,.66), shallowBot=vec3(.03,.24,.36);
  vec3 midTop=vec3(.03,.20,.34),     midBot=vec3(.008,.06,.13);
  vec3 deepTop=vec3(.012,.035,.07),  deepBot=vec3(.002,.006,.016);
  float a=smoothstep(0.,.55,D), b=smoothstep(.45,1.,D);
  vec3 top=mix(mix(shallowTop,midTop,a),deepTop,b);
  vec3 bot=mix(mix(shallowBot,midBot,a),deepBot,b);
  // Light comes from above: the gradient is steep near the surface and flattens with depth.
  float gy=pow(max(uv.y,0.),mix(1.1,2.2,D));
  vec3 col=mix(bot,top,gy);
  // A soft glow where the sun sits overhead, shrinking and dimming as the view sinks.
  vec2 sunAt=vec2(.6,1.08+.25*D);
  vec2 dv=(uv-sunAt)*vec2(1.6,2.2);
  float glow=exp(-dot(dv,dv)/mix(.18,.05,D));
  col+=vec3(.55,.9,.88)*glow*L*.9;

  // The underside of the surface and Snell's window, seen only near the top.
  float s=smoothstep(.22,.0,D);
  if(s>0.){
    vec2 q=vec2(uv.x*2.2,(1.-uv.y)*9.);
    float w=fbm(q+fbm(q*1.7)*1.5);
    col+=vec3(.6,.95,.95)*smoothstep(.86,1.,uv.y)*(.5+.9*w)*s*.8;
    // The bright net of the waves' undersides, foreshortened toward the horizon.
    float z=1./(1.06-uv.y);
    vec2 g=vec2((uv.x-.6)*z*3.,z*1.4);
    float c1=abs(noise(g*2.+fbm(g*1.3)*.8)-.5), c2=abs(noise(g*2.6+4.+fbm(g*1.7)*.8)-.5);
    float net=pow(smoothstep(.09,0.,min(c1,c2)),1.5);
    col+=vec3(.75,1.,.98)*net*smoothstep(.72,.98,uv.y)*s*.55;
    float win=exp(-pow((uv.x-.6)*2.4,2.)-pow((1.-uv.y)*5.5,2.))*s;
    col+=vec3(1.,.98,.86)*win*(.5+.6*w);
  }

  // God rays fanning down from the sun; with depth they shorten, soften and fade.
  vec2 src=vec2(sunAt.x*R.x,R.y*(1.35+.3*D)); vec2 v=P-src; float ang=atan(v.x,-v.y);
  float dist=length(v)/R.y;
  float rays=pow(fbm(vec2(ang*14.,1.3)),3.)*1.4
    +pow(noise(vec2(ang*34.,.5)),5.)*1.3
    +pow(noise(vec2(ang*90.,3.)),8.)*1.1*(1.-.6*D)
    +pow(noise(vec2(ang*210.,7.)),12.)*.5*(1.-D);
  // Shafts break up along their length where the water above them moves.
  rays*=.65+.35*noise(vec2(ang*55.,dist*5.))+.15*noise(vec2(ang*160.,dist*14.));
  float reach=mix(-.1,.75,smoothstep(0.,.7,D));
  col+=vec3(.5,.92,.9)*rays*smoothstep(reach,1.,uv.y)*L*.55;

  // Slow clouds of plankton and silt that catch the light.
  float haze=fbm3(vec3(uv*vec2(2.4,3.4),D*3.));
  float hazeFine=fbm(uv*vec2(7.,10.)+haze*2.);
  col+=mix(vec3(.10,.30,.32),vec3(.03,.08,.16),a)*(haze*.6+hazeFine*.25-.35)*mix(.55,.25,D)*(.35+.65*gy);

  // Fine dust, a pixel or two across, catching the light: keeps the water crisp.
  vec2 cell=floor(P/3.); float h=hash(cell+.37);
  float dust=pow(h,60.)*smoothstep(1.3,.2,length(fract(P/3.)-.5-(vec2(hash(cell+1.1),hash(cell+2.2))-.5)*.8)*2.2);
  col+=mix(vec3(.5,.7,.8),vec3(.85,1.,.95),L)*dust*(.18+.6*L*gy+.3*D);
  // Marine snow: soft drifting particles, out of focus near the lens.
  vec3 t1,t2,t3;
  float m1=bokeh(P,60.,3.,1.,.25,t1), m2=bokeh(P,140.,7.,9.,.12,t2), m3=bokeh(P,380.,26.,17.,.08,t3);
  vec3 snowC=mix(vec3(.55,.7,.8),vec3(.9,1.,.95),L);
  col+=snowC*(m1*.10+m2*.07+m3*.025)*(.45+.55*L+.35*D);
  // Bioluminescence: cyan and blue sparks once it is dark enough to see them.
  vec3 b1,b2; float g1=bokeh(P,90.,4.,31.,.10,b1), g2=bokeh(P,220.,9.,47.,.05,b2);
  col+=(b1*.9+b2*.5)*smoothstep(.5,.95,D)*1.8;

  col*=1.-.3*pow(length(uv-vec2(.45,.55))*1.25,2.);
  // Room for the menu on the left.
  col*=mix(.4,1.,smoothstep(.04,.45,uv.x));
  return col;
}
// Four samples a pixel smooth the edges of the rays and specks without softening them.
void main(){
  vec2 P=gl_FragCoord.xy-vec2(0.,uDown*R.y);
  vec3 c=scene(P+vec2(-.25,-.25))+scene(P+vec2(.25,-.25))+scene(P+vec2(-.25,.25))+scene(P+vec2(.25,.25));
  fragColor=vec4(grade(c*.25,P/R),1);
}
