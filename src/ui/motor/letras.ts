/** La letra impresa sobre las piezas: una lámina con todos los textos y un cuadro por cada uno. */
import { LETRAS, LINEA_BASE, LUZ_CON_HUECO, PARTE_DE_LETRA } from '#dominio/grabado/letra.ts';
import { limitar, por, resta, suma } from '#dominio/montaje/algebra.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import type { Corta } from '#dominio/montaje/montaje.ts';
import { crearTextura } from './gpu.ts';
import type { Gl } from './gpu.ts';
import { LUZ } from './nivel.ts';
import type { Impresa, NivelVivo, Vivo } from './nivel.ts';
import { DEBAJO, HOLGURA_DE_LETRA } from './sombreadores.ts';

const LADO = 2048;
/** Unidad de textura en la que se lee la lámina de letras. */
export const SITIO_DEL_ATLAS = 8;
/** Píxeles del alto de un renglón en la lámina, y los menos que puede medir para que quepan todos los que se ven. */
const ALTO = 64;
const ALTO_MINIMO = 8;
/** Lo que se deja en blanco alrededor de cada renglón. Ahí asoman la tilde de una mayúscula y el rabo de una cedilla. */
const HUECO = 6;
/** Sitio, letra, apartado, pieza, tinta y de quién es, lo que hay desde el centro del texto, ese centro, y su derecha y su alto. */
const REPARTO = [3, 2, 4, 4, 4, 3, 3, 3] as const;
const POR_VERTICE = REPARTO.reduce((total, cuantos) => total + cuantos, 0);
/** Dónde está un renglón en la lámina, lo que se le guarda a lo ancho y lo que ocupa de verdad. */
type Sitio = readonly [x: number, y: number, ancho: number, medido: number];
const SIN_SITIO: Sitio = [0, 0, 0, 0];
const TINTAS = { tinta: 0, acento: 1, claro: 2 } as const;

type Cuadro = readonly [readonly number[], readonly number[], readonly number[], readonly number[]];

interface Impresos {
  readonly tramos: readonly Tramo[];
  readonly buffer: WebGLBuffer;
  readonly vao: WebGLVertexArrayObject;
}

interface Tramo {
  readonly vao: WebGLVertexArrayObject;
  readonly desde: number;
  readonly cuantos: number;
  readonly corta: Corta | null;
}

const claveDe = (texto: string, letra: 'interfaz' | 'codigo'): string => `${letra}/${texto}`;
const luzDe = ({ solido, ahora }: Vivo): number => (solido.material === 'dato' ? 1 : (ahora[LUZ] ?? 0));

export class Letras {
  readonly textura: WebGLTexture;
  private readonly gl: Gl;
  private readonly sitios = new Map<string, Sitio>();
  private readonly impresos = new Map<NivelVivo, Impresos>();
  private alto = ALTO;
  private x = HUECO;
  private y = HUECO;
  /** Escribe en una tira en la que cabe un renglón. La lámina entera serían 16 MB, y solo hace falta en la tarjeta. */
  private readonly pincel: CanvasRenderingContext2D | null;
  /** Si hay textos nuevos de los que la tarjeta aún no tiene la versión reducida, que es la que se ve de lejos. */
  private porReducir = false;
  private llena = false;

