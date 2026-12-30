/**
 * Los sólidos de un montaje, vivos.
 *
 * Al recibir otro montaje se comparan por `id`: lo que sigue viaja a su sitio nuevo, lo que falta se encoge y lo que
 * aparece crece donde está. Cada número va con su resorte, así que se puede cambiar de idea a mitad de camino.
 */
import { evaluar, crearResorte } from '#dominio/fisica/resorte.ts';
import { alcances, SOLO } from '#dominio/grabado/renglones.ts';
import type { Alcance } from '#dominio/grabado/renglones.ts';
import { cuaternion, girar, limitar, por, resta, suma } from '#dominio/montaje/algebra.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { apartado, turnosDe } from '#dominio/montaje/despiece.ts';
import { dicenLoMismo } from '#dominio/montaje/igual.ts';
import { MATERIALES } from '#dominio/montaje/montaje.ts';
import type { Corta, Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { crearTextura } from './gpu.ts';
import type { Gl } from './gpu.ts';
import { mallaDeHoja } from './hojas.ts';
import type { Letrero, Malla } from './mallas.ts';
import type { Caja } from './ventanas.ts';

/** Números por sólido en la tarjeta. */
export const POR_SOLIDO = 26;
/** Con estas copias o menos, una retícula va junto a las demás de su forma: un solo dibujo para todas. */
const POCAS = 256;
const ANCHO_DE_LUCES = 1024;
const RESORTE = crearResorte(0.55);

/** Qué números se mueven: sitio, semiancho, giro, canto, pared, tono, luz, lleno, apartado y presencia. */
const EN = 0;
const SEMI = 3;
const GIRO = 6;
const CANTO = 9;
const PARED = 10;
const TONO = 11;
export const LUZ = 12;
const LLENO = 13;
const APARTE = 14;
const PRESENCIA = 17;
const VIVOS = 18;
/** De los que lee la tarjeta: la presencia, y qué copia es (desde 1; 0 si no es copia de nada). */
const SU_PRESENCIA = 16;
const SU_COPIA = 24;
/** Sólidos que puede haber en un nivel. El orden de los de dentro sigue al de los de fuera. */
export const POR_NIVEL = 4096;

export interface MallaEnGpu {
  readonly vertices: WebGLBuffer;
  readonly indices: WebGLBuffer;
  readonly cuantos: number;
}

export interface Vivo {
  solido: Solido;
  readonly quien: number;
  pieza: number;
  readonly ahora: Float64Array;
  readonly destino: Float64Array;
  readonly velocidad: Float64Array;
  puesto: number;
  /** En qué orden se ha declarado, desde 1. Donde dos se tocan o comparten un corte, manda el que va después. */
  orden: number;
  quieto: boolean;
  sobra: boolean;
  /** Si se dibuja aparte: copias, hojas y nubes. Lo suyo se arma en la tarjeta después de nacer. */
  readonly suelto: boolean;
  propio: Propio | null;
  /** Sus números como los lee la tarjeta. Se vuelven a escribir solo si ha cambiado algo. */
  readonly datos: Float32Array;
  sucio: boolean;
  /** Los grados con los que se calculó su giro. */
  readonly girado: Float64Array;
  /** Dónde empiezan sus números en los de su grupo, y si hay que volver a subirlos. */
  sitio: number;
  porSubir: boolean;
}

/** Un texto y la pieza en la que va impreso. */
export interface Impresa {
  readonly letrero: Letrero;
  readonly vivo: Vivo;
  /** Cuántas veces su tamaño puede llegar a medir, si con eso se lee. */
  readonly tope: number;
}

/** Lo que puede crecer el texto número `cual` de un sólido. Los de su hoja van detrás de los de su cara de arriba. */
export type LoQueCrece = (solido: string, cual: number) => number;

export interface MallaArmada {
  readonly vao: WebGLVertexArrayObject;
  readonly cuantos: number;
}

interface Propio {
  vao: WebGLVertexArrayObject;
  cuantos: number;
  /** La misma forma con menos lados, para las copias que se ven más pequeñas. A la mínima, además, le falta la base. */
  readonly medio: MallaArmada | null;
  readonly lejos: MallaArmada | null;
  readonly minimo: MallaArmada | null;
  readonly sombra: MallaArmada | null;
  luces: WebGLTexture | null;
  /** La última que se ha subido. `null` si no se ha subido ninguna. */
  edicion: number | null;
  puntos: WebGLBuffer | null;
  letreros: readonly Letrero[];
  mallaPropia: MallaEnGpu | null;
  /** Lo que ocupa una hoja ya doblada, o los puntos de una nube. */
  ocupa: readonly [desde: V3, hasta: V3] | null;
}

/** Lo de un grupo en la tarjeta: su forma con más o menos lados, y los números de cada miembro. */
interface Armado {
  readonly entero: MallaArmada;
  readonly medio: MallaArmada;
  readonly lejos: MallaArmada;
  readonly buffer: WebGLBuffer;
}

export interface Grupo {
  readonly forma: Solido['forma'];
  readonly corta: Corta | null;
  readonly deCopias: boolean;
  readonly miembros: Vivo[];
  /** `null` hasta que se arma. */
  armado: Armado | null;
  datos: Float32Array<ArrayBuffer>;
  cuantos: number;
  /** Algún miembro ha cambiado, o ha cambiado quiénes son y hay que recolocarlos a todos. */
  sucio: boolean;
  recolocar: boolean;
}

/** Lo que el nivel necesita del motor. */
export interface Taller {
  readonly gl: Gl;
  readonly mallas: ReadonlyMap<string, MallaEnGpu>;
  readonly piezaDe: (solido: Pick<Solido, 'pieza' | 'ejemplar'>) => number;
  readonly numerar: (vivo: Vivo, nivel: NivelVivo) => void;
  /** Ese sólido ya no está: su número no se vuelve a usar. */
  readonly olvidar: (vivo: Vivo) => void;
  siguiente: number;
}

export function subirMalla(gl: Gl, malla: Malla): MallaEnGpu {
  const vertices = gl.createBuffer();
  const indices = gl.createBuffer();
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, malla.vertices, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, malla.indices, gl.STATIC_DRAW);
  return { vertices, indices, cuantos: malla.indices.length };
}

