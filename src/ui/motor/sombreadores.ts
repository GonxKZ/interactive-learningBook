/**
 * Programas de la tarjeta gráfica.
 *
 * Todo sólido pasa por un par de sombreadores que lo pintan de dos maneras a la vez, grabado en tinta y en su
 * materia, y las mezclan. El corte se decide píxel a píxel: donde deja ver el interior de un sólido se pinta su
 * sección, con el rayado de su material y a la profundidad exacta del plano.
 *
 * Cada color sale ya como se verá en pantalla. Así una línea de tinta pesa lo mismo que la que pinta el navegador.
 */
import { PASO_MINIMO, TONO_DE_CRUCE, TONO_MAXIMO } from '#dominio/grabado/rayado.ts';
import { MATERIALES } from '#dominio/montaje/montaje.ts';

const N = MATERIALES.length;

export const VERTICES = `#version 300 es
precision highp float;
precision highp sampler2D;
layout(location=0) in vec4 a_signo;    // esquina de la forma y marca de «por dentro»
layout(location=1) in vec3 a_normal;
layout(location=2) in vec3 i_en;
layout(location=3) in vec3 i_semi;
layout(location=4) in vec4 i_giro;
layout(location=5) in vec4 i_hechura;  // canto (o arco), pared, material, tono
layout(location=6) in vec4 i_dato;     // luz, lleno, presencia, pieza
layout(location=7) in vec4 i_aparte;   // hacia dónde y en qué puesto
layout(location=8) in float i_quien;
layout(location=9) in vec4 i_punto;    // solo en las nubes
uniform mat4 u_vp;
uniform vec4 u_nivel;                  // origen del nivel visto desde el ojo, y escala
uniform vec4 u_encaje;                 // cómo está girado el nivel respecto al que se mira
uniform int u_forma;                   // 0 caja, 1 cilindro, 2 esfera, 3 vaso, 4 hilo, 5 hoja, 6 nube, 7 losa, 8 contenido de un vaso
uniform bool u_repite;
uniform bool u_conLuces;
uniform vec3 u_paso; uniform ivec3 u_cuantas; uniform ivec4 u_ventana; uniform ivec3 u_menos;
uniform vec2 u_despiece;               // avance y cuántos turnos hay
uniform sampler2D u_piezas;
uniform sampler2D u_luces;
uniform vec3 u_centro;
uniform vec3 u_haciaLuz;
uniform vec4 u_desde;                  // punto del que sale la materia, y hasta dónde llega (0: entra por el lado de la luz)
out vec3 v_rel; out vec3 v_c; out vec3 v_normal; out vec3 v_nl; out float v_fase;
flat out vec3 v_semi; flat out vec4 v_hechura; flat out vec4 v_dato; flat out float v_resalte; flat out int v_forma; flat out uvec2 v_quien;
vec3 girar(vec3 v, vec4 q){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
float apartado(){ float t = clamp(u_despiece.x * u_despiece.y - i_aparte.w, 0., 1.); return t * t * (3. - 2. * t); }
void main(){
  vec3 en = i_en; vec3 semi = i_semi; float canto = i_hechura.x; float luz = i_dato.x; float lleno = i_dato.y;
  uint copia = 0u; bool falta = i_dato.z < .002;
  if(u_repite){
    ivec2 cf = ivec2(gl_InstanceID % u_ventana.z, (gl_InstanceID / u_ventana.z) % u_ventana.w);
    ivec3 c = ivec3(u_ventana.x + cf.x, gl_InstanceID / (u_ventana.z * u_ventana.w), u_ventana.y + cf.y);
    if(c == u_menos) falta = true;
    en += vec3(c) * u_paso; int n = (c.y * u_cuantas.z + c.z) * u_cuantas.x + c.x; copia = uint(n);
    if(u_conLuces){ float l = texelFetch(u_luces, ivec2(n % 1024, n / 1024), 0).r; if(u_forma == 3 || u_forma == 8) lleno = l; else luz = l; }
  }
  vec4 pieza = texelFetch(u_piezas, ivec2(int(i_dato.w), 0), 0); vec3 mano = texelFetch(u_piezas, ivec2(int(i_dato.w), 1), 0).xyz;
  vec3 p; vec3 n = a_normal; vec3 nl = a_normal; v_c = vec3(0.);
  if(u_forma == 4){                  // hilo: i_semi es el vector hasta el otro extremo
    float t = a_signo.x; vec3 sube = vec3(0., canto * 4., 0.);
    vec3 tang = normalize(semi + sube * (1. - 2. * t)); vec3 lado = normalize(cross(abs(tang.y) > .98 ? vec3(1., 0., 0.) : vec3(0., 1., 0.), tang));
    n = lado * a_normal.x + cross(tang, lado) * a_normal.y; float r = i_hechura.y * i_dato.z;
    p = semi * t + sube * t * (1. - t) + n * r; float l = length(semi); v_c = vec3(a_normal.x, (t - .5) * l, a_normal.y); semi = vec3(r, l * .5, r);
  } else if(u_forma == 6){           // nube: cada punto trae su sitio y su tamaño
    semi = vec3(i_semi.x * i_punto.w); p = i_punto.xyz + a_signo.xyz * semi; v_c = a_signo.xyz * semi; if(i_punto.w <= 0.) falta = true;
  } else if(u_forma == 5){ p = a_signo.xyz; v_c = p; }
  else {
    semi *= i_dato.z; canto = min(canto, min(semi.x, min(semi.y, semi.z)));
    vec3 s = a_signo.xyz; float base = 0.;
    if(u_forma == 8){                // lo que llena un vaso: una columna hasta su nivel
      float pared = i_hechura.y; float alto = max(0., (semi.y * 2. - pared * 1.6) * lleno); if(lleno < .004) falta = true;
      semi = vec3(semi.x - pared * 1.02, alto * .5, semi.z - pared * 1.02); base = pared; canto = min(canto, semi.x * .06); p = s * (semi - canto) + n * canto; luz = 1.;
    }
    else if(u_forma == 3 && a_signo.w > .5) p = vec3(s.x * (semi.x - i_hechura.y), s.y * semi.y + (s.y < 0. ? i_hechura.y : 0.), s.z * (semi.z - i_hechura.y));
    else if(u_forma == 2 || u_forma == 3) p = s * semi;
    else p = s * (semi - canto) + n * canto;
    v_c = p; p.y += semi.y + base;
  }
  p = girar(p, i_giro) + en; n = girar(n, i_giro);
  p += i_aparte.xyz * apartado() + mano;
  n = girar(n, u_encaje); v_nl = nl; v_normal = n; v_semi = semi; v_rel = girar(p, u_encaje) * u_nivel.w + u_nivel.xyz;
  v_fase = u_desde.w > 0. ? clamp(length(v_rel - u_desde.xyz) / u_desde.w, 0., 1.) : .5 - .5 * clamp(dot(v_rel - u_centro, u_haciaLuz) / .3, -1., 1.);
  v_hechura = i_hechura; v_dato = vec4(luz, lleno, i_dato.zw); v_resalte = pieza.x; v_forma = u_forma; v_quien = uvec2(uint(i_quien + .5) + 1u, copia);
  gl_Position = falta ? vec4(2., 2., 2., 1.) : u_vp * vec4(v_rel, 1.);
}`;

