/** La letra impresa sobre las piezas: una lámina con todos los textos y un cuadro por cada uno. */
import { LETRAS, LINEA_BASE, PARTE_DE_LETRA } from '#dominio/grabado/letra.ts';
import { EN_EL_BORDE } from '#dominio/grabado/renglones.ts';
import type { Alcance } from '#dominio/grabado/renglones.ts';
import { limitar, por, resta, suma } from '#dominio/montaje/algebra.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import type { Corta } from '#dominio/montaje/montaje.ts';
import { crearTextura } from './gpu.ts';
import type { Gl } from './gpu.ts';
import { LUZ } from './nivel.ts';
import type { Impresa, NivelVivo, Vivo } from './nivel.ts';
import { DEBAJO, HOLGURA_DE_LETRA, LADO_DE_LAS_TINTAS } from './sombreadores.ts';
import { Tintas } from './tintas.ts';

/** Lo que mide la lámina de letras. Solo guarda cuánta tinta hay en cada punto, y así ocupa 8 MB. */
const LAMINA = { ancho: 4096, alto: 2048 } as const;
/** Unidad de textura en la que se lee la lámina de letras. */
export const SITIO_DEL_ATLAS = 8;
/**
 * Píxeles del alto de un renglón en la lámina, y los menos que puede medir para que quepan todos los que se ven. Vista de
 * cerca, en una pantalla de las que doblan los píxeles, una letra pasa de cien.
 */
const ALTO = 128;
const ALTO_MINIMO = 8;
/**
 * Lo que se deja en blanco alrededor de cada renglón. Ahí asoman la tilde de una mayúscula y el rabo de una cedilla, y se
 * difumina la letra donde le hace falta un halo.
 */
const HUECO = 24;
/**
 * Sitio, letra, apartado, pieza, tinta y de quién es, lo que hay desde el centro del texto, ese centro, su derecha y su alto,
 * dónde se guarda su tinta con lo que puede crecer, y los textos del borde de su grupo, de dos en dos.
 */
const REPARTO = [3, 2, 4, 4, 4, 3, 3, 3, 4, 4, 4, 4] as const;
const POR_VERTICE = REPARTO.reduce((total, cuantos) => total + cuantos, 0);
const VERTICES = [0, 1, 2, 0, 2, 3] as const;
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

export interface Tramo {
  readonly vao: WebGLVertexArrayObject;
  readonly desde: number;
  readonly cuantos: number;
  readonly corta: Corta | null;
  /** Dónde empiezan los textos: antes van los huecos que dejan en el rayado. */
  readonly textos: number;
}

const claveDe = (texto: string, letra: 'interfaz' | 'codigo'): string => `${letra}/${texto}`;

/** Los del borde de un grupo, hasta llenar el sitio que tienen en cada vértice: si son menos, se repite el primero. */
const alCompleto = (alcance: Alcance): Alcance =>
  Array.from({ length: EN_EL_BORDE }, (_, i) => alcance[i] ?? alcance[0] ?? [0, 0]);
const luzDe = ({ solido, ahora }: Vivo): number => (solido.material === 'dato' ? 1 : (ahora[LUZ] ?? 0));

export class Letras {
  readonly textura: WebGLTexture;
  readonly tintas: Tintas;
  /** Con el que se borra la lámina. */
  private readonly borrador: WebGLFramebuffer;
  private readonly gl: Gl;
  /** Dónde guarda su tinta cada texto de un sólido: siempre en el mismo sitio, aunque pase a decir otra cosa. */
  private readonly memorias = new WeakMap<Vivo, number[]>();
  private siguiente = 0;
  private readonly sitios = new Map<string, Sitio>();
  private readonly impresos = new Map<NivelVivo, Impresos>();
  private alto = ALTO;
  private x = HUECO;
  private y = HUECO;
  /** Escribe los textos de uno en uno, en un papel aparte. La lámina entera solo hace falta en la tarjeta. */
  private readonly pincel: CanvasRenderingContext2D | null;
  /** Si hay textos nuevos de los que la tarjeta aún no tiene la versión reducida, que es la que se ve de lejos. */
  private porReducir = false;
  private llena = false;