  constructor(gl: Gl) {
    this.gl = gl;
    const tira = document.createElement('canvas');
    tira.width = LADO;
    tira.height = ALTO + HUECO * 2;
    this.pincel = tira.getContext('2d', { willReadFrequently: true });
    this.textura = crearTextura(gl, gl.LINEAR);
    gl.texStorage2D(gl.TEXTURE_2D, Math.log2(LADO) + 1, gl.RGBA8, LADO, LADO);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    // Un texto tumbado se encoge más de alto que de ancho: sin esto se emborrona por igual en los dos sentidos. Se pide
    // ahora porque la primera vez se espera a la tarjeta, y en mitad de una imagen es medio segundo.
    const alSesgo = gl.getExtension('EXT_texture_filter_anisotropic');
    if (alSesgo !== null) gl.texParameterf(gl.TEXTURE_2D, alSesgo.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  }

  /** Empieza una lámina en blanco, con la letra a su tamaño. */
  olvidar(): void {
    this.alto = ALTO;
    this.vaciar();
  }

  private vaciar(): void {
    const { gl } = this;
    for (const { buffer, vao } of this.impresos.values()) {
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
    }
    this.impresos.clear();
    this.sitios.clear();
    this.x = HUECO;
    this.y = HUECO;
    this.llena = false;
  }

  /**
   * Un trozo de lo que falta para poder dibujar los textos de estos niveles: imprimir uno, preparar los de un nivel o
   * reducir la lámina. Devuelve si faltaba algo.
   */
  adelantar(niveles: readonly NivelVivo[]): boolean {
    if (this.llena) {
      if (this.alto <= ALTO_MINIMO) return false;
      this.alto /= 2;
      this.vaciar();
    }
    const nivel = niveles.find((uno) => uno.letrasSucias || !this.impresos.has(uno));
    if (nivel === undefined) return this.reducir();
    for (const { texto, letra = 'interfaz' } of nivel.textos()) {
      if (this.sitios.has(claveDe(texto, letra))) continue;
      this.imprimir(texto, letra);
      return true;
    }
    this.de(nivel);
    return true;
  }

  /**
   * Los textos de cada nivel, listos para dibujar. Un contador que cambia sin parar acaba llenando la lámina: entonces
   * se empieza otra con los que se ven ahora. Si ni así caben, la letra se imprime a la mitad, y así se queda.
   */
  deTodos(niveles: readonly NivelVivo[]): readonly (readonly Tramo[])[] {
    let tramos = niveles.map((nivel) => this.de(nivel));
    for (let otra = false; this.llena && this.alto >= ALTO_MINIMO; otra = true) {
      if (otra) this.alto /= 2;
      this.vaciar();
      tramos = niveles.map((nivel) => this.de(nivel));
    }
    this.reducir();
    return tramos;
  }

  private de(nivel: NivelVivo): readonly Tramo[] {
    const ya = this.impresos.get(nivel);
    if (ya !== undefined && !nivel.letrasSucias) return ya.tramos;
    nivel.letrasSucias = false;
    const { gl } = this;
    const letreros = nivel.letreros();
    const cortes = [...new Set(letreros.map(({ vivo }) => vivo.solido.corta ?? null))];
    const datos: number[] = [];
    const trozos: Omit<Tramo, 'vao'>[] = [];
    for (const corta of cortes) {
      const desde = datos.length / POR_VERTICE;
      const suyos = letreros.filter(({ vivo }) => (vivo.solido.corta ?? null) === corta);
      // Primero, los huecos que dejan en el rayado la letra de lo encendido y la serigrafía clara, para no tapar la tinta
      // del de al lado. Los de papel van encima de los otros, que son del color de su cara.
      const claras = suyos.filter(({ letrero }) => letrero.impreso.tinta === 'claro');
      const encendidas = suyos.filter((suyo) => !claras.includes(suyo) && luzDe(suyo.vivo) > LUZ_CON_HUECO);
      const capas = [encendidas, claras, suyos] as const;
      for (const [k, capa] of capas.entries())
        for (const suyo of capa) {
          const vertices = this.cuadroDe(suyo, k < 2);
          for (const i of [0, 1, 2, 0, 2, 3] as const) datos.push(...vertices[i]);
        }
      trozos.push({ desde, cuantos: datos.length / POR_VERTICE - desde, corta });
    }
    const buffer = ya?.buffer ?? gl.createBuffer();
    const vao = ya?.vao ?? gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(datos), gl.DYNAMIC_DRAW);
    let inicio = 0;
    for (const [sitio, cuantos] of REPARTO.entries()) {
      gl.enableVertexAttribArray(sitio);
      gl.vertexAttribPointer(sitio, cuantos, gl.FLOAT, false, POR_VERTICE * 4, inicio * 4);
      inicio += cuantos;
    }
    gl.bindVertexArray(null);
    const tramos = trozos.map((trozo) => ({ ...trozo, vao }));
    this.impresos.set(nivel, { tramos, buffer, vao });
    return tramos;
  }