/** Prepara el dibujo de una malla. Con `copias`, cada copia lee sus números de ahí. */
export function armar(
  gl: Gl,
  malla: MallaEnGpu,
  copias: WebGLBuffer | null,
  puntos: WebGLBuffer | null = null,
): WebGLVertexArrayObject {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const leer = (sitio: number, cuantos: number, paso: number, desde: number, porCopia: boolean): void => {
    gl.enableVertexAttribArray(sitio);
    gl.vertexAttribPointer(sitio, cuantos, gl.FLOAT, false, paso * 4, desde * 4);
    if (porCopia) gl.vertexAttribDivisor(sitio, 1);
  };
  gl.bindBuffer(gl.ARRAY_BUFFER, malla.vertices);
  leer(0, 4, 7, 0, false);
  leer(1, 3, 7, 4, false);
  if (copias !== null) {
    gl.bindBuffer(gl.ARRAY_BUFFER, copias);
    let desde = 0;
    for (const [sitio, cuantos] of SITIOS) {
      leer(sitio, cuantos, POR_SOLIDO, desde, true);
      desde += cuantos;
    }
  }
  if (puntos !== null) {
    gl.bindBuffer(gl.ARRAY_BUFFER, puntos);
    leer(9, 4, 4, 0, true);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, malla.indices);
  gl.bindVertexArray(null);
  return vao;
}
const SITIOS = [
  [2, 3],
  [3, 3],
  [4, 4],
  [5, 4],
  [6, 4],
  [7, 4],
  [8, 4],
] as const;

function medidas(solido: Solido): { semi: V3; canto: number; pared: number; lleno: number } {
  switch (solido.forma) {
    case 'hilo': {
      const { en, hasta, radio, arco = 0 } = solido;
      return {
        semi: [hasta[0] - en[0], hasta[1] - en[1], hasta[2] - en[2]],
        canto: arco,
        pared: radio,
        lleno: 0,
      };
    }
    case 'hoja':
      return { semi: [1, 1, 1], canto: 0, pared: 0, lleno: 0 };
    case 'nube':
      return { semi: por([1, 1, 1], solido.diametro / 2), canto: 0, pared: 0, lleno: 0 };
    case 'vaso':
      return { semi: por(solido.mide, 0.5), canto: 0, pared: solido.pared, lleno: solido.lleno ?? 0 };
    case 'caja':
    case 'cilindro':
    case 'esfera':
      return {
        semi: por(solido.mide, 0.5),
        canto: solido.canto ?? Math.min(...solido.mide) * 0.04,
        pared: 0,
        lleno: 0,
      };
  }
}

function numerosDe(solido: Solido): Float64Array {
  const { semi, canto, pared, lleno } = medidas(solido);
  const n = new Float64Array(VIVOS);
  n.set(solido.en, EN);
  n.set(semi, SEMI);
  n.set(solido.giro ?? [0, 0, 0], GIRO);
  n[CANTO] = canto;
  n[PARED] = pared;
  n[TONO] = solido.tono ?? 0;
  n[LUZ] = solido.luz ?? 0;
  n[LLENO] = lleno;
  n.set(solido.aparte ?? [0, 0, 0], APARTE);
  n[PRESENCIA] = 1;
  return n;
}

const NUMERO_DE_MATERIAL = new Map<string, number>(MATERIALES.map((material, i) => [material, i]));
const llevaLetra = ({ solido, propio }: Vivo): boolean =>
  solido.impresos !== undefined || (propio !== null && propio.letreros.length > 0);
const cuantasCopias = ({ copias }: Solido): number =>
  copias === undefined ? 1 : copias.cuantas[0] * copias.cuantas[1] * copias.cuantas[2];
const mismaHoja = (a: Solido | null, b: Solido): boolean =>
  a?.forma === 'hoja' && b.forma === 'hoja' && a.grosor === b.grosor && dicenLoMismo(a.hoja, b.hoja);
const seDibujaAparte = (solido: Solido): boolean =>
  solido.forma === 'hoja' ||
  solido.forma === 'nube' ||
  solido.copias?.luces !== undefined ||
  (solido.copias !== undefined && (solido.forma === 'vaso' || cuantasCopias(solido) > POCAS));
/** Las copias van por su lado: no llevan contorno, y de lejos se dibujan con menos lados. */
const claveDeGrupo = ({ forma, corta, copias }: Solido): string =>
  `${forma}/${corta ?? ''}/${copias === undefined ? '' : 'copias'}`;