const COMUN = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow; precision highp sampler2D;
in vec3 v_rel; in vec3 v_c; in vec3 v_normal; in vec3 v_nl; in float v_fase;
flat in vec3 v_semi; flat in vec4 v_hechura; flat in vec4 v_dato; flat in float v_resalte; flat in int v_forma; flat in uvec2 v_quien;
uniform vec4 u_corte;                  // plano visto desde el ojo; la normal mira hacia lo que se quita
uniform mat4 u_vp;
uniform vec4 u_rayo;                   // hacia la luz, con w = 1, al hacer su sombra; si no, los rayos salen del ojo
uniform vec3 u_paso; uniform ivec4 u_ventana; uniform vec4 u_losa;   // en una losa: esquina x, esquina z, semiancho y semifondo (negativo si es redonda)
vec3 g_p; vec3 g_n; bool g_tapa;
vec2 enLosa(){ return (v_c.xz - u_losa.xy) / u_paso.xz; }
void cortar(){
  if(v_forma == 7){
    ivec2 c = ivec2(floor(enLosa()));
    if(c.x >= u_ventana.x && c.y >= u_ventana.y && c.x < u_ventana.x + u_ventana.z && c.y < u_ventana.y + u_ventana.w) discard;
  }
  g_p = v_rel; g_n = normalize(v_normal); g_tapa = false;
#ifdef CORTE
  if(dot(u_corte.xyz, v_rel) + u_corte.w > 0.) discard;
  if(!gl_FrontFacing){
    vec3 rayo = u_rayo.w > .5 ? u_rayo.xyz : -v_rel;
    float t = -(dot(u_corte.xyz, v_rel) + u_corte.w) / dot(u_corte.xyz, rayo);
    g_tapa = true; g_p = v_rel + rayo * t; g_n = u_corte.xyz;
  }
  vec4 q = u_vp * vec4(g_p, 1.);
  // Dos sólidos encajados comparten el plano del corte: gana el que se declara después, que es el de dentro.
  gl_FragDepth = clamp(q.z / q.w * .5 + .5 - (g_tapa ? float(v_quien.x % 2048u) * 3e-7 : 0.), 0., 1.);
#endif
}`;

export const SOMBRA = `${COMUN}
void main(){ cortar(); }`;

export const IDENTIDAD = `${COMUN}
layout(location=0) out uvec4 o_quien;
void main(){ cortar(); o_quien = uvec4(v_quien, 0u, 0u); }`;

const LUZ = `
uniform mat4 u_solVp; uniform mat4 u_domoVp; uniform sampler2DShadow u_sol; uniform sampler2DShadow u_domo;
uniform vec3 u_solDir; uniform vec3 u_domoDir; uniform vec3 u_alto; uniform float u_sesgo; uniform float u_sesgoDomo;
uniform float u_revela;                // 0: en movimiento; 1: una de las muestras que se suman en reposo
uniform vec3 u_solLuz; uniform vec3 u_cielo; uniform vec3 u_rebote;
float mirar(sampler2DShadow mapa, mat4 vp, vec3 p, float ancho){
  vec3 s = (vp * vec4(p, 1.)).xyz * .5 + .5;
  if(any(lessThan(s, vec3(0.))) || any(greaterThan(s, vec3(1.)))) return 1.;
  float t = ancho / float(textureSize(mapa, 0).x); float suma = 0.;
  for(int y = -1; y <= 1; y++) for(int x = -1; x <= 1; x++) suma += texture(mapa, vec3(s.xy + vec2(x, y) * t, s.z));
  return suma / 9.;
}
float directa(vec3 p, vec3 n){ return mirar(u_sol, u_solVp, p + n * u_sesgo, mix(1.7, 1., u_revela)); }
vec3 ambiente(vec3 p, vec3 n){
  float h = dot(n, u_alto); vec3 suelo = u_rebote * (.5 - .5 * h);
  if(u_revela < .5) return u_cielo * (.5 + .5 * h) + suelo;
  return u_cielo * 2. * max(dot(n, u_domoDir), 0.) * mirar(u_domo, u_domoVp, p + n * u_sesgoDomo, 1.) + suelo;
}
vec3 aPantalla(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec3 neutro(vec3 c){                   // Khronos PBR Neutral: comprime las luces sin virar el color
  float p = max(c.r, max(c.g, c.b)); if(p < .76) return c;
  float d = 1. - .76; float q = 1. - d * d / (p + d - .76); c *= q / p; return mix(c, vec3(q), 1. - 1. / (.15 * (p - q) + 1.));
}`;

export const SOLIDO = `${COMUN}
${LUZ}
uniform vec4 u_mat[${3 * N}];          // color y metal; rugosidad, rayado de sección, irisado y palidez; oscuridad y trazo en tinta
uniform mat3 u_vista; uniform sampler2D u_luces; uniform bool u_conLuces; uniform ivec3 u_cuantas;
uniform vec3 u_dato; uniform vec3 u_acento; uniform vec3 u_seccion; uniform vec3 u_papel; uniform vec3 u_tinta;
uniform float u_pixel; uniform vec4 u_nivel; uniform vec2 u_niebla; uniform float u_materia; uniform float u_foco; uniform float u_densidad; uniform bool u_oscuro;
layout(location=0) out vec4 o_color; layout(location=1) out vec4 o_marca;
float luminancia(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
float azar(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(azar(i), azar(i + vec2(1, 0)), f.x), mix(azar(i + vec2(0, 1)), azar(i + vec2(1, 1)), f.x), f.y); }

/* ---- Grabado ---- */
float linea(float d, float g){ return clamp(g * .5 + .5 - d, 0., min(1., g)); }
/* v, posición a través de las líneas; a, a lo largo; px, píxeles por unidad. Al acercarse nacen líneas entre las líneas. */
float rayar(float v, float a, float px, float tono){
  float minimo = ${PASO_MINIMO.toFixed(2)} * u_densidad; float paso = exp2(-floor(log2(px / minimo))); float s = px * paso; float t = s / minimo - 1.; float g = t * t * (3. - 2. * t);
  float x = v / paso; float gruesa = abs(fract(x + .5) - .5) * s; float nueva = abs(fract(x) - .5) * s;
  float pulso = .8 + .4 * ruido(vec2(a / paso * .09, floor(x * 2. + .5) * 3.7)); float w = tono * s / (1. + g) * pulso;
  return max(linea(gruesa, w), linea(nueva, w * g));
}
float porUnidad(float v){ return 1. / max(length(vec2(dFdx(v), dFdy(v))), 1e-9); }

/* ---- Lo que se refleja en un metal ---- */
float panel(vec3 d, vec3 eje, vec3 lado, vec2 semi, float r){
  float a = dot(d, eje); if(a <= .02) return 0.; vec2 q = vec2(dot(d, lado), dot(d, cross(eje, lado))) / a; vec2 b = smoothstep(semi + .06 + r, semi - .02 - r * .8, abs(q)); return b.x * b.y;
}
vec3 estudio(vec3 d, float r){
  vec3 c = mix(u_rebote * .7, u_cielo * .66, smoothstep(-.35 - r, .55 + r, d.y * .8 + d.z * .4));
  c += u_solLuz * 1.1 * panel(d, normalize(vec3(-.5, .72, .5)), normalize(vec3(.8, .1, .6)), vec2(.66, .36), r * .9);
  c += u_solLuz * .5 * panel(d, normalize(vec3(.8, .3, .1)), normalize(vec3(.2, 0., .9)), vec2(.14, .85), r * .8);
  c += u_solLuz * .34 * panel(d, normalize(vec3(0., .8, -.6)), vec3(1., 0., 0.), vec2(1.2, .1), r * .8);
  return c;
}
/* Rayado de una sección, con el paso fijo en pantalla: cambia por octavas y no se nota. */
float rayas(vec2 q, int tipo, float px){
  float paso = log2(px * 8.5); float base = exp2(floor(paso)); float f = fract(paso); float total = 0.;
  for(int i = 0; i < 2; i++){
    float k = base * (i == 0 ? 1. : 2.); vec2 r = q / k; float w = 1.05 * px / k; float d; float a = abs(fract(r.x + r.y) - .5), b = abs(fract(r.x - r.y) - .5);
    if(tipo == 1) d = .5 - a; else if(tipo == 2) d = .5 - b; else if(tipo == 3) d = .5 - max(a, b); else if(tipo == 5) d = .5 - abs(fract(r.y * 1.3) - .5);
    else if(tipo == 6) d = length(fract(vec2(r.x, r.y) + vec2(0., .5 * floor(r.x))) - .5) - .06; else return 0.;
    total += smoothstep(w * 1.3, w * .3, d) * (i == 0 ? 1. - f : f);
  }
  return total;
}
void main(){
  cortar();
  int m = int(v_hechura.z + .5); bool contenido = v_forma == 8; if(contenido) m = ${N - 1};
  vec4 m0 = u_mat[m * 3], m1 = u_mat[m * 3 + 1], m2 = u_mat[m * 3 + 2];
  float aclara = contenido ? 0. : v_hechura.w;
  vec3 color = m0.rgb * (aclara >= 0. ? 1. + aclara * 1.6 : 1. + aclara * .8); float metal = m0.a, rug = m1.x, irisa = m1.z;
  float luz = v_forma == 3 ? 0. : v_dato.x; float px = length(g_p) * u_pixel; vec3 an = abs(v_nl);
  if(m == ${N - 1}) luz = 1.;
  bool arriba = an.y > .7; bool curva = (v_forma == 1 || v_forma == 3 || v_forma == 8) && !arriba; if(v_forma == 2 || v_forma == 6 || v_forma == 4) curva = true;
  float hueco = 0.;
  if(v_forma == 7 && arriba && v_nl.y > 0. && !g_tapa){          // miles de copias vistas desde arriba
    vec2 r = enLosa(); vec2 celda = floor(r); vec2 e = (fract(r) - .5) * u_paso.xz; float w = max(length(fwidth(v_c.xz)), 1e-9);
    int i = int(celda.y) * u_cuantas.x + int(celda.x); if(u_conLuces) luz = texelFetch(u_luces, ivec2(i % 1024, i / 1024), 0).r;
    bool redonda = u_losa.w < 0.; vec2 semi = vec2(u_losa.z, abs(u_losa.w)); float d = redonda ? length(e) - semi.x : max(abs(e.x) - semi.x, abs(e.y) - semi.y);
    float nitidez = clamp(1.8 - w / min(u_paso.x, u_paso.z) * 1.7, 0., 1.); float area = u_paso.x * u_paso.z; float llena = redonda ? 3.1416 * semi.x * semi.x / area : 4. * semi.x * semi.y / area;
    hueco = 1. - mix(llena, smoothstep(w, -w, d), nitidez); if(redonda) luz *= mix(.62, smoothstep(w, -w, d + semi.x * .2), nitidez);
  }

  /* ---- En materia ---- */
  vec3 v = -normalize(g_p); vec3 n = g_n; if(!g_tapa && !gl_FrontFacing) n = -n; vec3 materia;
  float s = 1.; float nl = max(dot(n, u_solDir), 0.); if(nl > 0. || g_tapa) s = directa(g_p, n);
  if(g_tapa){
    vec3 lado = normalize(cross(vec3(0., 1., 0.), n)); vec2 q = vec2(dot(g_p - u_nivel.xyz, lado), g_p.y - u_nivel.y);
    vec3 fondo = mix(color, u_seccion, m == ${N - 1} ? .1 : m1.w); float r = rayas(q, int(m1.y + .5), px);
    vec3 tinta = luminancia(fondo) > .22 ? fondo * .3 : mix(fondo, vec3(.8), .42);
    materia = mix(fondo, tinta, r * .85) * (u_solLuz * .36 + ambiente(g_p, u_alto) * .6 + u_solLuz * .14 * s);
  } else {
    float grano = m == 0 || m == 1 ? .06 * (ruido(gl_FragCoord.xy * .9) - .5) : m == 2 ? .2 * (azar(floor(v_c.xz / max(v_semi.x, 1e-9) * 150.)) - .5) : 0.; color *= 1. + grano;
    color = mix(color, u_dato, luz); metal *= 1. - luz; rug = mix(rug, .5, luz); color *= 1. - hueco * .86; metal *= 1. - hueco;
    vec3 amb = ambiente(g_p, n); vec3 r = reflect(-v, n); float nv = max(dot(n, v), 0.); vec3 rv = vec3(dot(r, u_vista[0]), dot(r, u_vista[1]), dot(r, u_vista[2]));
    vec3 f0 = mix(vec3(.04), color, metal); vec3 f = f0 + (max(vec3(1. - rug), f0) - f0) * pow(1. - nv, 5.);
    if(irisa > 0. && luz < .5){
      vec3 arco = .5 + .5 * cos(6.2832 * (dot(rv, vec3(.9, 1.3, .7)) + nv * .5 + aclara + vec3(0., .33, .67)));
      f *= mix(vec3(1.), arco * 1.8, irisa); f += arco * irisa * .03;
    }
    vec3 difusa = color * (1. - metal) * (u_solLuz * nl * s * .92 + amb * .78);
    float a2 = rug * rug * rug * rug + 1e-4; float nh = max(dot(n, normalize(v + u_solDir)), 0.); float dd = nh * nh * (a2 - 1.) + 1.;
    float brillo = min(a2 / (3.1416 * dd * dd) * nl * s * .22, 6.);
    materia = difusa + f * (estudio(rv, rug * .55) * (.6 + .4 * s) + u_solLuz * brillo) + metal * color * amb * .24;
  }
  materia += u_dato * luz * .5 * (1. - hueco); materia = aPantalla(neutro(materia));

  /* ---- En tinta ---- */
  float l = clamp((dot(n, u_solDir) + .35) / 1.2, 0., 1.); float tono = (.6 - .56 * l * l * (3. - 2. * l)) * .82 + m2.x * .62 - aclara * .12;
  float sombra = l > .2 ? 1. - s : 0.; float cruce = 0.; vec2 q; vec2 dim;
  if(g_tapa){ vec3 lado = normalize(cross(vec3(0., 1., 0.), n)); q = vec2(dot(g_p - u_nivel.xyz, lado), g_p.y - u_nivel.y); dim = vec2(1e6); tono = .1; sombra = 0.; }
  else if(curva){ q = vec2(v_nl.x, v_c.y); dim = vec2(1e6, v_semi.y * 2.); }
  else if(arriba){ q = v_c.xz; dim = v_semi.xz * 2.; } else if(an.z > an.x){ q = v_c.xy; dim = v_semi.xy * 2.; } else { q = v_c.zy; dim = v_semi.zy * 2.; }
  vec2 pxs = vec2(porUnidad(q.x), porUnidad(q.y));
  if(curva) tono += .16 * pow(abs(dot(n, u_vista[0])), 3.);
  if(u_oscuro) tono = clamp(.4 - tono * .62, .015, .42) * (1. - .82 * sombra);
  else { tono += .27 * sombra; cruce = max(0., tono - ${TONO_DE_CRUCE}) * .9 + .12 * sombra; tono = min(tono, ${TONO_MAXIMO}); }
  float tinta = 0.;
  if(g_tapa) tinta = rayas(q, int(m1.y + .5) == 0 ? 3 : int(m1.y + .5), px) * .9;
  else if(m2.y > 1.5) tinta = u_oscuro ? 0. : rayar(q.y, q.x, pxs.y, max(0., tono - .1) * .8);
  else if(m2.y > .5 && !arriba && !curva) tinta = rayar(q.x, q.y, pxs.x, tono);
  else tinta = rayar(q.y, q.x, pxs.y, tono);
  if(cruce > .02 && !curva && !g_tapa) tinta = max(tinta, rayar(q.x, q.y, pxs.x, cruce));
  float corto = min(dim.x * pxs.x, dim.y * pxs.y); float g = min(u_densidad * .45, corto * .06);
  if(!g_tapa && (v_forma == 0 || v_forma == 1 || v_forma == 3)){
    vec2 d2 = (dim * .5 - abs(q)) * pxs; float d = curva ? d2.y : min(d2.x, d2.y); if(v_forma == 1 && arriba) d = (v_semi.x - length(v_c.xz)) * min(pxs.x, pxs.y);
    tinta = max(tinta, clamp(g - d + .5, 0., min(1., g)));
  }
  vec3 plana = mix(u_papel, u_acento, luz * .92); tinta *= 1. - .45 * luz;
  if(v_forma == 7 && arriba) tinta = mix(tinta, hueco * .55, .85);
  vec3 grabado = mix(plana, u_tinta, clamp(tinta, 0., 1.));

  float cuanto = smoothstep(0., 1., clamp(u_materia * 1.7 - v_fase * .7, 0., 1.));
  vec3 c = mix(grabado, materia, cuanto);
  c = mix(c, mix(u_papel, vec3(luminancia(c)), .3), u_foco * .72 * (1. - v_resalte));
  float lejos = 1. - smoothstep(u_niebla.x, u_niebla.y, length(g_p));
  vec2 nv2 = vec2(dot(n, u_vista[0]), dot(n, u_vista[1])) * .5 + .5;
  o_color = vec4(c, 1.) * lejos; o_marca = vec4(v_resalte, fract(float(v_quien.x) * .381966) * .9 + .1, nv2);
}`;

/** La página. No se pinta: recoge la sombra de lo que se ha levantado, y debajo se sigue leyendo. */
export const PAGINA_VERTICES = `#version 300 es
precision highp float;
uniform mat4 u_vp; uniform mat3 u_vista; uniform float u_fondo; out vec3 v_rel;
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 6. - 3.; v_rel = u_vista[0] * p.x + u_vista[1] * p.y - u_vista[2] * u_fondo; gl_Position = u_vp * vec4(v_rel, 1.); }`;
export const PAGINA = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 v_rel; uniform mat3 u_vista; uniform float u_fuerza; uniform vec3 u_colorSombra;
${LUZ}
layout(location=0) out vec4 o_color; layout(location=1) out vec4 o_marca;
void main(){
  vec3 n = u_vista[2]; float libre = directa(v_rel, n);
  float falta = u_revela > .5 ? .62 * (1. - libre) + .38 * (1. - mirar(u_domo, u_domoVp, v_rel + n * u_sesgoDomo, 1.)) : .72 * (1. - libre);
  o_color = vec4(u_colorSombra, 1.) * falta * u_fuerza; o_marca = vec4(0.);
}`;