  /** Las cuatro esquinas de un texto. `debajo` es su hueco en el rayado: algo mayor, sin salirse de la cara. */
  private cuadroDe({ vivo, letrero }: Impresa, debajo: boolean): Cuadro {
    const { texto, cuerpo, tinta = 'tinta', letra = 'interfaz' } = letrero.impreso;
    const [x, y, ancho, medido] = this.imprimir(texto, letra);
    const medio = anchoDeLetra(texto, cuerpo) / cuerpo / 2;
    // El hueco se ajusta a las letras, que casi siempre ocupan menos que el sitio que se les guarda.
    const mitad = debajo ? Math.min(medio, medido / this.alto / 2) : medio;
    const [izquierda, derecha, abajo, arriba] = letrero.sobra ?? [0, 0, 0, 0];
    const asoma = HUECO / 2 / this.alto;
    const holgura = (sobra: number): number =>
      debajo ? limitar(sobra / cuerpo + medio - mitad, 0, HOLGURA_DE_LETRA) : asoma;
    const [origen, alLado, enfrente, encima] = letrero.esquinas;
    const comunes = [
      ...(vivo.solido.aparte ?? [0, 0, 0]),
      vivo.puesto,
      vivo.pieza,
      TINTAS[tinta] + (debajo ? DEBAJO : 0),
      vivo.orden,
      luzDe(vivo),
    ];
    const entero = [
      ...por(suma(origen, enfrente), 0.5),
      ...por(resta(alLado, origen), 0.5),
      ...por(resta(encima, origen), 0.5),
    ];
    const esquina = (a: number, b: number): readonly number[] => {
      const [s, t] = [a / medio / 2 + 0.5, b + 0.5];
      return [
        ...suma(origen, suma(por(resta(alLado, origen), s), por(resta(encima, origen), t))),
        (x + ancho * s) / LADO,
        (y + this.alto * (1 - t)) / LADO,
        ...comunes,
        a,
        b,
        mitad,
        0.5,
        ...entero,
      ];
    };
    const [x0, x1] = [-mitad - holgura(izquierda), mitad + holgura(derecha)];
    const alto = (sobra: number): number => (debajo ? limitar(sobra / cuerpo, 0, HOLGURA_DE_LETRA) : asoma);
    const [y0, y1] = [-0.5 - alto(abajo), 0.5 + alto(arriba)];
    return [esquina(x0, y0), esquina(x1, y0), esquina(x1, y1), esquina(x0, y1)];
  }

  private imprimir(texto: string, letra: 'interfaz' | 'codigo'): Sitio {
    const clave = claveDe(texto, letra);
    const ya = this.sitios.get(clave);
    if (ya !== undefined) return ya;
    const { pincel, alto } = this;
    const ancho = Math.ceil(anchoDeLetra(texto, alto));
    if (this.x + ancho + HUECO > LADO) {
      this.x = HUECO;
      this.y += alto + HUECO * 2;
    }
    if (this.y + alto + HUECO > LADO || ancho + HUECO * 2 > LADO) {
      this.llena = true;
      return SIN_SITIO;
    }
    const { token, peso } = LETRAS[letra];
    const familia = getComputedStyle(document.documentElement).getPropertyValue(token) || 'sans-serif';
    if (pincel !== null) pincel.font = `${String(peso)} ${String(alto * PARTE_DE_LETRA)}px ${familia}`;
    const medido = Math.min(ancho, pincel?.measureText(texto).width ?? ancho);
    const sitio: Sitio = [this.x, this.y, ancho, medido];
    this.x += ancho + HUECO * 2;
    this.sitios.set(clave, sitio);
    if (pincel === null) return sitio;
    // Va a la tarjeta con el hueco que lo rodea, por si ahí queda algo de la lámina anterior.
    const [w, h] = [ancho + HUECO * 2, alto + HUECO * 2];
    pincel.clearRect(0, 0, w, h);
    pincel.textAlign = 'center';
    pincel.textBaseline = 'alphabetic';
    pincel.fillStyle = '#fff';
    pincel.fillText(texto, HUECO + ancho / 2, HUECO + alto * (0.5 + LINEA_BASE), ancho);
    const escrito = pincel.getImageData(0, 0, w, h);
    const { gl } = this;
    this.enSuSitio();
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      sitio[0] - HUECO,
      sitio[1] - HUECO,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      escrito,
    );
    this.porReducir = true;
    return sitio;
  }

  private reducir(): boolean {
    if (!this.porReducir) return false;
    this.porReducir = false;
    this.enSuSitio();
    this.gl.generateMipmap(this.gl.TEXTURE_2D);
    return true;
  }

  /** En su unidad, y no en la que esté puesta: ahí hay otra textura que se va a leer a continuación. */
  private enSuSitio(): void {
    this.gl.activeTexture(this.gl.TEXTURE0 + SITIO_DEL_ATLAS);
    this.gl.bindTexture(this.gl.TEXTURE_2D, this.textura);
  }
}