export class NivelVivo {
  montaje: Montaje;
  readonly grupos = new Map<string, Grupo>();
  readonly propios: Vivo[] = [];
  readonly vivos = new Map<string, Vivo>();
  turnos = 1;
  letrasSucias = true;
  /** Lo que aún no tiene nada en la tarjeta. */
  private readonly porArmar = new Set<Vivo | Grupo>();
  /** La última lista de sólidos que se ha puesto. */
  private puestos: readonly Solido[] | null = null;
  private readonly taller: Taller;
  /** Cuántos sólidos se reservan para los niveles de fuera. */
  private readonly deFuera: number;
  private readonly crece: LoQueCrece;

  constructor(taller: Taller, montaje: Montaje, cual = 0, crece: LoQueCrece = () => 1) {
    this.taller = taller;
    this.deFuera = cual * POR_NIVEL;
    this.crece = crece;
    this.montaje = montaje;
    this.poner(montaje, true);
  }

  poner(montaje: Montaje, deGolpe: boolean): void {
    const numeros = montaje.solidos === this.puestos ? null : this.comprobar(montaje.solidos);
    if (montaje.dentro?.releva !== this.montaje.dentro?.releva)
      for (const vivo of this.vivos.values()) this.ensuciar(vivo);
    this.montaje = montaje;
    // Quien anima suele traer la misma lista en cada imagen: recorrerla otra vez no cambiaría nada.
    if (numeros === null) {
      if (deGolpe) this.asentarTodo();
      return;
    }
    this.puestos = montaje.solidos;
    const turnos = montaje.turnos ?? turnosDe(montaje.solidos);
    const puestos = new Map(turnos.map((turno, puesto) => [turno, puesto]));
    this.turnos = Math.max(1, turnos.length);
    const vistos = new Set(montaje.solidos.map(({ id }) => id));
    for (const [i, solido] of montaje.solidos.entries()) {
      const orden = this.deFuera + i + 1;
      const puesto = puestos.get(solido.turno ?? 0) ?? 0;
      const vivo = this.vivos.get(solido.id);
      if (vivo === undefined || !this.sirve(vivo, solido)) {
        if (vivo !== undefined) this.quitar(vivo);
        this.nacer(solido, numeros.get(solido) ?? numerosDe(solido), { puesto, orden, deGolpe });
        continue;
      }
      if (vivo.orden !== orden) {
        vivo.orden = orden;
        this.ensuciar(vivo);
      }
      const yaEsta = !vivo.sobra && vivo.puesto === puesto && (vivo.quieto || !deGolpe);
      if (yaEsta && dicenLoMismo(vivo.solido, solido)) continue;
      const antes = vivo.solido;
      if (llevaLetra(vivo) || solido.impresos !== undefined) this.letrasSucias = true;
      vivo.solido = solido;
      vivo.pieza = this.taller.piezaDe(solido);
      vivo.puesto = puesto;
      vivo.sobra = false;
      vivo.quieto = false;
      vivo.destino.set(numeros.get(solido) ?? numerosDe(solido));
      if (cuantasCopias(antes) !== cuantasCopias(solido)) this.ensuciar(vivo, true);
      if (deGolpe) this.asentar(vivo);
      this.refrescarPropio(vivo, antes);
    }
    for (const vivo of [...this.vivos.values()]) {
      if (vistos.has(vivo.solido.id) || vivo.sobra) continue;
      if (deGolpe) this.quitar(vivo);
      else {
        vivo.sobra = true;
        vivo.quieto = false;
        vivo.destino[PRESENCIA] = 0;
      }
    }
  }

  /**
   * Un montaje mal escrito se rechaza entero, antes de tocar nada: a medias dejaría cosas sueltas en la tarjeta. Devuelve
   * los números de los sólidos que cambian.
   */
  private comprobar(solidos: readonly Solido[]): ReadonlyMap<Solido, Float64Array> {
    const numeros = new Map<Solido, Float64Array>();
    if (solidos.length >= POR_NIVEL) throw new Error(`Hay más de ${String(POR_NIVEL)} sólidos en un nivel`);
    const vistos = new Set<string>();
    for (const solido of solidos) {
      if (vistos.has(solido.id)) throw new Error(`Hay dos sólidos que se llaman «${solido.id}»`);
      vistos.add(solido.id);
      // El que ya está puesto se comprobó al llegar, y quien anima trae los mismos en cada imagen.
      if (this.vivos.get(solido.id)?.solido === solido) continue;
      // Un número que no lo es no llega nunca a su sitio: el nivel no se pararía jamás.
      const suyos = numerosDe(solido);
      if (!suyos.every(Number.isFinite))
        throw new Error(`A «${solido.id}» le sale una medida que no es un número`);
      numeros.set(solido, suyos);
    }
    return numeros;
  }

  /**
   * Arma en la tarjeta una cosa de las que faltan. Devuelve si faltaba alguna. Todas seguidas pueden ocupar a la página
   * más de un fotograma: la primera vez se arman poco a poco.
   */
  armarUna(): boolean {
    const [una] = this.porArmar;
    if (una === undefined) return false;
    this.armarla(una);
    return true;
  }