export const PANTALLA = `#version 300 es
out vec2 v_uv;
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); v_uv = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

/** Rincones oscuros mientras hay movimiento. En reposo los da la cúpula, sin aproximar nada. */
export const RINCONES = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 v_uv; uniform sampler2D u_fondo; uniform vec4 u_lente; uniform float u_radio; out float o_ao;
float prof(vec2 uv){ return u_lente.w / (texture(u_fondo, uv).r * 2. - 1. + u_lente.z); }
vec3 punto(vec2 uv){ float d = prof(uv); return vec3((uv * 2. - 1.) * u_lente.xy * d, -d); }
void main(){
  vec3 p = punto(v_uv); vec2 t = 1. / vec2(textureSize(u_fondo, 0)); if(texture(u_fondo, v_uv).r >= .99999){ o_ao = 1.; return; }
  vec3 dx = punto(v_uv + vec2(t.x, 0.)) - p, ex = p - punto(v_uv - vec2(t.x, 0.)), dy = punto(v_uv + vec2(0., t.y)) - p, ey = p - punto(v_uv - vec2(0., t.y));
  vec3 n = normalize(cross(abs(dx.z) < abs(ex.z) ? dx : ex, abs(dy.z) < abs(ey.z) ? dy : ey));
  float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, total = 0.; vec2 escala = u_radio / (-p.z * u_lente.xy * 2.);
  for(int i = 0; i < 10; i++){ float a = g + float(i) * 2.39996, r = sqrt((float(i) + .5) / 10.); vec3 q = punto(v_uv + vec2(cos(a), sin(a)) * r * escala) - p; float d = length(q);
    total += max(dot(n, q / (d + 1e-6)) - .08, 0.) * smoothstep(u_radio * 1.6, u_radio * .4, d); }
  o_ao = clamp(1. - total / 10. * 1.8, 0., 1.);
}`;

