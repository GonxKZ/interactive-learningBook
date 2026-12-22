/** La letra impresa sobre las piezas: una lámina con todos los textos y un cuadro por cada uno. */
import { limitar, por, resta, suma } from '#dominio/montaje/algebra.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import type { Corta } from '#dominio/montaje/montaje.ts';
import { crearTextura } from './gpu.ts';
import type { Gl } from './gpu.ts';
import type { Impresa, NivelVivo } from './nivel.ts';
import { DEBAJO, HOLGURA_DE_LETRA } from './sombreadores.ts';

const LADO = 2048;
/** Unidad de textura en la que se lee la lámina de letras. */
export const SITIO_DEL_ATLAS = 8;
const ALTO = 64;
/** Píxeles en blanco alrededor de cada texto, para que de lejos no se mezcle con el de al lado. */
const HUECO = 2;
/** Sitio, letra, apartado, pieza, tinta y de quién es, lo que hay desde el centro del texto, ese centro, y su derecha y su alto. */
const REPARTO = [3, 2, 4, 3, 4, 3, 3, 3] as const;
const POR_VERTICE = REPARTO.reduce((total, cuantos) => total + cuantos, 0);
const LETRAS = {
  interfaz: [600, '"Estratos Interfaz", "Helvetica Neue", Arial, sans-serif'],
  codigo: [500, '"Estratos Código", ui-monospace, Menlo, Consolas, monospace'],
} as const;
const SIN_SITIO = [0, 0, 0] as const;
const TINTAS = { tinta: 0, acento: 1, claro: 2 } as const;

type Cuadro = readonly [readonly number[], readonly number[], readonly number[], readonly number[]];

interface Tramo {
  readonly vao: WebGLVertexArrayObject;
  readonly desde: number;
  readonly cuantos: number;
  readonly corta: Corta | null;
}

export class Letras {
  readonly textura: WebGLTexture;
  private readonly gl: Gl;
  private readonly lamina: HTMLCanvasElement;
  private readonly sitios = new Map<string, readonly [number, number, number]>();
  private tramos = new WeakMap<
    NivelVivo,
    { tramos: Tramo[]; buffer: WebGLBuffer; vao: WebGLVertexArrayObject }
  >();
  private x = HUECO;
  private y = HUECO;
  private readonly pincel: CanvasRenderingContext2D | null;
  /** Lo que se ha escrito en la lámina y todavía no está en la tarjeta. */
  private recientes: (readonly [x: number, y: number, ancho: number])[] = [];
  private llena = false;