  private armarla(una: Vivo | Grupo): void {
    this.porArmar.delete(una);
    if ('miembros' in una) {
      una.armado = this.armarGrupo(una.forma);
      return;
    }
    una.propio = this.crearPropio(una.solido);
    if (llevaLetra(una)) this.letrasSucias = true;
    // La malla de una hoja ya la ha hecho `crearPropio`.
    this.refrescarPropio(una, una.solido);
  }

  /** Avanza los resortes. Devuelve si algo se ha movido. */
  avanzar(dt: number): boolean {
    let seMueve = false;
    for (const vivo of this.vivos.values()) {
      if (vivo.quieto) continue;
      seMueve = true;
      let llegado = true;
      for (let i = 0; i < VIVOS; i += 1) {
        const destino = vivo.destino[i] ?? 0;
        const distancia = (vivo.ahora[i] ?? 0) - destino;
        const velocidad = vivo.velocidad[i] ?? 0;
        if (distancia === 0 && velocidad === 0) continue;
        const nuevo = evaluar(RESORTE, { distancia, velocidad }, dt);
        const grande = Math.abs(destino) * 1e-4 + 1e-6;
        if (Math.abs(nuevo.distancia) < grande && Math.abs(nuevo.velocidad) < grande * 20) {
          vivo.ahora[i] = destino;
          vivo.velocidad[i] = 0;
          continue;
        }
        vivo.ahora[i] = destino + nuevo.distancia;
        vivo.velocidad[i] = nuevo.velocidad;
        llegado = false;
      }
      if (llegado) {
        vivo.quieto = true;
        if (vivo.sobra) this.quitar(vivo);
      }
      this.ensuciar(vivo);
    }
    return seMueve;
  }

  private asentarTodo(): void {
    for (const vivo of this.vivos.values()) {
      if (vivo.sobra) this.quitar(vivo);
      else if (!vivo.quieto) this.asentar(vivo);
    }
  }

  /** Los números de un sólido, al día, tal como los lee la tarjeta. */
  datosDe(vivo: Vivo): Float32Array {
    const { datos, ahora, girado, solido } = vivo;
    if (!vivo.sucio) return datos;
    vivo.sucio = false;
    const v = (i: number): number => ahora[i] ?? 0;
    for (let i = 0; i < 6; i += 1) datos[i] = v(EN + i);
    // Casi nada gira, y sacar el giro cuesta más que todo lo demás junto.
    if (v(GIRO) !== girado[0] || v(GIRO + 1) !== girado[1] || v(GIRO + 2) !== girado[2]) {
      girado.set([v(GIRO), v(GIRO + 1), v(GIRO + 2)]);
      datos.set(cuaternion([v(GIRO), v(GIRO + 1), v(GIRO + 2)]), 6);
    }
    datos[10] = v(CANTO);
    datos[11] = v(PARED);
    datos[12] = NUMERO_DE_MATERIAL.get(solido.material) ?? 0;
    datos[13] = v(TONO);
    datos[14] = v(LUZ);
    datos[15] = v(LLENO);
    datos[SU_PRESENCIA] = solido.id === this.montaje.dentro?.releva ? 0 : v(PRESENCIA);
    datos[17] = vivo.pieza;
    datos[18] = v(APARTE);
    datos[19] = v(APARTE + 1);
    datos[20] = v(APARTE + 2);
    datos[21] = vivo.puesto;
    datos[22] = vivo.quien;
    datos[23] = (solido.senal === true ? -1 : 1) * (solido.minimo ?? 0);
    datos[25] = vivo.orden;
    return datos;
  }

  /** Sube lo que ha cambiado, y nada más. */
  subir(): void {
    while (this.armarUna());
    for (const grupo of this.grupos.values()) {
      if (!grupo.sucio || grupo.armado === null) continue;
      const { gl } = this.taller;
      gl.bindVertexArray(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, grupo.armado.buffer);
      if (grupo.recolocar) this.recolocar(grupo);
      let [primero, ultimo] = [Infinity, 0];
      for (const vivo of grupo.miembros) {
        if (!vivo.porSubir) continue;
        vivo.porSubir = false;
        primero = Math.min(primero, vivo.sitio);
        ultimo = Math.max(ultimo, this.escribirCopias(vivo, grupo.datos, vivo.sitio));
      }
      grupo.sucio = false;
      if (ultimo > primero)
        gl.bufferSubData(gl.ARRAY_BUFFER, primero * 4, grupo.datos, primero, ultimo - primero);
    }
  }

  /** Da a cada miembro su sitio. Pasa cuando uno llega, se va o cambia de número de copias. */
  private recolocar(grupo: Grupo): void {
    grupo.recolocar = false;
    grupo.cuantos = 0;
    for (const vivo of grupo.miembros) {
      vivo.sitio = grupo.cuantos * POR_SOLIDO;
      vivo.porSubir = true;
      grupo.cuantos += cuantasCopias(vivo.solido);
    }
    const hacenFalta = grupo.cuantos * POR_SOLIDO;
    if (grupo.datos.length >= hacenFalta) return;
    const { gl } = this.taller;
    grupo.datos = new Float32Array(Math.ceil(hacenFalta * 1.5));
    gl.bufferData(gl.ARRAY_BUFFER, grupo.datos.byteLength, gl.DYNAMIC_DRAW);
  }