  constructor(gl: Gl) {
    this.gl = gl;
    this.pincel = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    this.textura = crearTextura(gl, gl.LINEAR);
    gl.texStorage2D(gl.TEXTURE_2D, Math.log2(LAMINA.ancho) + 1, gl.R8, LAMINA.ancho, LAMINA.alto);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    // Un texto tumbado se encoge más de alto que de ancho: sin esto se emborrona por igual en los dos sentidos. Se pide
    // ahora porque la primera vez se espera a la tarjeta, y en mitad de una imagen es medio segundo.
    const alSesgo = gl.getExtension('EXT_texture_filter_anisotropic');
    if (alSesgo !== null) gl.texParameterf(gl.TEXTURE_2D, alSesgo.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    this.borrador = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.borrador);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.textura, 0);
    this.tintas = new Tintas(gl);
  }

  /** Empieza una lámina en blanco, con la letra a su tamaño. */
  olvidar(): void {
    this.alto = ALTO;
    this.vaciar();
    this.tintas.olvidar();
  }

  private vaciar(): void {
    const { gl } = this;
    // Lo que quede de la anterior asomaría por el borde de los textos nuevos.
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.borrador);
    gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]);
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
    const buffer = ya?.buffer ?? gl.createBuffer();
    const vao = ya?.vao ?? gl.createVertexArray();
    const tramos: Tramo[] = [];
    const vistos = new Map<Vivo, number>();
    const memorias = new Map(
      letreros.map((suyo) => {
        const cual = vistos.get(suyo.vivo) ?? 0;
        vistos.set(suyo.vivo, cual + 1);
        return [suyo, this.memoriaDe(suyo.vivo, cual)];
      }),
    );
    for (const corta of cortes) {
      const desde = datos.length / POR_VERTICE;
      const suyos = letreros.filter(({ vivo }) => (vivo.solido.corta ?? null) === corta);
      // Primero, los huecos que dejan en el rayado, para no tapar la tinta del de al lado. Los de la serigrafía clara, que
      // son de papel, van encima de los otros, que son del color de su cara. Si el tema no los necesita, no se pintan.
      const claras = suyos.filter(({ letrero }) => letrero.impreso.tinta === 'claro');
      const lasDemas = suyos.filter((suyo) => !claras.includes(suyo));
      const capas = [lasDemas, claras, suyos] as const;
      for (const [k, capa] of capas.entries())
        for (const suyo of capa) {
          const vertices = this.cuadroDe(suyo, k < 2, memorias.get(suyo) ?? 0);
          for (const i of VERTICES) datos.push(...vertices[i]);
        }
      const hasta = datos.length / POR_VERTICE;
      const textos = hasta - suyos.length * VERTICES.length;
      tramos.push({ vao, desde, cuantos: hasta - desde, corta, textos });
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(datos), gl.DYNAMIC_DRAW);
    gl.bindVertexArray(vao);
    let inicio = 0;
    for (const [sitio, cuantos] of REPARTO.entries()) {
      gl.enableVertexAttribArray(sitio);
      gl.vertexAttribPointer(sitio, cuantos, gl.FLOAT, false, POR_VERTICE * 4, inicio * 4);
      inicio += cuantos;
    }
    gl.bindVertexArray(null);
    this.impresos.set(nivel, { tramos, buffer, vao });
    return tramos;
  }

  private memoriaDe(vivo: Vivo, cual: number): number {
    let suyas = this.memorias.get(vivo);
    if (suyas === undefined) this.memorias.set(vivo, (suyas = []));
    // Si no caben más, dos textos comparten sitio y van con la misma tinta. Se leen igual, por el halo.
    return (suyas[cual] ??= this.siguiente++ % LADO_DE_LAS_TINTAS ** 2);
  }

  /** Las cuatro esquinas de un texto. `debajo` es su hueco en el rayado: algo mayor, sin salirse de la cara. */
  private cuadroDe({ vivo, letrero, tope }: Impresa, debajo: boolean, memoria: number): Cuadro {
    const { texto, cuerpo, tinta = 'tinta', letra = 'interfaz' } = letrero.impreso;
    const [x, y, ancho, medido] = this.imprimir(texto, letra);
    const medio = anchoDeLetra(texto, cuerpo) / cuerpo / 2;
    // El hueco se ajusta a las letras, que casi siempre ocupan menos que el sitio que se les guarda.
    const mitad = debajo ? Math.min(medio, medido / this.alto / 2) : medio;
    const [izquierda, derecha, abajo, arriba] = letrero.sobra ?? [0, 0, 0, 0];
    const asoma = HUECO / this.alto;
    const holgura = (sobra: number): number =>
      debajo ? limitar(sobra / cuerpo + medio - mitad, 0, HOLGURA_DE_LETRA) : asoma;
    const [origen, alLado, enfrente, encima] = letrero.esquinas;
    const borde = alCompleto(letrero.alcance).flatMap(([x, z]) => [x / (cuerpo * medio), (-2 * z) / cuerpo]);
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
    /** Hasta dónde llega el hueco si la letra crece: como mucho, al borde de la cara. */
    const limite = (lejos: number, sobra: number, mide: number): number =>
      letrero.sobra === undefined ? lejos * tope : Math.max(lejos, sobra / cuerpo + mide);
    const esquina = (a: number, b: number): readonly number[] => {
      const [s, t] = [a / medio / 2 + 0.5, b + 0.5];
      return [
        ...suma(origen, suma(por(resta(alLado, origen), s), por(resta(encima, origen), t))),
        (x + ancho * s) / LAMINA.ancho,
        (y + this.alto * (1 - t)) / LAMINA.alto,
        ...comunes,
        a,
        b,
        mitad,
        0.5,
        ...entero,
        memoria,
        tope,
        limite(Math.abs(a), a < 0 ? izquierda : derecha, medio),
        limite(Math.abs(b), b < 0 ? abajo : arriba, 0.5),
        ...borde,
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
    if (this.x + ancho + HUECO > LAMINA.ancho) {
      this.x = HUECO;
      this.y += alto + HUECO * 2;
    }
    if (this.y + alto + HUECO > LAMINA.alto || ancho + HUECO * 2 > LAMINA.ancho) {
      this.llena = true;
      return SIN_SITIO;
    }
    const { token, peso } = LETRAS[letra];
    const familia = getComputedStyle(document.documentElement).getPropertyValue(token) || 'sans-serif';
    const [w, h] = [ancho + HUECO * 2, alto + HUECO * 2];
    if (pincel !== null) {
      // Al subir lo escrito se copia el papel entero: solo es tan grande como el texto más largo que ha habido.
      if (pincel.canvas.width < w) pincel.canvas.width = w;
      if (pincel.canvas.height < h) pincel.canvas.height = h;
      pincel.font = `${String(peso)} ${String(alto * PARTE_DE_LETRA)}px ${familia}`;
    }
    const medido = Math.min(ancho, pincel?.measureText(texto).width ?? ancho);
    const sitio: Sitio = [this.x, this.y, ancho, medido];
    this.x += ancho + HUECO * 2;
    this.sitios.set(clave, sitio);
    if (pincel === null) return sitio;
    // En blanco sobre negro, lo claro que es un punto es la tinta que tiene.
    pincel.fillStyle = '#000';
    pincel.fillRect(0, 0, w, h);
    pincel.textAlign = 'center';
    pincel.textBaseline = 'alphabetic';
    pincel.fillStyle = '#fff';
    pincel.fillText(texto, HUECO + ancho / 2, HUECO + alto * (0.5 + LINEA_BASE), ancho);
    const { gl } = this;
    this.enSuSitio();
    const [desdeX, desdeY] = [sitio[0] - HUECO, sitio[1] - HUECO];
    gl.texSubImage2D(gl.TEXTURE_2D, 0, desdeX, desdeY, w, h, gl.RED, gl.UNSIGNED_BYTE, pincel.canvas);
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