  constructor(gl: Gl) {
    this.gl = gl;
    this.lamina = document.createElement('canvas');
    this.lamina.width = LADO;
    this.lamina.height = LADO;
    this.pincel = this.lamina.getContext('2d', { willReadFrequently: true });
    this.textura = crearTextura(gl, gl.LINEAR);
    gl.texStorage2D(gl.TEXTURE_2D, Math.log2(LADO) + 1, gl.RGBA8, LADO, LADO);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    // Un texto tumbado se encoge más de alto que de ancho: sin esto se emborrona por igual en los dos sentidos. Se pide
    // ahora porque la primera vez se espera a la tarjeta, y en mitad de una imagen es medio segundo.
    const alSesgo = gl.getExtension('EXT_texture_filter_anisotropic');
    if (alSesgo !== null) gl.texParameterf(gl.TEXTURE_2D, alSesgo.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  }

  olvidar(): void {
    this.sitios.clear();
    this.x = HUECO;
    this.y = HUECO;
    this.pincel?.clearRect(0, 0, LADO, LADO);
    this.recientes = [];
    this.tramos = new WeakMap();
  }

  /**
   * Los textos de cada nivel, listos para dibujar. Un contador que cambia sin parar acaba llenando la lámina: entonces
   * se empieza una nueva con los que se ven ahora.
   */
  deTodos(niveles: readonly NivelVivo[]): readonly (readonly Tramo[])[] {
    const tramos = niveles.map((nivel) => this.de(nivel));
    if (!this.llena) return tramos;
    this.olvidar();
    this.llena = false;
    return niveles.map((nivel) => this.de(nivel));
  }

  private de(nivel: NivelVivo): readonly Tramo[] {
    const ya = this.tramos.get(nivel);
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
      // Primero los huecos que deja la serigrafía en el rayado, para no tapar la tinta del de al lado.
      for (const debajo of [true, false]) {
        for (const suyo of suyos) {
          if (debajo && suyo.letrero.impreso.tinta !== 'claro') continue;
          const vertices = this.cuadroDe(suyo, debajo);
          for (const i of [0, 1, 2, 0, 2, 3] as const) datos.push(...vertices[i]);
        }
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
    if (this.recientes.length > 0) this.subir();
    const tramos = trozos.map((trozo) => ({ ...trozo, vao }));
    this.tramos.set(nivel, { tramos, buffer, vao });
    return tramos;
  }

  /** Las cuatro esquinas de un texto. `debajo` es su hueco en el rayado: algo mayor, sin salirse de la cara. */
  private cuadroDe({ vivo, letrero }: Impresa, debajo: boolean): Cuadro {
    const { texto, cuerpo, tinta = 'tinta', letra = 'interfaz' } = letrero.impreso;
    const [x, y, ancho] = this.imprimir(texto, letra);
    const medio = anchoDeLetra(texto, cuerpo) / cuerpo / 2;
    const [izquierda, derecha, abajo, arriba] = letrero.sobra ?? [0, 0, 0, 0];
    const holgura = (sobra: number): number => (debajo ? limitar(sobra / cuerpo, 0, HOLGURA_DE_LETRA) : 0);
    const [origen, alLado, enfrente, encima] = letrero.esquinas;
    const comunes = [
      ...(vivo.solido.aparte ?? [0, 0, 0]),
      vivo.puesto,
      vivo.pieza,
      TINTAS[tinta] + (debajo ? DEBAJO : 0),
      vivo.quien,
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
        (y + ALTO * (1 - t)) / LADO,
        ...comunes,
        a,
        b,
        medio,
        0.5,
        ...entero,
      ];
    };
    const [x0, x1] = [-medio - holgura(izquierda), medio + holgura(derecha)];
    const [y0, y1] = [-0.5 - holgura(abajo), 0.5 + holgura(arriba)];
    return [esquina(x0, y0), esquina(x1, y0), esquina(x1, y1), esquina(x0, y1)];
  }

  private imprimir(texto: string, letra: 'interfaz' | 'codigo'): readonly [number, number, number] {
    const clave = `${letra}/${texto}`;
    const ya = this.sitios.get(clave);
    if (ya !== undefined) return ya;
    const ancho = Math.ceil(anchoDeLetra(texto, ALTO));
    if (this.x + ancho + HUECO > LADO) {
      this.x = HUECO;
      this.y += ALTO + HUECO * 3;
    }
    if (this.y + ALTO > LADO) {
      this.llena = true;
      return SIN_SITIO;
    }
    const sitio = [this.x, this.y, ancho] as const;
    this.x += ancho + HUECO * 3;
    this.sitios.set(clave, sitio);
    this.recientes.push(sitio);
    const { pincel } = this;
    if (pincel !== null) {
      pincel.font = `${LETRAS[letra][0]} ${ALTO * 0.86}px ${LETRAS[letra][1]}`;
      pincel.textAlign = 'center';
      pincel.textBaseline = 'alphabetic';
      pincel.fillStyle = '#fff';
      pincel.fillText(texto, sitio[0] + ancho / 2, sitio[1] + ALTO * 0.79, ancho);
    }
    return sitio;
  }

  private subir(): void {
    const { gl } = this;
    // En su sitio, y no en el que esté puesto: ahí hay otra textura que se va a leer a continuación.
    gl.activeTexture(gl.TEXTURE0 + SITIO_DEL_ATLAS);
    gl.bindTexture(gl.TEXTURE_2D, this.textura);
    const { pincel, recientes } = this;
    // Cada texto por su cuenta: la lámina entera son 16 MB, casi todos en blanco. Va con el hueco que lo rodea, por si
    // ahí queda algo de la lámina anterior.
    for (const [x, y, ancho] of recientes) {
      const [w, h] = [
        Math.min(ancho + HUECO * 2, LADO - x + HUECO),
        Math.min(ALTO + HUECO * 2, LADO - y + HUECO),
      ];
      const trozo = pincel?.getImageData(x - HUECO, y - HUECO, w, h);
      if (trozo !== undefined)
        gl.texSubImage2D(gl.TEXTURE_2D, 0, x - HUECO, y - HUECO, gl.RGBA, gl.UNSIGNED_BYTE, trozo);
    }
    this.recientes = [];
    gl.generateMipmap(gl.TEXTURE_2D);
  }
}