  /** Un sólido, o cada una de sus copias, seguidas. Devuelve dónde acaba. */
  private escribirCopias(vivo: Vivo, datos: Float32Array, desde: number): number {
    const suyos = this.datosDe(vivo);
    const { copias } = vivo.solido;
    if (copias === undefined) {
      datos.set(suyos, desde);
      return desde + POR_SOLIDO;
    }
    const { cuantas, paso, menos } = copias;
    let sitio = desde;
    let cual = 0;
    for (let y = 0; y < cuantas[1]; y += 1)
      for (let z = 0; z < cuantas[2]; z += 1)
        for (let x = 0; x < cuantas[0]; x += 1) {
          datos.set(suyos, sitio);
          datos[sitio] = (suyos[0] ?? 0) + x * paso[0];
          datos[sitio + 1] = (suyos[1] ?? 0) + y * paso[1];
          datos[sitio + 2] = (suyos[2] ?? 0) + z * paso[2];
          if (menos?.[0] === x && menos[1] === y && menos[2] === z) datos[sitio + SU_PRESENCIA] = 0;
          cual += 1;
          datos[sitio + SU_COPIA] = cual;
          sitio += POR_SOLIDO;
        }
    return sitio;
  }

  /** Cuánto se ha apartado de su sitio la pieza en la que se entra. */
  desvioDe({ pieza, ejemplar }: Pick<Solido, 'pieza' | 'ejemplar'>, despiece: number): V3 {
    for (const vivo of this.vivos.values()) {
      const { solido } = vivo;
      if (solido.pieza !== pieza || solido.aparte === undefined) continue;
      if (ejemplar !== undefined && solido.ejemplar !== ejemplar) continue;
      return por(solido.aparte, apartado(despiece, vivo.puesto, this.turnos));
    }
    return [0, 0, 0];
  }

  /** Lo que ocupa la primera copia de un sólido, sin la mano. `null` si está girado o no mide siempre lo mismo. */
  cajaDeUna(vivo: Vivo, despiece: number): Caja | null {
    const v = (i: number): number => vivo.ahora[i] ?? 0;
    if (!('mide' in vivo.solido) || (vivo.solido.minimo ?? 0) > 0) return null;
    if (v(GIRO) !== 0 || v(GIRO + 1) !== 0 || v(GIRO + 2) !== 0) return null;
    const en = suma(
      [v(EN), v(EN + 1), v(EN + 2)],
      por([v(APARTE), v(APARTE + 1), v(APARTE + 2)], apartado(despiece, vivo.puesto, this.turnos)),
    );
    return {
      desde: suma(en, [-v(SEMI), 0, -v(SEMI + 2)]),
      hasta: suma(en, [v(SEMI), v(SEMI + 1) * 2, v(SEMI + 2)]),
    };
  }

  /** Lo que ocupa un sólido, en unidades del montaje: una esquina y los tres lados que salen de ella. */
  ocupa(vivo: Vivo, despiece: number): readonly [esquina: V3, ancho: V3, alto: V3, fondo: V3] {
    const n = vivo.ahora;
    const v = (i: number): number => n[i] ?? 0;
    const { solido } = vivo;
    const en: V3 = suma(
      [v(EN), v(EN + 1), v(EN + 2)],
      por([v(APARTE), v(APARTE + 1), v(APARTE + 2)], apartado(despiece, vivo.puesto, this.turnos)),
    );
    let desde: V3 = [-v(SEMI), 0, -v(SEMI + 2)];
    let hasta: V3 = [v(SEMI), v(SEMI + 1) * 2, v(SEMI + 2)];
    if (solido.forma === 'hilo') {
      const [x, y, z] = [v(SEMI), v(SEMI + 1), v(SEMI + 2)];
      const [r, arco] = [v(PARED), v(CANTO)];
      // Donde el arco llega más arriba, o más abajo si cuelga: no siempre es en su centro.
      const t = arco === 0 ? 0 : limitar(0.5 + y / (8 * arco), 0, 1);
      const cima = y * t + 4 * arco * t * (1 - t);
      desde = [Math.min(0, x) - r, Math.min(0, y, cima) - r, Math.min(0, z) - r];
      hasta = [Math.max(0, x) + r, Math.max(0, y, cima) + r, Math.max(0, z) + r];
    } else if (solido.forma === 'hoja' || solido.forma === 'nube') {
      // Lo que ocupa no se sabe hasta que se dobla.
      if (this.porArmar.has(vivo)) this.armarla(vivo);
      [desde, hasta] = vivo.propio?.ocupa ?? NADA;
    }
    const { copias } = solido;
    const resto = (k: 0 | 1 | 2): number =>
      copias === undefined ? 0 : (copias.cuantas[k] - 1) * copias.paso[k];
    // Casi nada gira, y girar cuesta más que todo lo demás.
    if (v(GIRO) !== 0 || v(GIRO + 1) !== 0 || v(GIRO + 2) !== 0) {
      const q = cuaternion([v(GIRO), v(GIRO + 1), v(GIRO + 2)]);
      const [a, b] = [desde, hasta];
      if (copias === undefined) {
        const [ancho, alto, fondo] = resta(b, a);
        return [
          suma(en, girar(a, q)),
          girar([ancho, 0, 0], q),
          girar([0, alto, 0], q),
          girar([0, 0, fondo], q),
        ];
      }
      // Cada copia gira en su sitio, y la retícula no gira con ella: lo que ocupa es la caja recta que las contiene.
      const una = [0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
        girar([(i & 1 ? b : a)[0], (i & 2 ? b : a)[1], (i & 4 ? b : a)[2]], q),
      );
      const lado = (cual: 'min' | 'max'): V3 => {
        const [x, y, z] = ([0, 1, 2] as const).map((k) => Math[cual](...una.map((p) => p[k])));
        return [x ?? 0, y ?? 0, z ?? 0];
      };
      [desde, hasta] = [lado('min'), lado('max')];
    }
    const primera: V3 = [Math.min(0, resto(0)), Math.min(0, resto(1)), Math.min(0, resto(2))];
    const [ancho, alto, fondo] = resta(hasta, desde);
    return [
      suma(en, suma(desde, primera)),
      [ancho + Math.abs(resto(0)), 0, 0],
      [0, alto + Math.abs(resto(1)), 0],
      [0, 0, fondo + Math.abs(resto(2))],
    ];
  }