/** Une color, rincones, contornos y perfil de lo señalado. Mientras nada se mueve, va sumando muestras. */
export const REUNIR = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 v_uv; uniform sampler2D u_color; uniform sampler2D u_marca; uniform sampler2D u_fondo; uniform sampler2D u_ao;
uniform vec4 u_lente; uniform float u_conAo; uniform vec3 u_tinta; uniform vec3 u_resalte; uniform float u_perfil; uniform float u_materia; uniform float u_densidad; uniform vec2 u_borde;
out vec4 o;
ivec2 tope;
float prof(ivec2 q){ return u_lente.w / (texelFetch(u_fondo, clamp(q, ivec2(0), tope), 0).r * 2. - 1. + u_lente.z); }
vec4 marca(ivec2 q){ return texelFetch(u_marca, clamp(q, ivec2(0), tope), 0); }
void main(){
  ivec2 q = ivec2(gl_FragCoord.xy); tope = textureSize(u_fondo, 0) - 1; vec4 c = texelFetch(u_color, q, 0); float ao = 1.;
  if(u_conAo > .001){ vec2 t = 1. / vec2(textureSize(u_ao, 0)); ao = 0.; for(int y = -1; y <= 1; y++) for(int x = -1; x <= 1; x++) ao += texture(u_ao, v_uv + vec2(x, y) * t * 1.1).r; ao /= 9.; }
  c.rgb *= mix(1., mix(1., ao, .55), u_conAo);
  vec4 aqui = marca(q); float d = prof(q); float contorno = 0.; int r = max(1, int(u_densidad * .8 + .3));
  for(int i = 0; i < 4; i++){
    ivec2 paso = i == 0 ? ivec2(r, 0) : i == 1 ? ivec2(-r, 0) : i == 2 ? ivec2(0, r) : ivec2(0, -r);
    float otra = prof(q + paso), enfrente = prof(q - paso); vec4 m = marca(q + paso);
    float salto = smoothstep(.0016, .006, (otra - d) / d - max(d - enfrente, 0.) / d * 1.5);
    float vecino = step(.04, abs(m.g - aqui.g)) * step(d, otra * 1.0006) * .7;
    contorno = max(contorno, max(salto, vecino) * step(.05, aqui.g));
  }
  c.rgb = mix(c.rgb, u_tinta * c.a, contorno * mix(1., .34, u_materia));
  if(u_perfil > 0.){
    float dentro = aqui.r, cerca = 0.; float g = u_perfil * u_densidad;
    for(int i = 0; i < 16; i++){ float a = float(i) * .3927; cerca = max(cerca, marca(q + ivec2(round(vec2(cos(a), sin(a)) * g))).r); }
    c = mix(c, vec4(u_resalte, 1.), clamp(cerca - dentro, 0., 1.));
  }
  vec2 e = min(v_uv, 1. - v_uv) / u_borde; c *= smoothstep(0., 1., min(e.x, 1.)) * smoothstep(0., 1., min(e.y, 1.));
  o = c;
}`;

export const REVELAR = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 v_uv; uniform sampler2D u_suma; out vec4 o;
void main(){ o = clamp(texture(u_suma, v_uv), 0., 1.); }`;

