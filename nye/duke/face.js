/* Duke's face: one still portrait, bent in real time by a WebGL shader. mouth, energy and blink are 0 to 1. */
window.FACE = (function () {
  let gl, u, cv, ok = false, blink = 0, nextBlink = 2, slow = 0, mouth = 0;
  const fs = `precision highp float;uniform sampler2D tex;uniform vec4 box;uniform float t,m,s,bl;varying vec2 uv;
  float ss(float a,float b,float x){float k=clamp((x-a)/(b-a),0.,1.);return k*k*(3.-2.*k);}
  void main(){float X=box.x+uv.x*box.z,Y=box.y+uv.y*box.w;vec2 c=vec2((X-640.)/210.,(Y-260.)/210.);float wt=exp(-pow(dot(c,c),2.));
  float a=radians(1.7*sin(t*1.25)+1.*sin(t*2.9)*s)*wt,dx=X-640.,dy=Y-480.;float x=640.+dx*cos(a)+dy*sin(a),y=480.-dx*sin(a)+dy*cos(a)-(2.2*sin(t*3.7)*s)*wt;
  y+=5.*s*exp(-pow((x-640.)/110.,2.)-pow((y-182.)/17.,2.));float r=abs(x-630.);if(r<165.)y+=3.*sin(t*9.)*m*clamp((r-70.)/70.,0.,1.)*exp(-pow((y-335.)/38.,2.));
  float ym=348.-.10*(x-636.),q=(x-636.)/40.,d=17.*m*exp(-q*q*q*q),j=8.*m*exp(-pow((x-636.)/105.,2.)),g=y-ym,yb=125.;
  float ins=ss(-.6,.9,g)*ss(-.6,.9,d-g)*ss(1.5,4.,d);float src=g>yb?g:(g>0.?(g<d?0.:(g-d)*yb/(yb-d)):g);src-=j*exp(-pow((g-65.)/38.,2.));float y2=ym+src,lid=0.;
  for(int i=0;i<2;i++){vec2 e=i==0?vec2(562.,246.):vec2(669.,226.);float k=pow((x-e.x)/25.,2.)+pow((y-e.y)/12.,2.),edge=e.y-12.+25.*bl;float lm=(1.-ss(.75,1.1,k))*step(y,edge);if(lm>.5)y2=y-20.;if(bl>.2)lid+=lm*exp(-pow((y-edge)/1.6,2.));}
  vec3 col=texture2D(tex,vec2(x/1280.,y2/720.)).rgb;float v=clamp(g/max(d,1.),0.,1.);vec3 dk=vec3(.243,.086,.11),mc=dk*(1.-v)+vec3(.745,.275,.282)*ss(.45,.9,v)+dk*v*.3;col=mix(col,mc,ins);col=mix(col,vec3(.31,.18,.12),clamp(lid,0.,1.)*.6);gl_FragColor=vec4(col,1.);}`;
  function init(canvas) {
    cv = canvas; gl = cv.getContext('webgl'); const img = new Image(); img.src = 'duke/face.jpg';
    if (!gl) { img.style.cssText = 'width:100%;height:100%;object-fit:cover'; cv.replaceWith(img); return; }
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; }, p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 uv;void main(){uv=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
    u = {}; for (const n of ['box', 't', 'm', 's', 'bl']) u[n] = gl.getUniformLocation(p, n);
    img.onload = () => { gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); ok = true; };
  }
  function draw(t, level) {
    mouth += (level - mouth) * .55; slow += (level - slow) * .06;
    if (t > nextBlink) { const k = (t - nextBlink) / .17; blink = k < 1 ? Math.sin(k * Math.PI) : 0; if (k >= 1) nextBlink = t + 2.4 + Math.random() * 2.6; }
    if (!ok) return; const d = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (!w || !h) return;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h);
    let bh = 700, bw = bh * w / h; if (bw > 1200) { bw = 1200; bh = bw * h / w; } gl.uniform4f(u.box, 638 - bw / 2, Math.max(4, 355 - bh / 2), bw, bh);
    gl.uniform1f(u.t, t); gl.uniform1f(u.m, mouth); gl.uniform1f(u.s, slow); gl.uniform1f(u.bl, blink); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return { init, draw };
})();