  /** Las ocho esquinas de lo que ocupa. La primera es la de `ocupa`, y en las demás se le suma cada lado. */
  esquinas(vivo: Vivo, despiece: number): V3[] {
    const [esquina, ...lados] = this.ocupa(vivo, despiece);
    return [0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
      lados.reduce((p, lado, k) => (i & (1 << k) ? suma(p, lado) : p), esquina),
    );
  }

  /** Lo que hay escrito en las piezas. */
  *textos(): Generator<Impreso, void> {
    for (const { solido, propio, sobra } of this.vivos.values()) {
      if (sobra) continue;
      for (const { impreso } of propio?.letreros ?? []) yield impreso;
      yield* solido.impresos ?? [];
    }
  }

  /** Todos los textos impresos, con su sitio en el montaje. */
  letreros(): Impresa[] {
    const salida: Impresa[] = [];
    for (const vivo of this.vivos.values()) {
      const { solido, ahora } = vivo;
      if (vivo.sobra) continue;
      const v = (i: number): number => ahora[i] ?? 0;
      const q = cuaternion([v(GIRO), v(GIRO + 1), v(GIRO + 2)]);
      const en: V3 = [v(EN), v(EN + 1), v(EN + 2)];
      const { impresos = NINGUNO } = solido;
      for (const [i, letrero] of (vivo.propio?.letreros ?? []).entries()) {
        const [a, b, c, d] = letrero.esquinas;
        const mover = (p: V3): V3 => suma(en, girar(por(p, v(PRESENCIA)), q));
        salida.push({
          vivo,
          tope: this.crece(solido.id, impresos.length + i),
          letrero: {
            impreso: letrero.impreso,
            esquinas: [mover(a), mover(b), mover(c), mover(d)],
            normal: girar(letrero.normal, q),
            alcance: letrero.alcance,
          },
        });
      }
      const arriba = v(SEMI + 1) * 2 * v(PRESENCIA);
      const hastaDonde = alcancesDe(impresos);
      for (const [i, impreso] of impresos.entries()) {
        const [a, b, c, d] = esquinasDeImpreso(impreso, arriba);
        const mover = (p: V3): V3 => suma(en, girar(p, q));
        salida.push({
          vivo,
          tope: this.crece(solido.id, i),
          letrero: {
            impreso,
            esquinas: [mover(a), mover(b), mover(c), mover(d)],
            normal: girar([0, 1, 0], q),
            alcance: hastaDonde[i] ?? SOLO,
            sobra: loQueSobra(solido, impreso),
          },
        });
      }
    }
    return salida;
  }

  retirar(): void {
    for (const vivo of [...this.vivos.values()]) this.quitar(vivo);
    const { gl } = this.taller;
    for (const { armado } of this.grupos.values()) {
      if (armado === null) continue;
      const { entero, medio, lejos, buffer } = armado;
      gl.deleteBuffer(buffer);
      for (const { vao } of new Set([entero, medio, lejos])) gl.deleteVertexArray(vao);
    }
    this.grupos.clear();
    this.porArmar.clear();
  }

  private sirve(vivo: Vivo, solido: Solido): boolean {
    const antes = vivo.solido;
    return (
      seDibujaAparte(antes) === seDibujaAparte(solido) &&
      claveDeGrupo(antes) === claveDeGrupo(solido) &&
      // La textura de las luces no puede cambiar de tamaño.
      antes.copias?.luces?.length === solido.copias?.luces?.length
    );
  }

