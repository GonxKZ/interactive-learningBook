/**
 * Programas de la tarjeta gráfica.
 *
 * Todo sólido pasa por un par de sombreadores que lo pintan de dos maneras a la vez, grabado en tinta y en su
 * materia, y las mezclan. El corte se decide píxel a píxel: donde deja ver el interior de un sólido se pinta su
 * sección, con el rayado de su material y a la profundidad exacta del plano.
 *
 * Cada color sale ya como se verá en pantalla. Así una línea de tinta pesa lo mismo que la que pinta el navegador.
 */
import {
  CRUCE,
  EMPUJE,
  LEGIBLE,
  LUZ_CON_HUECO,
  PARTE_DE_LETRA,
  TINTE_DE_LA_LUZ,
} from '#dominio/grabado/letra.ts';
import { CONTORNO, PASO_MINIMO, TONO_DE_CRUCE, TONO_MAXIMO } from '#dominio/grabado/rayado.ts';
import { MATERIALES } from '#dominio/montaje/montaje.ts';
import { POR_NIVEL } from './nivel.ts';

const N = MATERIALES.length;
/** Entre qué partes de su `minimo` se apaga una señal, según lo que mide de verdad en pantalla. */
export const SENAL_DESDE = 0.2;
export const SENAL_HASTA = 0.7;

/**
 * Con el foco en una pieza, las demás se retiran hacia el papel: su cara, lo que diga `cara`, y mezclada con su propia
 * claridad en la parte `gris`; lo que lleva impreso, lo que diga `letra`.
 */
const RETIRA = { cara: 0.72, gris: 0.3, letra: 0.6 } as const;

/** Qué parte de la superficie se dibuja en cada pasada. */
export const CAPAS = {
  /** La que tapa del todo. */
  opaca: 0,
  /** La que se está desvaneciendo: se mezcla con las copias, que ya están pintadas debajo. */
  mezclada: 1,
  /** Donde manda la superficie, para saber qué se toca. */
  entera: 2,
  /** Donde no hay copias con cuerpo que den sombra. */
  sombra: 3,
  /** El fondo de las rendijas donde se desvanece. */
  fondo: 4,
} as const;
/** El número con el que se apunta en cada píxel de qué cuerpo es, en dos partes. Es su orden: también dice cuál va encima. */
const NUMERO_DE_CUERPO = `vec2 numeroDe(uint orden){ uint n = min(orden, 65535u); return vec2(n >> 8, n & 255u) / 255.; }`;
/** Las copias llegan más allá de donde se desvanece la superficie: por los huecos de las últimas se vería el fondo. */
export const FILAS_DE_MARGEN = 10;
/**
 * De lejos, una retícula es una superficie con su dibujo; de cerca, copias con cuerpo. En la frontera están las dos y la
 * superficie, que queda justo encima, se desvanece. `u_borde` es ese óvalo, en copias.
 */
