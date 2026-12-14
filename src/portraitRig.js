// Normalized landmarks measured on the transparent source, before object-fit.
// Each arm weight extends from its shoulder to its cuff. Feet stay grounded.
const rigs = {
  luna: {
    head: [0.49, 0.1],
    hand: [0.371, 0.217],
    eyes: [0.444, 0.113, 0.535, 0.102],
    wind: 1.1,
    reach: 0.033,
    sign: "☾",
  },
  kai: {
    head: [0.504, 0.09],
    hand: [0.71, 0.508],
    eyes: [0.48, 0.083, 0.55, 0.092],
    wind: 0.33,
    reach: 0.064,
    sign: "⚙",
  },
  mira: {
    head: [0.49, 0.098],
    hand: [0.51, 0.473],
    eyes: [0.421, 0.104, 0.513, 0.09],
    wind: 0.68,
    reach: 0.064,
    sign: "✧",
  },
  sylvia: {
    head: [0.5, 0.09],
    hand: [0.399, 0.5],
    eyes: [0.462, 0.093, 0.521, 0.078],
    wind: 1,
    reach: 0.069,
    sign: "❋",
  },
  aster: {
    head: [0.49, 0.095],
    hand: [0.585, 0.371],
    eyes: [0.457, 0.103, 0.523, 0.092],
    wind: 1.28,
    reach: 0.066,
    sign: "✵",
  },
  close: {
    head: [0.545, 0.218],
    hand: [0.766, 0.572],
    eyes: [0.492, 0.219, 0.638, 0.185],
    wind: 0.4,
    reach: 0.031,
    sign: "☾",
  },
  other: {
    head: [0.5, 0.12],
    hand: [0.5, 0.43],
    eyes: [-1, -1, -1, -1],
    wind: 0.55,
    reach: 0,
    sign: "✧",
  },
};
export function poseFor(id, src) {
  if (src?.endsWith("b0a4b2521f1eed63.png")) return rigs.close;
  return (src?.includes("/art/") && rigs[id]) || rigs.other;
}
const vertex = `
attribute vec2 p;
uniform float t, wind, reach, ratio;
uniform vec2 head,hand;
varying vec2 uv;
varying float gleam;
float bell(vec2 d){return exp(-dot(d,d));}
void main(){
 uv=p;
 float x=p.x-.5,y=p.y;
 float side=hand.x<.5?-1.:1.;
 float inhale=sin(1.39*t-.64);
 float gather=smoothstep(0.,.42,t)*(1.-smoothstep(.42,.89,t));
 float gesture=smoothstep(.23,.89,t)*(1.-smoothstep(1.21,2.55,t));
 float settled=sin(1.22*t)*.045;
 float turn=-.132*gather+.075*gesture+.018*sin(.97*t);
 float shoulder=head.y*1.97;
 float torso=bell(vec2(x*3.9,(y-shoulder-.061)*6.));
 float neck=1.-smoothstep(head.y*1.25,shoulder+.084,y);
 // Anchor the hand as one piece. Let fabric around it take the stretch.
 vec2 arm=max(abs(p-hand)-vec2(.052,.042),vec2(0.));
 float cuff=bell(arm/vec2(.175,.198))*smoothstep(head.y*1.26,head.y*2.19,y);
 float clasp=1.-smoothstep(.09,.16,abs(hand.x-.5));
 vec2 v=p;
 // Head rotation in physical pixels about the base of the neck.
 vec2 d=(p-vec2(head.x,head.y*1.59))*vec2(ratio,1.);
 float a=turn*side;
 vec2 rotated=mat2(cos(a),sin(a),-sin(a),cos(a))*d;
 v+=neck*(rotated-d)/vec2(ratio,1.);
 v.x+=neck*(.009*sin(.77*t)-.029*gather+.012*gesture)*side;
 v.y+=neck*(.009*gather-.007*gesture-.002*inhale);
 v.y+=torso*(.015*gather-.018*gesture-.006*inhale);
 v.x+=torso*x*(.019*inhale+.059*gesture);
 // Raise the hand on an arc, followed by a slower sleeve release.
 v.y-=cuff*reach*(gesture-.22*gather+settled);
 v.x+=side*cuff*reach*(gesture*mix(.72,.13,clasp)+.037*sin(t));
 float wave=sin(y*8.-t*1.65+x*3.)+.45*sin(12.*y-2.15*t);
 float edges=smoothstep(.095,.36,abs(x))*smoothstep(.12,.44,y)*(1.-.88*cuff);
 float trailing=smoothstep(.24,.98,t)*(1.-smoothstep(1.,2.7,t));
 v.x+=wind*edges*(.018*wave+.083*trailing*sin(5.*y-2.*t));
 v.y-=wind*edges*(.008*sin(y*6.-1.3*t)+.042*trailing);
 v.x+=neck*smoothstep(.075,.2,abs(x))*.009*sin(2.5*t+y*11.);
 gleam=(1.-smoothstep(.0,.09,abs(y-.94*(t-.51))))*.29;
 // Leave a transparent margin for moving fabric.
 gl_Position=vec4((v.x-.5)/.76,(.5-v.y)/.60,0.,1.);
}`;
const fragment = `
precision highp float;
uniform sampler2D art;
uniform vec4 eyes;
uniform vec3 tint;
uniform float t;
varying vec2 uv;
varying float gleam;
void main(){
 vec2 q=uv;
 vec2 mid=(eyes.xy+eyes.zw)*.5;
 vec2 span=eyes.zw-eyes.xy;
 float axis=mid.y+(q.x-mid.x)*span.y/max(.02,span.x);
 float height=mid.y*.096;
 vec2 local=vec2((abs(q.x-mid.x)-span.x*.50)/max(.01,.33*span.x),(q.y-axis)/max(height,.003));
 float blink=1.-smoothstep(.02,.116,min(abs(t-.35),abs(mod(t+1.2,5.34)-.15)));
 float lid=blink*(1.-smoothstep(.5,1.,abs(local.x)))*(1.-smoothstep(.02,1.66,abs(local.y)));
 q.y+=sign(local.y)*lid*height*1.15;
 vec4 pixel=texture2D(art,q);
 pixel.rgb*=1.-.70*lid*(1.-smoothstep(0.,.22,abs(local.y-.1)));
 pixel.rgb+=pixel.a*gleam*tint;
 gl_FragColor=pixel;
}`;