  private nacer(
    solido: Solido,
    destino: Float64Array,
    {
      puesto,
      orden,
      deGolpe,
    }: { readonly puesto: number; readonly orden: number; readonly deGolpe: boolean },
  ): void {
    const ahora = Float64Array.from(destino);
    if (!deGolpe) ahora[PRESENCIA] = 0;
    const vivo: Vivo = {
      solido,
      quien: this.taller.siguiente,
      pieza: this.taller.piezaDe(solido),
      ahora,
      destino,
      velocidad: new Float64Array(VIVOS),
      puesto,
      orden,
      quieto: deGolpe,
      sobra: false,
      suelto: seDibujaAparte(solido),
      propio: null,
      datos: new Float32Array(POR_SOLIDO),
      sucio: true,
      girado: new Float64Array([NaN, NaN, NaN]),
      sitio: 0,
      porSubir: true,
    };
    if (llevaLetra(vivo)) this.letrasSucias = true;
    this.taller.siguiente += 1;
    this.taller.numerar(vivo, this);
    this.vivos.set(solido.id, vivo);
    if (vivo.suelto) {
      this.propios.push(vivo);
      this.porArmar.add(vivo);
      return;
    }
    const clave = claveDeGrupo(solido);
    let grupo = this.grupos.get(clave);
    if (grupo === undefined) {
      grupo = {
        forma: solido.forma,
        corta: solido.corta ?? null,
        deCopias: solido.copias !== undefined,
        miembros: [],
        armado: null,
        datos: new Float32Array(0),
        cuantos: 0,
        sucio: true,
        recolocar: true,
      };
      this.grupos.set(clave, grupo);
      this.porArmar.add(grupo);
    }
    grupo.miembros.push(vivo);
    grupo.sucio = true;
    grupo.recolocar = true;
  }

  private armarGrupo(forma: Solido['forma']): Armado {
    const { gl, mallas } = this.taller;
    const buffer = gl.createBuffer();
    const armada = (nombre: string): MallaArmada | null => {
      const malla = mallas.get(nombre);
      return malla === undefined ? null : { vao: armar(gl, malla, buffer), cuantos: malla.cuantos };
    };
    const entero = armada(forma);
    if (entero === null) throw new Error(`No hay malla para «${forma}»`);
    const lejos = armada(`${forma}Lejos`) ?? entero;
    return { entero, medio: armada(`${forma}Medio`) ?? lejos, lejos, buffer };
  }

  private crearPropio(solido: Solido): Propio {
    const { gl, mallas } = this.taller;
    const vacio = {
      medio: null,
      lejos: null,
      minimo: null,
      sombra: null,
      luces: null,
      edicion: null,
      puntos: null,
      letreros: [],
      mallaPropia: null,
      ocupa: null,
    };
    if (solido.forma === 'hoja') {
      const malla = mallaDeHoja(solido.hoja, solido.grosor ?? 0);
      const subida = subirMalla(gl, malla);
      return {
        ...vacio,
        vao: armar(gl, subida, null),
        cuantos: subida.cuantos,
        letreros: malla.letreros ?? [],
        mallaPropia: subida,
        ocupa: loQueOcupa(malla.vertices, 7),
      };
    }
    const nombre = solido.forma === 'nube' ? 'esferaLejos' : solido.forma;
    const malla = mallas.get(nombre);
    if (malla === undefined) throw new Error(`No hay malla para «${nombre}»`);
    const puntos = solido.forma === 'nube' ? gl.createBuffer() : null;
    const conMenosLados = (cual: 'Medio' | 'Lejos' | 'Minimo' | 'Sombra'): MallaArmada | null => {
      const otra = mallas.get(`${solido.forma}${cual}`);
      return otra === undefined ? null : { vao: armar(gl, otra, null), cuantos: otra.cuantos };
    };
    return {
      ...vacio,
      vao: armar(gl, malla, null, puntos),
      cuantos: malla.cuantos,
      medio: conMenosLados('Medio'),
      lejos: conMenosLados('Lejos'),
      minimo: conMenosLados('Minimo'),
      sombra: conMenosLados('Sombra'),
      puntos,
      luces: solido.copias?.luces === undefined ? null : crearTextura(gl),
    };
  }

