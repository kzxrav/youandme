// Render the distant hall on its own layer. Mip levels soften the backdrop as focus shifts.
function theatre(image){
 const layer=document.querySelector('#stage'),gl=layer.getContext('webgl',{alpha:false,antialias:false});
 if(!gl)return null;
 const p=gl.createProgram();
 function shader(type,src){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s)
 }
 shader(gl.VERTEX_SHADER,'attribute vec2 a;varying vec2 uv;void main(){gl_Position=vec4(a,0.,1.);uv=vec2(a.x,-a.y)*.5+.5;}');
 shader(gl.FRAGMENT_SHADER,`precision highp float;
 varying vec2 uv;uniform sampler2D hall;uniform vec4 rect;uniform vec3 mood;
 void main(){
 float t=mood.x, z=mood.y, pulse=mood.z;
 vec2 v=uv*rect.xy+rect.zw;
 float cloth=(1.-smoothstep(.03,.22,v.x+.22*v.y))*(1.-smoothstep(.29,.35,v.y));
 v.x+=cloth*(.008*sin(15.*v.y+t)+.005*cos(25.*v.y-1.32*t));
 float floorMask=smoothstep(.235,.32,v.y);
 vec3 col=texture2D(hall,v,2.95*z).rgb;
 float flicker=.07*sin(t*4.+v.x*39.)+.043*sin(t*8.7-v.x*21.);
 col*=.89+(.15*pulse+flicker)*(1.-floorMask);
 float beam=uv.x+.35*uv.y-.38-.19*sin(.63*t);
 col+=vec3(1.,.63,.29)*(.085+.037*pulse)*exp(-42.*beam*beam)*(1.-uv.y);
 col*=1.-.19*floorMask*(.5+.5*cos(14.*uv.x+2.*uv.y+t));
 gl_FragColor=vec4(col,1.);}`);
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))return null;gl.useProgram(p);
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const loc=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
 const src=document.createElement('canvas');src.width=2048;src.height=1024;src.getContext('2d').drawImage(image,0,0,2048,1024);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.generateMipmap(gl.TEXTURE_2D);
 const rect=gl.getUniformLocation(p,'rect'),mood=gl.getUniformLocation(p,'mood');
 return (w,h,x,y,time,z,pulse)=>{
  if(gl.isContextLost())return false;
  let d=Math.min(1.25,Math.sqrt(990000/(innerWidth*innerHeight)));
  if(layer.width!==Math.round(innerWidth*d)||layer.height!==Math.round(innerHeight*d)){
   layer.width=Math.round(innerWidth*d);layer.height=Math.round(innerHeight*d);gl.viewport(0,0,layer.width,layer.height)
  }
  gl.uniform4f(rect,innerWidth/w,innerHeight/h,-x/w,-y/h);gl.uniform3f(mood,time,z,pulse);gl.drawArrays(gl.TRIANGLES,0,3);return true
 }
}