/** La letra impresa en las piezas. */
export const LETRA_VERTICES = `#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec3 a_en; layout(location=1) in vec2 a_uv; layout(location=2) in vec3 a_normal; layout(location=3) in vec4 a_aparte; layout(location=4) in vec2 a_pieza;
uniform mat4 u_vp; uniform vec4 u_nivel; uniform vec4 u_encaje; uniform vec2 u_despiece; uniform sampler2D u_piezas; uniform vec3 u_centro; uniform vec3 u_haciaLuz; uniform vec4 u_desde;
out vec3 v_rel; out vec2 v_uv; out vec3 v_n; out float v_fase; flat out float v_tinta; flat out float v_resalte;
vec3 girar(vec3 v, vec4 q){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main(){
  float t = clamp(u_despiece.x * u_despiece.y - a_aparte.w, 0., 1.); int pieza = int(a_pieza.x);
  vec3 p = a_en + a_aparte.xyz * t * t * (3. - 2. * t) + texelFetch(u_piezas, ivec2(pieza, 1), 0).xyz; v_rel = girar(p, u_encaje) * u_nivel.w + u_nivel.xyz;
  v_uv = a_uv; v_n = girar(a_normal, u_encaje); v_tinta = a_pieza.y; v_resalte = texelFetch(u_piezas, ivec2(pieza, 0), 0).x; v_fase = u_desde.w > 0. ? clamp(length(v_rel - u_desde.xyz) / u_desde.w, 0., 1.) : .5 - .5 * clamp(dot(v_rel - u_centro, u_haciaLuz) / .3, -1., 1.);
  gl_Position = u_vp * vec4(v_rel, 1.); gl_Position.z -= .00016 * gl_Position.w;
}`;
export const LETRA = `#version 300 es
precision highp float; precision highp sampler2D; precision highp sampler2DShadow;
in vec3 v_rel; in vec2 v_uv; in vec3 v_n; in float v_fase; flat in float v_tinta; flat in float v_resalte;
uniform vec4 u_corte; uniform float u_conCorte; uniform sampler2D u_atlas; uniform vec3 u_tinta; uniform vec3 u_acento; uniform vec3 u_papel; uniform float u_materia; uniform float u_foco;
${LUZ}
layout(location=0) out vec4 o_color; layout(location=1) out vec4 o_marca;
void main(){
  if(u_conCorte > .5 && dot(u_corte.xyz, v_rel) + u_corte.w > 0.) discard;
  float a = texture(u_atlas, v_uv).a; if(a < .01) discard; vec3 n = normalize(v_n);
  float cuanto = smoothstep(0., 1., clamp(u_materia * 1.7 - v_fase * .7, 0., 1.));
  vec3 c = v_tinta < .5 ? u_tinta : v_tinta < 1.5 ? u_acento : mix(u_tinta, vec3(.68, .69, .71) * (.35 + .65 * directa(v_rel, n)), cuanto);
  c = mix(c, u_papel, u_foco * .6 * (1. - v_resalte)); o_color = vec4(c, 1.) * a; o_marca = vec4(0.);
}`;