  private refrescarPropio(vivo: Vivo, antes: Solido | null = null): void {
    const { propio, solido } = vivo;
    if (propio === null) return;
    const { gl } = this.taller;
    if (solido.forma === 'nube') {
      const edicion = solido.edicion ?? 0;
      const otroTamano = antes?.forma === 'nube' && antes.puntos.length !== solido.puntos.length;
      if (edicion !== propio.edicion || otroTamano) {
        propio.edicion = edicion;
        gl.bindBuffer(gl.ARRAY_BUFFER, propio.puntos);
        gl.bufferData(gl.ARRAY_BUFFER, solido.puntos, gl.DYNAMIC_DRAW);
        propio.ocupa = loQueOcupa(solido.puntos, 4, solido.diametro / 2);
      }
    } else if (solido.forma === 'hoja' && !mismaHoja(antes, solido)) {
      const malla = mallaDeHoja(solido.hoja, solido.grosor ?? 0);
      const subida = subirMalla(gl, malla);
      if (propio.mallaPropia !== null) {
        gl.deleteBuffer(propio.mallaPropia.vertices);
        gl.deleteBuffer(propio.mallaPropia.indices);
      }
      gl.deleteVertexArray(propio.vao);
      propio.vao = armar(gl, subida, null);
      propio.cuantos = subida.cuantos;
      propio.mallaPropia = subida;
      propio.letreros = malla.letreros ?? [];
      propio.ocupa = loQueOcupa(malla.vertices, 7);
      this.letrasSucias = true;
    }
    const { copias } = solido;
    if (copias?.luces !== undefined && propio.luces !== null && propio.edicion !== (copias.edicion ?? 0)) {
      const primera = propio.edicion === null;
      propio.edicion = copias.edicion ?? 0;
      const filas = Math.max(1, Math.ceil(copias.luces.length / ANCHO_DE_LUCES));
      gl.bindTexture(gl.TEXTURE_2D, propio.luces);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      if (primera) gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, ANCHO_DE_LUCES, filas);
      const enteras = Math.floor(copias.luces.length / ANCHO_DE_LUCES);
      if (enteras > 0)
        gl.texSubImage2D(
          gl.TEXTURE_2D,
          0,
          0,
          0,
          ANCHO_DE_LUCES,
          enteras,
          gl.RED,
          gl.UNSIGNED_BYTE,
          copias.luces,
        );
      const resto = copias.luces.length % ANCHO_DE_LUCES;
      if (resto > 0) {
        gl.texSubImage2D(
          gl.TEXTURE_2D,
          0,
          0,
          enteras,
          resto,
          1,
          gl.RED,
          gl.UNSIGNED_BYTE,
          copias.luces,
          enteras * ANCHO_DE_LUCES,
        );
      }
    }
  }

  private asentar(vivo: Vivo): void {
    vivo.ahora.set(vivo.destino);
    vivo.velocidad.fill(0);
    vivo.quieto = true;
    this.ensuciar(vivo);
  }

  private ensuciar(vivo: Vivo, recolocar = false): void {
    vivo.sucio = true;
    vivo.porSubir = true;
    if (llevaLetra(vivo)) this.letrasSucias = true;
    if (vivo.suelto) return;
    const grupo = this.grupos.get(claveDeGrupo(vivo.solido));
    if (grupo === undefined) return;
    grupo.sucio = true;
    if (recolocar) grupo.recolocar = true;
  }

  private quitar(vivo: Vivo): void {
    const { gl } = this.taller;
    this.taller.olvidar(vivo);
    if (llevaLetra(vivo)) this.letrasSucias = true;
    if (this.vivos.get(vivo.solido.id) === vivo) this.vivos.delete(vivo.solido.id);
    if (vivo.suelto) {
      this.propios.splice(this.propios.indexOf(vivo), 1);
      this.porArmar.delete(vivo);
      if (vivo.propio === null) return;
      const { vao, medio, lejos, minimo, sombra, luces, puntos, mallaPropia } = vivo.propio;
      for (const suyo of [vao, medio?.vao, lejos?.vao, minimo?.vao, sombra?.vao])
        gl.deleteVertexArray(suyo ?? null);
      gl.deleteTexture(luces);
      gl.deleteBuffer(puntos);
      if (mallaPropia !== null) {
        gl.deleteBuffer(mallaPropia.vertices);
        gl.deleteBuffer(mallaPropia.indices);
      }
      return;
    }
    const grupo = this.grupos.get(claveDeGrupo(vivo.solido));
    if (grupo === undefined) return;
    grupo.miembros.splice(grupo.miembros.indexOf(vivo), 1);
    grupo.sucio = true;
    grupo.recolocar = true;
  }
}

const NADA: readonly [V3, V3] = [
  [0, 0, 0],
  [0, 0, 0],
];

/**
 * Entre qué esquinas caben los puntos de una lista en la que cada uno empieza por su x, su y y su z. Con `radio`, son
 * bolas, y el cuarto número dice cuántas veces ese radio mide cada una.
 */
function loQueOcupa(numeros: Float32Array, porPunto: number, radio = 0): readonly [V3, V3] | null {
  if (numeros.length < porPunto) return null;
  const [desde, hasta]: [[number, number, number], [number, number, number]] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity],
  ];
  for (let i = 0; i < numeros.length; i += porPunto)
    for (const k of [0, 1, 2] as const) {
      const r = radio === 0 ? 0 : radio * (numeros[i + 3] ?? 0);
      desde[k] = Math.min(desde[k], (numeros[i + k] ?? 0) - r);
      hasta[k] = Math.max(hasta[k], (numeros[i + k] ?? 0) + r);
    }
  return [desde, hasta];
}

const NINGUNO: readonly Impreso[] = [];
/** Mientras una pieza se mueve, sus letreros se colocan en cada imagen, y lo que dicen no cambia. */
const yaMirados = new WeakMap<readonly Impreso[], readonly Alcance[]>();

function alcancesDe(impresos: readonly Impreso[]): readonly Alcance[] {
  const ya = yaMirados.get(impresos) ?? alcances(impresos);
  yaMirados.set(impresos, ya);
  return ya;
}

/** Lo que hay desde el texto hasta cada borde de la cara de arriba. En una cara redonda, hasta el cuadrado de dentro. */
function loQueSobra(
  solido: Solido,
  { texto, en: [x, z], cuerpo }: Impreso,
): readonly [number, number, number, number] {
  if (!('mide' in solido)) return [0, 0, 0, 0];
  const dentro = solido.forma === 'caja' ? 0.5 : Math.SQRT1_2 / 2;
  const [w, h] = [solido.mide[0] * dentro, solido.mide[2] * dentro];
  const [medio, alto] = [anchoDeLetra(texto, cuerpo) / 2, cuerpo / 2];
  return [w + x - medio, w - x - medio, h - z - alto, h + z - alto];
}

function esquinasDeImpreso({ texto, en: [x, z], cuerpo }: Impreso, y: number): readonly [V3, V3, V3, V3] {
  const a = anchoDeLetra(texto, cuerpo) / 2;
  const h = cuerpo / 2;
  return [
    [x - a, y, z + h],
    [x + a, y, z + h],
    [x + a, y, z - h],
    [x - a, y, z - h],
  ];
}