const FRONTERA = `uniform vec4 u_borde;
float enElOvalo(vec2 c, float menos){ return u_borde.z <= 0. ? 0. : length((c - u_borde.xy) / max(u_borde.zw - menos, 1.)); }`;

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
layout(location=8) in vec4 i_quien;    // quién es, píxeles que mide como poco, qué copia es (0: ninguna) y en qué orden se declara
layout(location=9) in vec4 i_punto;    // solo en las nubes
uniform mat4 u_vp;
uniform vec4 u_nivel;                  // origen del nivel visto desde el ojo, y escala
uniform vec4 u_encaje;                 // cómo está girado el nivel respecto al que se mira
uniform int u_forma;                   // 0 caja, 1 cilindro, 2 esfera, 3 vaso, 4 hilo, 5 hoja, 6 nube, 7 losa, 8 contenido de un vaso
uniform bool u_repite;
uniform bool u_filasAlReves;             // las copias, de delante atrás
uniform bool u_enCopias;
uniform bool u_conLuces;
uniform vec3 u_paso; uniform ivec3 u_cuantas; uniform ivec4 u_ventana; uniform ivec3 u_menos;
uniform vec2 u_despiece;               // avance y cuántos turnos hay
uniform sampler2D u_piezas;
uniform sampler2D u_luces;
uniform vec3 u_centro;
uniform vec3 u_haciaLuz;
uniform vec4 u_desde;                  // punto del que sale la materia, y hasta dónde llega (0: entra por el lado de la luz)
out vec3 v_rel; out vec3 v_c; out vec3 v_normal; out vec3 v_nl; out float v_fase; out vec3 v_rayo;
uniform vec4 u_rayo;
uniform float u_pixel;                 // lo que mide un píxel a distancia 1
uniform float u_bisel;                 // canto mínimo para que recoja luz, en unidades del nivel
uniform float u_redondo;               // cuánto se redondean los cantos, de 0 a 1: en la estampa son rectos
#ifdef PAPEL
uniform vec4 u_caida;                  // sombra en la página: hacia dónde cae por cada altura, altura de partida y cuánto cuenta lo que asoma
#endif
flat out vec3 v_semi; flat out vec4 v_hechura; flat out vec4 v_dato; flat out vec2 v_resalte; flat out int v_forma; flat out uvec2 v_quien; flat out uint v_orden; flat out float v_copia;
${FRONTERA}
vec3 girar(vec3 v, vec4 q){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
float apartado(){ float t = clamp(u_despiece.x * u_despiece.y - i_aparte.w, 0., 1.); return t * t * (3. - 2. * t); }
void main(){
  vec3 en = i_en; vec3 semi = i_semi; float canto = i_hechura.x; float luz = i_dato.x; float lleno = i_dato.y;
  float presencia = i_dato.z; uint copia = uint(max(0., i_quien.z - .5)); bool falta = presencia < .002;
  if(u_repite){
    ivec2 cf = ivec2(gl_InstanceID % u_ventana.z, (gl_InstanceID / u_ventana.z) % u_ventana.w); if(u_filasAlReves) cf.y = u_ventana.w - 1 - cf.y;
    ivec3 c = ivec3(u_ventana.x + cf.x, gl_InstanceID / (u_ventana.z * u_ventana.w), u_ventana.y + cf.y);
    if(c == u_menos || (u_borde.z > 0. && enElOvalo(vec2(c.xz), 0.) > 1.)) falta = true;
    en += vec3(c) * u_paso; int n = (c.y * u_cuantas.z + c.z) * u_cuantas.x + c.x; copia = uint(n);
    if(u_conLuces){ float l = texelFetch(u_luces, ivec2(n % 1024, n / 1024), 0).r; if(u_forma == 3 || u_forma == 8) lleno = l; else luz = l; }
  }
  vec4 pieza = texelFetch(u_piezas, ivec2(int(i_dato.w), 0), 0); vec3 mano = texelFetch(u_piezas, ivec2(int(i_dato.w), 1), 0).xyz;
  vec3 p; vec3 n = a_normal; vec3 nl = a_normal; v_c = vec3(0.);
  if(u_forma == 4){                  // hilo: i_semi es el vector hasta el otro extremo
    float t = a_signo.x; vec3 sube = vec3(0., canto * 4., 0.);
    vec3 tang = normalize(semi + sube * (1. - 2. * t)); vec3 lado = normalize(cross(abs(tang.y) > .98 ? vec3(1., 0., 0.) : vec3(0., 1., 0.), tang));
    n = lado * a_normal.x + cross(tang, lado) * a_normal.y; float r = i_hechura.y * presencia;
    p = semi * t + sube * t * (1. - t) + n * r; float l = length(semi); v_c = vec3(a_normal.x, (t - .5) * l, a_normal.y); semi = vec3(r, l * .5, r);
  } else if(u_forma == 6){           // nube: cada punto trae su sitio y su tamaño
    semi = vec3(i_semi.x * i_punto.w * presencia); p = i_punto.xyz + a_signo.xyz * semi; v_c = a_signo.xyz * semi; if(i_punto.w <= 0.) falta = true;
  } else if(u_forma == 5){ p = a_signo.xyz * presencia; v_c = p; }
  else {
    if(i_quien.y != 0.){             // los píxeles que mide como poco, contados donde más cerca pasa del ojo
      vec3 ojo = girar(-u_nivel.xyz, vec4(-u_encaje.xyz, u_encaje.w)) / u_nivel.w - en - i_aparte.xyz * apartado() - mano;
      vec3 q = girar(ojo, vec4(-i_giro.xyz, i_giro.w)) - vec3(0., semi.y, 0.);
      float gordo = abs(i_quien.y) * .5 * u_pixel * length(q - clamp(q, -semi, semi));
      if(i_quien.y < 0.){            // una señal: se apaga cuando la cosa ya se ve de su tamaño
        presencia *= 1. - smoothstep(${SENAL_DESDE.toFixed(2)}, ${SENAL_HASTA.toFixed(2)}, min(semi.x, min(semi.y, semi.z)) / gordo); if(presencia < .002) falta = true;
      }
      en.y -= max(0., gordo - semi.y); semi = max(semi, vec3(gordo));
    }
    semi *= presencia; float menor = min(semi.x, min(semi.y, semi.z)); canto = min(max(canto * u_redondo, min(u_bisel, menor * .3)), menor);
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
  // El rayo que pasa por aquí, en los ejes del sólido: con él se sabe qué punto del corte cae dentro.
  v_rayo = girar(girar(u_rayo.w > .5 ? u_rayo.xyz : -v_rel, vec4(-u_encaje.xyz, u_encaje.w)), vec4(-i_giro.xyz, i_giro.w)) / u_nivel.w;
  v_fase = u_desde.w > 0. ? clamp(length(v_rel - u_desde.xyz) / u_desde.w, 0., 1.) : .5 - .5 * clamp(dot(v_rel - u_centro, u_haciaLuz) / .3, -1., 1.);
  v_hechura = i_hechura; v_dato = vec4(luz * (1. - pieza.y), lleno, i_dato.zw); v_resalte = pieza.xy; v_forma = u_forma; v_quien = uvec2(uint(i_quien.x + .5) + 1u, copia); v_orden = uint(i_quien.w + .5); v_copia = u_enCopias ? 1. : i_quien.z;
  gl_Position = falta ? vec4(2., 2., 2., 1.) : u_vp * vec4(v_rel, 1.);
#ifdef PAPEL
  gl_Position.xy += u_caida.xy * (u_caida.z + u_caida.w * max(1.3 - gl_Position.w, 0.)) * gl_Position.w;
#endif
}`;

const COMUN = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow; precision highp sampler2D;
in vec3 v_rel; in vec3 v_c; in vec3 v_normal; in vec3 v_nl; in float v_fase; in vec3 v_rayo;
flat in vec3 v_semi; flat in vec4 v_hechura; flat in vec4 v_dato; flat in vec2 v_resalte; flat in int v_forma; flat in uvec2 v_quien; flat in uint v_orden; flat in float v_copia;
uniform vec4 u_corte;                  // plano visto desde el ojo; la normal mira hacia lo que se quita
uniform mat4 u_vp;
uniform vec4 u_rayo;                   // hacia la luz, con w = 1, al hacer su sombra; si no, los rayos salen del ojo
uniform int u_capa; uniform vec4 u_nivel; uniform float u_abre; uniform bool u_sinTapa; uniform vec3 u_paso; uniform ivec3 u_menos; uniform ivec4 u_ventana; uniform vec4 u_losa;   // en una losa: esquina x, esquina z, semiancho y semifondo (negativo si es redonda)
vec3 g_p; vec3 g_n; bool g_tapa; float g_queda;
/* Si un punto, en los ejes del sólido, cae en su materia. El hueco de un vaso no lo es. */
bool dentro(vec3 q){
  vec3 b = v_semi * 1.0005;
  if(v_forma == 0 || v_forma == 7) return all(lessThanEqual(abs(q), b));
  if(v_forma == 2) return length(q / b) <= 1.;
  if(v_forma != 1 && v_forma != 3 && v_forma != 8) return true;
  if(abs(q.y) > b.y || length(q.xz / b.xz) > 1.) return false;
  return v_forma != 3 || q.y < v_hechura.y - v_semi.y || length(q.xz / (v_semi.xz - v_hechura.y)) >= 1.;
}
${FRONTERA}
vec2 enLosa(){ return (v_c.xz - u_losa.xy) / u_paso.xz; }
float fueraDeLaCopia(vec2 e){ return u_losa.w < 0. ? length(e) - u_losa.z : max(abs(e.x) - u_losa.z, abs(e.y) - u_losa.w); }
/* Si una superficie de copias para el rayo de luz que entra por aquí. Entre dos copias altas no pasa casi ninguno: se
   mira en unos cuantos sitios de su camino. Las que son más finas que el mapa de sombras paran la luz o la dejan pasar
   todas a la vez, según lo que tapan. */
bool paraLaLuz(vec2 w){
  if(u_rayo.w < .5 || v_nl.y < .7) return true;
  vec2 baja = v_rayo.xz / max(v_rayo.y, .05) * v_semi.y * 2.; float menor = min(u_paso.x, u_paso.z);
  if(max(w.x, w.y) > menor * .4){
    float llena = (u_losa.w < 0. ? 3.1416 * u_losa.z * u_losa.z : 4. * u_losa.z * u_losa.w) / (u_paso.x * u_paso.z);
    return llena * (1. + length(baja) / menor) > .5;
  }
  for(int i = 0; i < 6; i++){
    vec2 r = enLosa() - baja / u_paso.xz * float(i) * .2; if(fueraDeLaCopia((fract(r) - .5) * u_paso.xz) < 0.) return true;
  }
  return false;
}
void cortar(){
  g_queda = 1.;
  if(v_forma == 7){
    vec2 w = fwidth(v_c.xz); vec2 c = enLosa() - .5; if(ivec2(floor(c + .5)) == u_menos.xz) discard;    // ahí está lo que se ha abierto
    bool aqui = u_borde.z > 0. && all(greaterThan(c, vec2(u_ventana.xy) - .5)) && all(lessThan(c, vec2(u_ventana.xy + u_ventana.zw) - .5));
    if(u_capa == 3){ if((aqui && enElOvalo(floor(c + .5), 0.) <= 1.) || !paraLaLuz(w)) discard; }
    else {
      // La tarjeta mira lo que cambia de un píxel a otro de dos en dos. Si el borde parte uno de esos cuadros, el dibujo sale
      // sin suavizar en lo que queda de él: el cuadro entero es de la superficie que tapa o de la que se mezcla.
      float e = enElOvalo(c, ${FILAS_DE_MARGEN}.); vec2 alCentro = floor(gl_FragCoord.xy * .5) * 2. + 1. - gl_FragCoord.xy;
      float delCuadro = e + dot(vec2(dFdx(e), dFdy(e)), alCentro);
      if(aqui) g_queda = max(1. - u_abre, smoothstep(.4, 1., e));
      bool tapa = !aqui || max(1. - u_abre, smoothstep(.4, 1., delCuadro)) >= 1.;
      if(u_capa == 0 ? !tapa : u_capa == 2 ? g_queda < .5 : tapa || g_queda <= 0.) discard;
    }
  }
  g_p = v_rel; g_n = normalize(v_normal); g_tapa = false;
#ifdef CORTE
  if(dot(u_corte.xyz, v_rel) + u_corte.w > 0.) discard;
  if(!gl_FrontFacing){
    vec3 rayo = u_rayo.w > .5 ? u_rayo.xyz : -v_rel;
    float t = -(dot(u_corte.xyz, v_rel) + u_corte.w) / dot(u_corte.xyz, rayo);
    if(v_forma == 7 && u_sinTapa) discard;                       // las filas del corte se dibujan con sus copias
    if(dentro(v_c + v_rayo * t)){ g_tapa = true; g_p = v_rel + rayo * t; g_n = u_corte.xyz; }
  }
  // Entre dos copias se ve lo que hay debajo, y de lo hondo que está salen los rincones en sombra. La superficie no tiene
  // rendijas: donde se desvanece, el fondo sube hasta ella poco a poco, y así no se nota dónde empieza.
  if(u_capa == 4){ if(v_nl.y < .7) discard; float a = -dot(g_n, v_rel); g_p *= 1. + (1. - g_queda) * v_semi.y * 2. * u_nivel.w / max(a, 1e-4); }
  vec4 q = u_vp * vec4(g_p, 1.);
  // Dos sólidos encajados comparten el plano del corte: gana el que se declara después, que es el de dentro.
  float z = q.z / q.w * .5 + .5;
  // Una superficie de copias queda por encima de ellas en todo el píxel, y no solo en su centro. Al dar sombra, por
  // debajo: si no, se la daría a sí misma.
  if(v_forma == 7) z += fwidth(z) * (u_rayo.w > .5 ? 2. : -.75);
  gl_FragDepth = clamp(z - (g_tapa ? float(v_orden % ${POR_NIVEL}u) * 3e-7 : 0.), 0., 1.);
#endif
}`;

export const SOMBRA = `${COMUN}
void main(){ cortar(); }`;

/** Donde una superficie se desvanece, a qué profundidad queda el fondo de sus rendijas y de quién es. No lleva color. */
export const FONDO = `${COMUN}
layout(location=1) out vec4 o_marca;
${NUMERO_DE_CUERPO}
void main(){ cortar(); vec2 cuerpo = numeroDe(v_orden); o_marca = vec4(v_resalte.x, cuerpo.x, 0., cuerpo.y); }`;

/** Lo que tapa la luz a la página. Se pinta visto de frente y corrido hacia donde cae la sombra. */
export const SILUETA = `${COMUN}
layout(location=0) out float o_tapa;
void main(){ cortar(); o_tapa = 1.; }`;

export const DIFUMINAR = `#version 300 es
precision highp float;
in vec2 v_uv; uniform sampler2D u_tapa; uniform vec2 u_salto; out float o;
void main(){ float t = 0., w = 0.; for(int i = -7; i <= 7; i++){ float x = float(i) / 7., g = exp(-3.2 * x * x); t += g * texture(u_tapa, v_uv + u_salto * x).r; w += g; } o = t / w; }`;

export const IDENTIDAD = `${COMUN}
layout(location=0) out uvec4 o_quien;
void main(){ cortar(); o_quien = uvec4(v_quien, 0u, 0u); }`;

const LUZ = `
uniform mat4 u_solVp; uniform mat4 u_domoVp; uniform sampler2DShadow u_sol; uniform sampler2DShadow u_domo;
uniform vec3 u_solDir; uniform vec3 u_domoDir; uniform vec3 u_alto; uniform float u_sesgo; uniform float u_sesgoDomo;
uniform float u_revela;                // 0: en movimiento; 1: una de las muestras que se suman en reposo
uniform vec3 u_solLuz; uniform vec3 u_cielo; uniform vec3 u_rebote;
uniform mat4 u_lejosVp; uniform sampler2DShadow u_lejos; uniform float u_conLejos; uniform float u_sesgoLejos;
float mirar(sampler2DShadow mapa, mat4 vp, vec3 p, float ancho){
  vec3 s = (vp * vec4(p, 1.)).xyz * .5 + .5;
  if(any(lessThan(s, vec3(0.))) || any(greaterThan(s, vec3(1.)))) return 1.;
  float t = ancho / float(textureSize(mapa, 0).x); float suma = 0.;
  for(int y = -1; y <= 1; y++) for(int x = -1; x <= 1; x++) suma += texture(mapa, vec3(s.xy + vec2(x, y) * t, s.z));
  return suma / 9.;
}
/* Fuera de un mapa no se sabe qué da sombra, y entre las copias de una retícula se vería el suelo iluminado. Ahí manda el
   de lejos, donde la retícula es maciza. */
float aLoLejos(float cerca, mat4 vp, vec3 p, vec3 n){
  if(u_conLejos < .5) return cerca;
  vec2 s = abs((vp * vec4(p, 1.)).xy); float fuera = smoothstep(.8, .98, max(s.x, s.y));
  return fuera > 0. ? mix(cerca, mirar(u_lejos, u_lejosVp, p + n * u_sesgoLejos, 1.), fuera) : cerca;
}
float directa(vec3 p, vec3 n){ return aLoLejos(mirar(u_sol, u_solVp, p + n * u_sesgo, mix(1.7, 1., u_revela)), u_solVp, p, n); }
vec3 ambiente(vec3 p, vec3 n){
  float h = dot(n, u_alto); vec3 suelo = u_rebote * (.5 - .5 * h);
  if(u_revela < .5) return u_cielo * (.5 + .5 * h) + suelo;
  return u_cielo * 2. * max(dot(n, u_domoDir), 0.) * aLoLejos(mirar(u_domo, u_domoVp, p + n * u_sesgoDomo, 1.), u_domoVp, p, n) + suelo;
}
vec3 aPantalla(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec3 neutro(vec3 c){                   // Khronos PBR Neutral: comprime las luces sin virar el color
  float p = max(c.r, max(c.g, c.b)); if(p < .76) return c;
  float d = 1. - .76; float q = 1. - d * d / (p + d - .76); c *= q / p; return mix(c, vec3(q), 1. - 1. / (.15 * (p - q) + 1.));
}`;

/** Cómo se ve una materia con la luz que le llega. */
const MATERIA = `
uniform vec4 u_mat[${3 * N}];          // color y metal; rugosidad, rayado de sección, irisado y palidez; oscuridad y trazo en tinta
uniform mat3 u_vista; uniform vec3 u_dato; uniform int u_cuantosFocos; uniform vec4 u_focos[16];
float luminancia(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
vec3 conTono(vec3 color, float aclara){ return color * (aclara >= 0. ? 1. + aclara * 1.6 : 1. + aclara * .8); }
/* ---- Lo que se refleja: una ventana grande arriba a la izquierda y un listón de luz al otro lado ---- */
float panel(vec3 d, vec3 eje, vec3 lado, vec2 semi, float r){
  float a = dot(d, eje); if(a <= .02) return 0.; vec2 q = vec2(dot(d, lado), dot(d, cross(eje, lado))) / a; vec2 b = smoothstep(semi + .06 + r, semi - .02 - r * .8, abs(q)); return b.x * b.y;
}
vec3 estudio(vec3 d, float r){
  vec3 c = mix(u_rebote * .6, u_cielo * .8, smoothstep(-.35 - r, .55 + r, d.y * .8 + d.z * .4));
  c += u_solLuz * 2.1 * panel(d, normalize(vec3(-.62, .74, .24)), normalize(vec3(.76, .64, .1)), vec2(.58, .8), r * 1.1 + .16);
  c += u_solLuz * .7 * panel(d, normalize(vec3(.72, .6, .34)), normalize(vec3(-.3, .1, .95)), vec2(.07, 1.1), r + .03);
  c += u_cielo * .9 * panel(d, normalize(vec3(.1, .3, 1.)), vec3(1., 0., 0.), vec2(1.3, .16), r);
  return c;
}
vec3 alumbrar(vec3 p, vec3 n, float nl, float s, vec3 color, float metal, float rug, float irisa, float aclara){
  vec3 v = -normalize(p);
  vec3 amb = ambiente(p, n); vec3 r = reflect(-v, n); float nv = max(dot(n, v), 0.); vec3 rv = vec3(dot(r, u_vista[0]), dot(r, u_vista[1]), dot(r, u_vista[2]));
  vec3 f0 = mix(vec3(.04), color, metal); vec3 f = f0 + (max(vec3(1. - rug), f0) - f0) * pow(1. - nv, 5.);
  if(irisa > 0.){
    vec3 arco = .5 + .5 * cos(6.2832 * (dot(rv, vec3(1.1, .9, .7)) + nv * .6 + aclara * .8 + vec3(.02, .3, .52))); arco = mix(vec3(luminancia(arco)), arco, .62);
    f *= mix(vec3(1.), arco * 1.7, irisa); f += arco * irisa * .03;
  }
  vec3 difusa = color * (1. - metal) * (u_solLuz * nl * s + amb * .8);
  float a2 = rug * rug * rug * rug + 1e-4; float nh = max(dot(n, normalize(v + u_solDir)), 0.); float dd = nh * nh * (a2 - 1.) + 1.;
  float brillo = min(a2 / (3.1416 * dd * dd) * nl * s * .22, 6.);
  return difusa + f * (estudio(rv, rug * .6) * mix(mix(1.35, .5, smoothstep(.34, .6, rug)), .62, metal) * (.45 + .55 * s) + u_solLuz * brillo) + metal * color * amb * .3;
}
/* El dato alumbra lo que tiene al lado. */
vec3 delDatoDeAlLado(vec3 p, vec3 n, vec3 color, float luz){
  vec3 total = vec3(0.);
  for(int i = 0; i < u_cuantosFocos; i++){ vec3 h = u_focos[i].xyz - p; float d2 = dot(h, h); total += u_dato * color * (1. - luz) * u_focos[i].w * (.25 + max(dot(n, h) / sqrt(d2 + 1e-9), 0.)) * 9. / (d2 + u_focos[i].w * .6 + 1e-6) * .12; }
  return total;
}`;

export const SOLIDO = `${COMUN}
${LUZ}
${MATERIA}
uniform sampler2D u_luces; uniform bool u_conLuces; uniform ivec3 u_cuantas;
uniform vec3 u_acento; uniform vec3 u_seccion; uniform vec3 u_papel; uniform vec3 u_tinta;
uniform float u_pixel; uniform float u_mm; uniform vec2 u_niebla; uniform float u_materia; uniform float u_foco; uniform bool u_oscuro;
uniform float u_punto;                 // píxeles del lienzo por punto de la estampa
layout(location=0) out vec4 o_color; layout(location=1) out vec4 o_marca;
${NUMERO_DE_CUERPO}
float azar(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(azar(i), azar(i + vec2(1, 0)), f.x), mix(azar(i + vec2(0, 1)), azar(i + vec2(1, 1)), f.x), f.y); }

/* ---- Grabado ---- */
float linea(float d, float g){ return clamp(g * .5 + .5 - d, 0., min(1., g)); }
/* v, posición a través de las líneas; a, a lo largo; px, píxeles por unidad. Al acercarse nacen líneas entre las líneas.
   La estampa se graba en claro y no lleva las que ahí medirían menos de una décima de punto. En claro, ese es su tono. */
float rayar(float v, float a, float px, float tono, float claro){
  float minimo = ${PASO_MINIMO.toFixed(2)} * u_punto; float paso = exp2(-floor(log2(px / minimo))); float s = px * paso; float t = s / minimo - 1.; float g = t * t * (3. - 2. * t);
  float x = v / paso; float gruesa = abs(fract(x + .5) - .5) * s; float nueva = abs(fract(x) - .5) * s;
  float pulso = .8 + .4 * ruido(vec2(a / paso * .09, floor(x * 2. + .5) * 3.7)); float w = tono * s / (1. + g) * pulso;
  float enClaro = claro * s / (1. + g) / u_punto; vec2 va = smoothstep(vec2(.08), vec2(.12), enClaro * vec2(1., g));
  return max(linea(gruesa, w) * va.x, linea(nueva, w * g) * va.y);
}
float porUnidad(float v){ return 1. / max(length(vec2(dFdx(v), dFdy(v))), 1e-9); }

/* Grano que se ve igual de fino a cualquier distancia. */
float grano(vec2 q, float px){
  float o = log2(px * 2.4); float b = exp2(floor(o)), f = fract(o); return mix(ruido(q / b), ruido(q / b * .5 + 17.), f) - .5;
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
  vec3 color = conTono(m0.rgb, aclara); float metal = m0.a, rug = m1.x, irisa = m1.z;
  float luz = v_forma == 3 ? 0. : v_dato.x; float px = length(g_p) * u_pixel; vec3 an = abs(v_nl);
  if(m == ${N - 1}) luz = 1. - v_resalte.y;
  bool arriba = an.y > .7; bool curva = (v_forma == 1 || v_forma == 3 || v_forma == 8) && !arriba; if(v_forma == 2 || v_forma == 6 || v_forma == 4) curva = true;
  float hueco = 0.; float copas = 0.;
  if(v_forma == 7 && arriba && v_nl.y > 0. && !g_tapa){          // miles de copias vistas desde arriba
    vec2 r = enLosa(); vec2 celda = floor(r); vec2 e = (fract(r) - .5) * u_paso.xz; float w = max(length(fwidth(v_c.xz)), 1e-9);
    int i = int(celda.y) * u_cuantas.x + int(celda.x); if(u_conLuces) luz = texelFetch(u_luces, ivec2(i % 1024, i / 1024), 0).r;
    bool redonda = u_losa.w < 0.; vec2 semi = vec2(u_losa.z, abs(u_losa.w)); float d = fueraDeLaCopia(e);
    float nitidez = clamp(1.8 - w / min(u_paso.x, u_paso.z) * 1.7, 0., 1.); float area = u_paso.x * u_paso.z; float llena = redonda ? 3.1416 * semi.x * semi.x / area : 4. * semi.x * semi.y / area;
    hueco = 1. - mix(llena, smoothstep(w, -w, d), nitidez);
    if(u_losa.w < 0. && v_hechura.y > 0.){                       // vasos: la pared, el hueco y, si se alcanza a ver, lo que hay dentro
      float seno = max(dot(normalize(v_normal), -normalize(v_rel)), .05); float hondo = (1. - luz) * v_semi.y * 2. + v_hechura.y;
      float boca = semi.x - v_hechura.y; float alcanza = clamp(1.15 - hondo * sqrt(1. - seno * seno) / seno / (boca * 2.), 0., 1.) * step(.004, luz);
      float dentro3 = mix(boca * boca / (semi.x * semi.x), smoothstep(w, -w, length(e) - boca), nitidez) * (1. - hueco);
      copas = seno; luz = alcanza * dentro3 * .35; color *= (1. - .5 * dentro3 * (1. - alcanza)) * (.22 + .62 * seno);
    } else if(redonda) luz *= mix(.62, smoothstep(w, -w, d + semi.x * .2), nitidez);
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
    vec2 en = arriba ? v_c.xz : an.z > an.x ? v_c.xy : v_c.zy; float pu = px / u_nivel.w; float g = grano(en, pu);
    if(m == 0 || m == 1) color *= 1. + .1 * g;
    else if(m == 2){ color *= 1. + .9 * g; rug = clamp(rug + .25 * g, .2, 1.); }
    else if(m == 3 && arriba){                                   // la fibra de vidrio se adivina bajo la máscara
      vec2 mm = v_c.xz * u_mm; float w = max(fwidth(mm.x), fwidth(mm.y)); float se = smoothstep(.55, .12, w / .5);
      color *= 1. + .16 * se * (sin(mm.x * 12.6) * sin(mm.y * 12.6)) + .12 * g;
    } else color *= 1. + .05 * g;
    color = mix(color, u_dato, luz); metal *= 1. - luz; rug = mix(rug, .5, luz); color *= 1. - hueco * .86; metal *= 1. - hueco;
    materia = alumbrar(g_p, n, nl, s, color, metal, rug, irisa * step(luz, .5), aclara);
    if(copas > 0.){                                              // de un vaso se ve más la pared que el borde
      vec3 nh = normalize(vec3(v.x, 1.1, v.z)); vec3 rh = reflect(-v, nh); rh = vec3(dot(rh, u_vista[0]), dot(rh, u_vista[1]), dot(rh, u_vista[2]));
      vec3 muro = color * (u_solLuz * max(dot(nh, u_solDir), 0.) * s * .21 + ambiente(g_p, nh) * .77 + estudio(rh, rug) * .43);
      materia = materia * max(0., .32 - .34 * copas) + muro * (1. - luz);
    }
  }
  materia += delDatoDeAlLado(g_p, n, color, luz);
  materia += u_dato * luz * .5 * (1. - hueco); materia = aPantalla(neutro(materia));

  /* ---- En tinta ---- */
  // Las mismas cuentas que en grabar.ts: al despegarse de la página no puede cambiar ni una línea.
  float l = clamp((dot(n, u_solDir) + .35) / 1.2, 0., 1.); float tono = clamp((.6 - .56 * l * l * (3. - 2. * l)) * .82 + m2.x * .62 - aclara * .12, 0., 1.);
  bool apenas = m2.y > 1.5; if(apenas) tono = max(0., tono - .1) * .8;
  // Las sombras que echan otros se graban solo en lo que mira hacia arriba.
  float sombra = l > .2 && n.y > .95 ? 1. - s : 0.; float cruce = 0.; vec2 q; vec2 dim;
  if(g_tapa){ vec3 lado = normalize(cross(vec3(0., 1., 0.), n)); q = vec2(dot(g_p - u_nivel.xyz, lado), g_p.y - u_nivel.y); dim = vec2(1e6); tono = .1; sombra = 0.; }
  else if(curva){ q = vec2(v_nl.x, v_c.y); dim = vec2(1e6, v_semi.y * 2.); }
  else if(arriba){ q = v_c.xz; dim = v_semi.xz * 2.; } else if(an.z > an.x){ q = v_c.xy; dim = v_semi.xy * 2.; } else { q = v_c.zy; dim = v_semi.zy * 2.; }
  vec2 pxs = vec2(porUnidad(q.x), porUnidad(q.y)); bool dePie = m2.y > .5 && !apenas && !arriba && !curva;
  // La luz se va perdiendo hacia el pie de las paredes.
  float pie = g_tapa || curva || arriba || dePie ? 0. : .08 * (.5 - q.y / dim.y); float claro = min(tono, ${TONO_MAXIMO}) + pie;
  if(u_oscuro) tono = smoothstep(.01, .02, tono) * clamp(.4 - claro * .62, .015, .42) * (1. - .82 * sombra);
  else { tono += .27 * sombra; cruce = max(0., tono - ${TONO_DE_CRUCE}) * .9 + .12 * sombra; tono = min(tono, ${TONO_MAXIMO}) + pie; }
  float tinta = 0.;
  if(g_tapa) tinta = rayas(q, int(m1.y + .5) == 0 ? 3 : int(m1.y + .5), px) * .9;
  else if(dePie) tinta = rayar(q.x, q.y, pxs.x, tono, claro);
  else tinta = rayar(q.y, q.x, pxs.y, tono, claro);
  // Una cara de menos de seis puntos cuadrados se queda en papel: una sola línea ya la llenaría.
  vec2 lados = min(dim * pxs, vec2(1e4)) / u_punto;
  if(!g_tapa) tinta *= smoothstep(5., 7., lados.x * lados.y);
  if(cruce > .02 && !curva && !g_tapa) tinta = max(tinta, rayar(q.x, q.y, pxs.x, cruce, cruce));
  // Media arista por dentro de la cara y media por fuera, con pluma más fina cuanto más pequeña es la cara.
  float media = clamp(lados.x * lados.y / (lados.x + lados.y) * .12, .1, .45); float g = media * u_punto;
  if(!g_tapa && (v_forma == 0 || v_forma == 1 || v_forma == 3)){
    vec2 d2 = (dim * .5 - abs(q)) * pxs; float d = curva ? d2.y : min(d2.x, d2.y); if(v_forma == 1 && arriba) d = (v_semi.x - length(v_c.xz)) * min(pxs.x, pxs.y);
    tinta = max(tinta, clamp(g - d + .5, 0., min(1., g)));
  }
  vec3 plana = mix(u_papel, u_acento, luz * ${TINTE_DE_LA_LUZ}); tinta *= 1. - .45 * luz;
  if(v_forma == 7 && arriba) tinta = mix(tinta, hueco * .55, .85);
  vec3 grabado = mix(plana, u_tinta, clamp(tinta, 0., 1.));

  float cuanto = smoothstep(0., 1., clamp(u_materia * 1.7 - v_fase * .7, 0., 1.));
  vec3 c = mix(grabado, materia, cuanto);
  c = mix(c, mix(u_papel, vec3(luminancia(c)), ${RETIRA.gris}), u_foco * ${RETIRA.cara} * (1. - v_resalte.x));
  // Lo que ha dejado de funcionar pierde la luz y el color.
  c = mix(c, mix(u_papel, vec3(luminancia(c)), .5), v_resalte.y * .8);
  float lejos = 1. - smoothstep(u_niebla.x, u_niebla.y, length(g_p));
  // Lo que se repite no lleva contorno, que se comería el papel: solo la mitad de su arista que cae por fuera. En
  // materia, nada.
  float fuerza = v_copia > 0. ? media / ${(CONTORNO / 2).toFixed(2)} * (1. - cuanto) : 1.;
  // Al mezclar, la opacidad dice cuánto queda de la superficie; lo que tapa en total ya lo han puesto las copias.
  o_color = vec4(c * lejos, u_capa == 1 ? g_queda : lejos); vec2 cuerpo = numeroDe(v_orden); o_marca = vec4(v_resalte.x, cuerpo.x, fuerza, cuerpo.y);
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

/** Une color, rincones, contornos, el perfil de lo señalado y la sombra sobre la página. En reposo va sumando muestras. */
export const REUNIR = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 v_uv; uniform sampler2D u_color; uniform sampler2D u_marca; uniform sampler2D u_fondo; uniform sampler2D u_ao; uniform sampler2D u_tapa;
uniform vec4 u_lente; uniform float u_conAo; uniform vec3 u_tinta; uniform vec3 u_resalte; uniform float u_perfil; uniform float u_materia; uniform float u_densidad; uniform float u_punto; uniform vec2 u_borde; uniform vec4 u_sombra; uniform vec4 u_papel;
out vec4 o;
ivec2 tope;
float fondo(ivec2 q){ return texelFetch(u_fondo, clamp(q, ivec2(0), tope), 0).r; }
bool mismo(vec4 a, vec4 b){ return abs(a.g - b.g) + abs(a.a - b.a) < .002; }
float turno(vec4 m){ return m.g * 256. + m.a; }
vec4 marca(ivec2 q);
/* Si el cuerpo de al lado está delante. Un contacto sobresale de la placa una diezmilésima: con mirar lo lejos que
   queda cada uno no basta. La profundidad de un plano cambia por igual en cada píxel, así que se prolonga la superficie
   de al lado hasta aquí. Si no llega a estar delante, puede que se apoye en esta: entonces manda el que se declara
   después, que es lo que va encima. */
bool delante(ivec2 q, ivec2 paso, vec4 aqui, vec4 otro){
  float suyo = fondo(q + paso), mio = fondo(q);
  if(mismo(marca(q + paso * 2), otro) && suyo * 2. - fondo(q + paso * 2) < mio - 5e-7) return true;
  if(turno(otro) <= turno(aqui)) return false;
  return suyo < (mismo(marca(q - paso), aqui) ? mio * 2. - fondo(q - paso) : mio);
}
vec4 marca(ivec2 q){ return texelFetch(u_marca, clamp(q, ivec2(0), tope), 0); }
void main(){
  ivec2 q = ivec2(gl_FragCoord.xy); tope = textureSize(u_fondo, 0) - 1; vec4 c = texelFetch(u_color, q, 0); float ao = 1.;
  if(u_conAo > .001){ vec2 t = 1. / vec2(textureSize(u_ao, 0)); ao = 0.; for(int y = -1; y <= 1; y++) for(int x = -1; x <= 1; x++) ao += texture(u_ao, v_uv + vec2(x, y) * t * 1.1).r; ao /= 9.; }
  c.rgb *= mix(1., mix(1., ao, .8), u_conAo);
  // Cada cuerpo lleva su contorno por fuera, encima de lo que tiene detrás: como en la estampa.
  vec4 aqui = marca(q); float contorno = 0., cerca = 0.; float ancho = ${(CONTORNO / 2).toFixed(2)} * u_punto, g = u_perfil * u_densidad;
  for(int i = 0; i < 8; i++){
    float a = float(i) * .3927; vec2 dir = vec2(cos(a), sin(a)); float deUnLado = 0.;
    for(int lado = 0; lado < 2; lado++, dir = -dir){
      float este = 0.;
      // A r píxeles del borde, una línea de ese ancho cubre lo que le quede después de los anteriores.
      for(float r = 1.; r < min(ancho, 5.) + 1.; r++){
        ivec2 paso = ivec2(round(dir * r)); vec4 m = marca(q + paso); float suyo = clamp(ancho * m.b - r + 1., 0., 1.);
        if(suyo > este && !mismo(m, aqui) && delante(q, paso, aqui, m)) este = suyo;
      }
      if(u_perfil > 0.){ vec4 m = marca(q + ivec2(round(dir * g))); cerca = max(cerca, m.r * m.b); }
      // En una rendija se juntan las líneas de los dos cuerpos.
      deUnLado += este; contorno = max(contorno, min(1., deUnLado));
    }
  }
  contorno *= mix(1., .16, u_materia); c = c * (1. - contorno) + vec4(u_tinta, 1.) * contorno * mix(1., max(c.a, .35), u_materia);
  if(u_perfil > 0.) c = mix(c, vec4(u_resalte, 1.), clamp(cerca - aqui.r, 0., 1.));
  if(u_sombra.a > 0.) c += vec4(u_sombra.rgb, 1.) * u_sombra.a * texture(u_tapa, v_uv).r * (1. - c.a);
  c += vec4(u_papel.rgb, 1.) * u_papel.a * (1. - c.a);           // al bajar no se transparenta el texto de la página
  if(u_borde.x > 0.){ vec2 e = min(v_uv, 1. - v_uv) / u_borde; c *= smoothstep(0., 1., min(e.x, 1.)) * smoothstep(0., 1., min(e.y, 1.)); }
  o = c;
}`;

export const REVELAR = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 v_uv; uniform sampler2D u_suma; out vec4 o;
void main(){
  o = clamp(texture(u_suma, v_uv), 0., 1.);
  // La sombra en la página se apaga tan despacio que se le verían los escalones: medio nivel de grano los borra.
  float grano = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5;
  if(o.a > .002 && o.a < .98) o = clamp(o + grano / 255., 0., 1.);
}`;

/** Cuánto sobresale de la letra el hueco que deja en el rayado de la estampa, en altos de letra. */
export const HOLGURA_DE_LETRA = 0.2;
/** Lo que se suma al número de la tinta en el cuadro de ese hueco, que va debajo del texto. */
export const DEBAJO = 3;

/** Lo que mide de lado la textura que recuerda con qué tinta va cada texto: caben 4.096. */
export const LADO_DE_LAS_TINTAS = 64;

const CONTRASTES = `const float RAZON = 5.;   // contraste que se busca; la norma pide 4,5
uniform vec3 u_papel; uniform float u_foco;
float luminancia(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
vec3 aPantalla(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec3 deLaPantalla(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }`;

/** Lo que se ve de una cara en la imagen, sin la letra. */
const MIRAR = `${CONTRASTES}
uniform sampler2D u_suma; uniform sampler2D u_fondo; uniform sampler2D u_marca; flat in vec2 v_cuerpo;
vec3 colorDe(vec4 c){ return deLaPantalla(clamp(c.rgb / max(c.a, .05), 0., 1.)); }
/* Si lo que se ve en un punto de la imagen es el cuerpo de esta letra. Entre dos hojas pegadas no hay ni un píxel, y
   por la distancia no se sabe cuál es cuál. */
bool esSuyo(vec2 uv){ vec2 m = texture(u_marca, uv).ga; return abs(m.x - v_cuerpo.x) + abs(m.y - v_cuerpo.y) < .002; }
/* Si algo se pone delante: el mismo cuerpo, doblado por encima, u otro. A otro le basta con estar igual de lejos. */
bool tapa(vec3 donde, float roce){ return texture(u_fondo, donde.xy).r < donde.z + (esSuyo(donde.xy) ? -roce : roce); }`;

/**
 * La letra impresa en las piezas. Se pinta al final, encima de la imagen acumulada, y no cambia nada de la cara: solo
 * pone tinta. En el grabado es la de la página, y sobre lo encendido, la que dice `colorDeLetra`. En materia se mira de qué color está la cara en pantalla, con su luz y su
 * sombra, y la tinta va negra sobre lo claro y blanca sobre lo oscuro.
 */
export const LETRA_VERTICES = `#version 300 es
precision highp float; precision highp sampler2D;
${CONTRASTES}
layout(location=0) in vec3 a_en; layout(location=1) in vec2 a_uv; layout(location=2) in vec4 a_aparte; layout(location=3) in vec4 a_pieza;   // cuál es, con qué tinta va, de qué cuerpo es y cuánta luz lleva
layout(location=4) in vec4 a_rotulo;   // desde el centro del texto, y medio texto: en altos de letra
layout(location=5) in vec3 a_centro; layout(location=6) in vec3 a_lado; layout(location=7) in vec3 a_alto;   // en medio del texto, y de ahí a su derecha y a su borde de arriba
layout(location=8) in vec4 a_memoria; uniform sampler2D u_tintas;   // dónde se guarda con qué tinta va, lo que puede crecer y hasta dónde llega entonces su hueco
layout(location=9) in mat3x4 a_borde;   // dónde están los textos del borde de su grupo, de dos en dos: a la derecha, en medios textos, y hacia arriba, en medias letras
uniform mat4 u_vp; uniform vec4 u_nivel; uniform vec4 u_encaje; uniform vec2 u_despiece; uniform sampler2D u_piezas; uniform vec3 u_centro; uniform vec3 u_haciaLuz; uniform vec4 u_desde;
uniform vec4 u_legible;   // lo que mide el lienzo en la página, la letra más pequeña que se enseña y si se mueve la cámara
flat out float v_seLee;
out vec3 v_rel; out vec2 v_uv; out float v_fase; out vec2 v_rotulo; flat out vec2 v_medio; flat out float v_tinta; flat out float v_resalte; flat out vec2 v_cuerpo; flat out float v_luz;
#ifdef TINTAS
flat out vec3 v_enMedio; flat out vec3 v_aLoAncho; flat out vec3 v_aLoAlto;   // el texto entero, en la imagen: de 0 a 1 y con su profundidad
flat out float v_antes;
#else
flat out vec3 v_suTinta; flat out float v_enNegro; uniform vec3 u_dato;
/* La tinta de un texto sobre una cara con materia. La clara o la oscura, según se haya elegido; b es lo clara que está la
   cara donde peor se lee. Si la pieza se retira hacia el papel, la letra va con ella mientras se lea. */
vec3 suTinta(bool enNegro, float b, bool delDato, float retirada){
  float tope = max((b + .05) / RAZON - .05, 0.);
  vec3 tinta = enNegro ? (delDato ? u_dato * min(.1, tope) / luminancia(u_dato) : vec3(.88, .96, 1.3) * min(.012, tope))
    : delDato ? u_dato : vec3(.97, 1., 1.05) * min(.34 + 6. * b, .64);
  tinta = deLaPantalla(mix(aPantalla(tinta), u_papel, retirada)); float l = luminancia(tinta);
  return enNegro ? tinta * min(1., tope / max(l, 1e-6)) : mix(tinta, vec3(1.), clamp((RAZON * (b + .05) - .05 - l) / max(1. - l, 1e-6), 0., 1.));
}
#endif
${NUMERO_DE_CUERPO}
vec3 girar(vec3 v, vec4 q){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec3 visto(vec3 p){ return girar(p, u_encaje) * u_nivel.w + u_nivel.xyz; }
vec3 enLaImagen(vec3 p){ vec4 q = u_vp * vec4(visto(p), 1.); return q.xyz / max(q.w, 1e-6) * .5 + .5; }
/* Lo que mide un renglón tal como se ve. El que tiene un lado detrás de quien mira no cuenta. */
float altoEn(vec3 centro){
  vec4 a = u_vp * vec4(visto(centro - a_lado), 1.), b = u_vp * vec4(visto(centro + a_lado), 1.), c = u_vp * vec4(visto(centro - a_alto), 1.), d = u_vp * vec4(visto(centro + a_alto), 1.);
  if(min(min(a.w, b.w), min(c.w, d.w)) <= 0.) return 1e9;
  vec2 ancho = (b.xy / b.w - a.xy / a.w) * .5 * u_legible.xy, alto = (d.xy / d.w - c.xy / c.w) * .5 * u_legible.xy;
  return abs(ancho.x * alto.y - ancho.y * alto.x) / max(length(ancho), 1e-6);
}
/* Lo que mide la letra del más pequeño de los renglones que se leen a la vez que un texto. Es la cuenta de altoDeLetra. */
float loQueMide(vec3 centro){
  float mide = 1e9;
  for(int i = 0; i < 3; i++){
    vec4 dos = a_borde[i];
    mide = min(mide, min(altoEn(centro + a_lado * dos.x + a_alto * dos.y), altoEn(centro + a_lado * dos.z + a_alto * dos.w)));
  }
  return mide * ${PARTE_DE_LETRA};
}
/* Cuánto se enseña un texto con la letra así de grande. Con la cámara quieta, está o no está, como en la estampa. En
   movimiento, entre 9 píxeles y 8 y medio se va apagando. */
float seLee(float mide){ float desde = u_legible.z * (1. - .055 * u_legible.w) - .01; return clamp((mide - desde) / (u_legible.z - desde), 0., 1.); }
void main(){
  float t = clamp(u_despiece.x * u_despiece.y - a_aparte.w, 0., 1.); int pieza = int(a_pieza.x);
  vec3 lleva = a_aparte.xyz * t * t * (3. - 2. * t) + texelFetch(u_piezas, ivec2(pieza, 1), 0).xyz;
  // Al que se queda corto se le agranda lo que le falta, si tiene sitio. Es la cuenta de aCuanto.
  float mide = loQueMide(a_centro + lleva), crece = clamp(${LEGIBLE.toFixed(1)} / max(mide, 1e-3), 1., a_memoria.y); v_medio = a_rotulo.zw * crece;
  v_rotulo = a_pieza.y > ${DEBAJO - 0.5} ? sign(a_rotulo.xy) * min(abs(a_rotulo.xy) + v_medio - a_rotulo.zw, a_memoria.zw) : a_rotulo.xy * crece;
  vec2 corre = v_rotulo - a_rotulo.xy; v_rel = visto(a_en + a_lado * corre.x * 2. * length(a_alto) / length(a_lado) + a_alto * corre.y * 2. + lleva);
  vec3 enMedio = enLaImagen(a_centro + lleva), aLoAncho = (enLaImagen(a_centro + a_lado + lleva) - enMedio) * crece, aLoAlto = (enLaImagen(a_centro + a_alto + lleva) - enMedio) * crece;
  v_uv = a_uv; v_tinta = a_pieza.y; vec2 marcas = texelFetch(u_piezas, ivec2(pieza, 0), 0).xy; v_resalte = marcas.x;
  v_fase = u_desde.w > 0. ? clamp(length(v_rel - u_desde.xyz) / u_desde.w, 0., 1.) : .5 - .5 * clamp(dot(v_rel - u_centro, u_haciaLuz) / .3, -1., 1.);
  v_cuerpo = numeroDe(uint(a_pieza.z + .5)); v_luz = a_pieza.w * (1. - marcas.y);
  v_seLee = seLee(mide * a_memoria.y);
  // Del revés no se lee: es la cara de atrás de una hoja.
  bool seVe = v_seLee > 0. && aLoAncho.x * aLoAlto.y > aLoAncho.y * aLoAlto.x;
  ivec2 memoria = ivec2(int(a_memoria.x) % ${LADO_DE_LAS_TINTAS}, int(a_memoria.x) / ${LADO_DE_LAS_TINTAS}); vec2 tinta = texelFetch(u_tintas, memoria, 0).rg;
#ifdef TINTAS
  v_enMedio = enMedio; v_aLoAncho = aLoAncho; v_aLoAlto = aLoAlto; v_antes = tinta.r; gl_PointSize = 1.;
  // Un punto por texto: basta con el primero de sus seis vértices.
  gl_Position = vec4(seVe && gl_VertexID % 6 == 0 ? (vec2(memoria) + .5) / ${(LADO_DE_LAS_TINTAS / 2).toFixed(1)} - 1. : vec2(2.), 0., 1.);
#else
  v_enNegro = step(.75, tinta.r); v_suTinta = suTinta(tinta.r > .75, .05 * pow(21., tinta.g) - .05, v_tinta > .5 && v_tinta < 1.5, u_foco * (1. - v_resalte) * ${RETIRA.letra});
  gl_Position = seVe ? u_vp * vec4(v_rel, 1.) : vec4(2., 2., 2., 1.);
#endif
}`;

/**
 * Con qué tinta va un texto: se pinta un punto por cada uno, y ahí se guarda. Mira la cara en 75 sitios y se queda con la
 * tinta, clara u oscura, que más contraste da en el conjunto. Para cambiar la que llevaba, la otra tiene que ganarle con
 * holgura.
 */
export const TINTA_DEL_TEXTO = `#version 300 es
precision highp float; precision highp sampler2D;
${MIRAR}
flat in vec3 v_enMedio; flat in vec3 v_aLoAncho; flat in vec3 v_aLoAlto; flat in float v_antes; flat in float v_resalte;
out vec4 o;
const float IGUALES = -1.4735;         // a esta claridad más .05, en logaritmos, el negro y el blanco se leen igual de bien: a 4,58
const float HOLGURA = .12;
/* La claridad de una cara antes de retirarla. Se elige con ella: al señalar otra pieza, una letra blanca no pasa a negra. */
float sinRetirar(vec3 cara, float retirada){
  vec3 c = aPantalla(cara); float papel = retirada * ${1 - RETIRA.gris}, suya = (luminancia(c) - papel * luminancia(u_papel)) / (1. - papel);
  return luminancia(deLaPantalla(max(c - papel * u_papel - (retirada - papel) * suya, 0.) / (1. - retirada)));
}
void main(){
  vec2 lado = vec2(textureSize(u_suma, 0)), a = v_aLoAncho.xy * lado, b = v_aLoAlto.xy * lado;
  // Lo que cambia la profundidad de un píxel al de al lado.
  vec2 cae = vec2(v_aLoAncho.z * b.y - v_aLoAlto.z * a.y, v_aLoAlto.z * a.x - v_aLoAncho.z * b.x) / max(a.x * b.y - a.y * b.x, 1e-6);
  float roce = (abs(cae.x) + abs(cae.y)) * 3. + 4e-6, vistos = 0., medio = 0., alto = 0., bajo = 0.;
  for(int i = -7; i <= 7; i++) for(int j = -2; j <= 2; j++){
    vec3 donde = v_enMedio + v_aLoAncho * float(i) * .13 + v_aLoAlto * float(j) * .4;
    if(any(lessThan(donde.xy, vec2(0.))) || any(greaterThan(donde.xy, vec2(1.)))) continue;
    vec4 c = texture(u_suma, donde.xy); if(c.a < .05 || !esSuyo(donde.xy) || tapa(donde, roce)) continue;
    vec3 cara = colorDe(c); float x = luminancia(cara) + .05, x4 = x * x * x * x; vistos++; alto += x4; bajo += 1. / x4;
    medio += log(sinRetirar(cara, u_foco * ${RETIRA.cara} * (1. - v_resalte)) + .05);
  }
  if(vistos < .5) discard;
  bool enNegro = medio / vistos - IGUALES > (v_antes > .75 ? -HOLGURA : v_antes > .25 ? HOLGURA : 0.);
  // Lo clara que está la cara donde peor se lee: casi el extremo, pero sin dar un salto cuando una sombra pisa otro sitio.
  float peor = enNegro ? pow(bajo / vistos, -.25) : pow(alto / vistos, .25);
  o = vec4(enNegro ? 1. : .5, log(peor / .05) / log(21.), 0., 1.);
}`;

export const LETRA = `#version 300 es
precision highp float; precision highp sampler2D;
flat in float v_seLee; in vec3 v_rel; in vec2 v_uv; in float v_fase; in vec2 v_rotulo; flat in vec2 v_medio; flat in float v_tinta; flat in float v_resalte; flat in float v_luz; flat in vec3 v_suTinta; flat in float v_enNegro;
${MIRAR}
uniform vec4 u_corte; uniform float u_conCorte; uniform sampler2D u_atlas;
uniform vec3 u_tinta; uniform vec3 u_acento; uniform vec3 u_sobre; uniform float u_materia;
out vec4 o_color;
bool esOscuro(){ return u_papel.r + u_papel.g + u_papel.b < 1.5; }
/* En el grabado, la letra que se lee en una cara con esta luz. Es la cuenta de colorDeLetra. */
vec3 enElGrabado(float luz){
  bool oscuro = esOscuro(); float cruce = oscuro ? ${CRUCE.oscuro} : ${CRUCE.claro}; vec3 suyo = vec3(oscuro ? 1. : 0.);
  if(luz <= cruce) return mix(u_tinta, suyo, clamp((luz - cruce + ${EMPUJE.antes}) / ${EMPUJE.durante}, 0., 1.));
  return mix(1. - suyo, u_sobre, clamp((luz - cruce) / ${EMPUJE.vuelta}, 0., 1.));
}
/* La letra difuminada, sin otra textura: un par de píxeles alrededor de cada trazo. */
float alrededor(vec2 porPixel){
  vec2 lado = vec2(textureSize(u_atlas, 0)), r = clamp(porPixel * 2., 3., 18.) / lado, g = max(porPixel, 1.5) / lado; float suma = 0.;
  for(int i = 0; i < 8; i++){ float t = float(i) * .7854; suma += textureGrad(u_atlas, v_uv + vec2(cos(t), sin(t)) * r, vec2(g.x, 0.), vec2(0., g.y)).r; }
  return smoothstep(.015, .07, suma / 8.);
}
void main(){
  float z = gl_FragCoord.z; vec2 cae = vec2(dFdx(z), dFdy(z)); float roce = (abs(cae.x) + abs(cae.y)) * 1.5 + 2e-6; float a = texture(u_atlas, v_uv, -.6).r;
  vec2 porPixel = vec2(length(vec2(dFdx(v_uv.x), dFdy(v_uv.x))), length(vec2(dFdx(v_uv.y), dFdy(v_uv.y)))) * vec2(textureSize(u_atlas, 0));
  if(u_conCorte > .5 && dot(u_corte.xyz, v_rel) + u_corte.w > 0.) discard;
  float cuanto = smoothstep(0., 1., clamp(u_materia * 1.7 - v_fase * .7, 0., 1.)); bool esHueco = v_tinta > ${DEBAJO - 0.5};
  // En la estampa, la letra se lee por el hueco que deja en el rayado. Quién lo deja es la cuenta de colorDelHuecoEnCss.
  if(esHueco && v_tinta < ${DEBAJO + 0.5} && v_luz <= ${LUZ_CON_HUECO} && !esOscuro()) discard;
  // A medio camino, un recuadro de papel sobre la pieza oscura se vería como una mancha: se va en cuanto entra la materia.
  if(esHueco) a = (1. - smoothstep(0., .35, cuanto)) * smoothstep(${HOLGURA_DE_LETRA.toFixed(2)}, ${(HOLGURA_DE_LETRA * 0.7).toFixed(2)}, length(max(abs(v_rotulo) - v_medio, 0.)));
  float halo = esHueco || cuanto <= 0. ? 0. : alrededor(porPixel) * cuanto; if(max(a, halo) < .01) discard;
  vec2 px = 1. / vec2(textureSize(u_suma, 0)); vec2 uv = gl_FragCoord.xy * px; if(tapa(vec3(uv, z), roce)) discard; float libre = 0.;
  for(int i = 0; i < 8; i++){
    float g = float(i) * .7854; vec2 d = vec2(cos(g), sin(g)); libre += tapa(vec3(uv + d * px, z + dot(cae, d)), roce) ? 0. : .125;
  }
  vec4 debajo = texelFetch(u_suma, ivec2(gl_FragCoord.xy), 0); float seVe = v_seLee * libre * debajo.a; if(max(a, halo) * seVe < .004) discard;
  if(esHueco){ o_color = vec4(v_tinta > ${DEBAJO + 1.5} ? u_papel : mix(u_papel, u_acento, v_luz * ${TINTE_DE_LA_LUZ}), 1.) * a * seVe; return; }
  bool delDato = v_tinta > .5 && v_tinta < 1.5; vec3 c = u_tinta;
  // La serigrafía clara va sobre su hueco, que es papel. La del color del dato no se vería sobre el dato.
  if(v_tinta < 1.5) c = delDato && v_luz <= ${LUZ_CON_HUECO} ? u_acento : enElGrabado(v_luz);
  float retirada = u_foco * (1. - v_resalte) * ${RETIRA.letra};
  c = mix(mix(c, u_papel, retirada), aPantalla(clamp(v_suTinta, 0., 1.)), cuanto);
  // El texto va de una sola tinta. Donde la sombra o un brillo la dejan sin contraste, la cara se aclara o se oscurece
  // alrededor de la letra lo justo para que se lea.
  vec3 cara = colorDe(debajo); float x = luminancia(cara) + .05, l = luminancia(v_suTinta) + .05; bool enNegro = v_enNegro > .5;
  halo *= esSuyo(uv) ? (1. - smoothstep(4.55, 4.9, enNegro ? x / l : l / x)) * (1. - retirada) : 0.;
  cara = enNegro ? mix(cara, vec3(1.), clamp((l * RAZON - x) / (1.05 - x), 0., 1.)) : cara * clamp((l / RAZON - .05) / (x - .05), 0., 1.);
  halo *= 1. - a; o_color = vec4(c * a + aPantalla(cara) * halo, a + halo) * seVe;
}`;