// Vertex positions are static. Only the timeline uniform changes per frame.
export function mountRig(canvas, image, rig, tint) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
  });
  if (!gl) return strips(canvas, image, rig);
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(Number(type));
    gl.shaderSource(shader, String(source));
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const vertices = [],
    indices = [],
    cols = 56,
    rows = 100;
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      vertices.push(i / cols, j / rows);
      const k = j * (cols + 1) + i;
      if (i < cols && j < rows)
        indices.push(k, k + 1, k + cols + 1, k + 1, k + cols + 2, k + cols + 1);
    }
  const points = gl.createBuffer(),
    faces = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, points);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, faces);
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint16Array(indices),
    gl.STATIC_DRAW,
  );
  const attr = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(attr);
  gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
  const loc = (name) => gl.getUniformLocation(program, name);
  const clock = loc("t");
  gl.uniform2fv(loc("head"), rig.head);
  gl.uniform2fv(loc("hand"), rig.hand);
  gl.uniform4fv(loc("eyes"), rig.eyes);
  gl.uniform1f(loc("ratio"), image.naturalWidth / image.naturalHeight);
  gl.uniform1f(loc("wind"), rig.wind);
  gl.uniform1f(loc("reach"), rig.reach);
  gl.uniform3fv(
    loc("tint"),
    (tint || "#c1adff")
      .match(/[a-f\d]{2}/gi)
      ?.slice(0, 3)
      .map((s) => parseInt(s, 16) / 255) || [1, 0.8, 1],
  );
  const dispose = () => {
    gl.deleteTexture(tex);
    gl.deleteBuffer(points);
    gl.deleteBuffer(faces);
    gl.deleteProgram(program);
    if (!canvas.isConnected)
      gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
  try {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    if (gl.getError() !== gl.NO_ERROR) {
      dispose();
      return null;
    }
  } catch {
    dispose();
    return null;
  }
  return {
    draw(t) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(clock, t);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    },
    dispose,
  };
}

// Software fallback for browsers without WebGL. Draw cloth and torso bands
// on separate time curves, keeping the source alpha and foot position.
function strips(canvas, image, rig) {
  const ctx = canvas.getContext("2d"),
    w = canvas.width / 1.52,
    h = canvas.height / 1.2;
  if (!ctx) return null;
  return {
    draw(t) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const lift = Math.sin(Math.min(1, t / 2.6) * Math.PI) ** 2;
      const point = (y) =>
        0.1 +
        y -
        (0.005 * Math.sin(1.39 * t) + lift * 0.017) *
          Math.exp(-((y - 0.25) ** 2) * 47);
      for (let j = 0; j < 300; j++) {
        const y = j / 300,
          next = (j + 1) / 300;
        const wave =
          rig.wind * (0.012 + lift * 0.047) * Math.sin(8 * y - t * 1.7) * y;
        ctx.drawImage(
          image,
          0,
          y * image.naturalHeight,
          image.naturalWidth,
          image.naturalHeight / 300,
          w * (0.26 + wave),
          point(y) * h,
          w,
          (point(next) - point(y)) * h + 0.38,
        );
      }
    },
    dispose() {},
  };
}
