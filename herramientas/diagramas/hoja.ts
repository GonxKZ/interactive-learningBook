/**
 * Una hoja en la que se dibuja un diagrama: cajas, flechas, letreros y dibujos sueltos.
 *
 * Quien dibuja dice qué va y dónde. La hoja parte los textos, da a cada caja el alto que pide y, al cerrar, mira que
 * no haya nada mal: un texto que no cabe, dos cajas que se pisan, una flecha que cruza una caja o un letrero encima
 * de otra cosa. Si encuentra algo, se detiene y lo dice.
 */
import { ICONOS } from './iconos.ts';
import type { Icono } from './iconos.ts';
import type { Cara, Letra } from './letra.ts';
import type { Tinta, Volumen } from './tema.ts';

export interface Zona {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}

/** Un trozo de texto con su letra. En los textos, `código` va entre acentos graves y *cursiva* entre asteriscos. */
interface Trozo {
  readonly texto: string;
  readonly cara: Cara;
}
export type Renglon = readonly Trozo[];

/** Lo que se dibuja, con los colores por su nombre: el mismo diagrama sale en claro y en oscuro. */
export type Trazo =
  | {
      readonly clase: 'texto';
      readonly x: number;
      readonly y: number;
      readonly tamano: number;
      readonly tinta: Tinta;
      readonly ancla: 'start' | 'middle' | 'end';
      readonly renglon: Renglon;
    }
  | {
      readonly clase: 'rect';
      readonly zona: Zona;
      readonly radio: number;
      readonly relleno: Tinta | null;
      readonly borde: Tinta | null;
      readonly grosor: number;
      readonly rayas?: string;
      readonly opacidad?: number;
    }
  | {
      readonly clase: 'camino';
      readonly d: string;
      readonly relleno: Tinta | null;
      readonly borde: Tinta | null;
      readonly grosor: number;
      readonly rayas?: string;
      readonly opacidad?: number;
      readonly mover?: string;
    }
  /** Un sitio relleno con la trama de un volumen, la misma que lleva en el libro. */
  | { readonly clase: 'trama'; readonly d: string; readonly volumen: Volumen };

export type Lado = 'arriba' | 'abajo' | 'izquierda' | 'derecha';
/** Un punto del borde de una caja: el lado y a qué parte de él, de 0 a 1. */
export type Salida = readonly [caja: CajaPuesta, lado: Lado, parte?: number];

export interface CajaPuesta extends Zona {
  readonly nombre: string;
}

export interface DatosDeCaja {
  readonly titulo?: string;
  readonly texto?: string;
  /** Una ruta o una orden, abajo del todo, con letra de código. */
  readonly pie?: string;
  readonly icono?: Icono;
  /** Un número en la esquina, para seguir el orden o nombrarla desde el texto. */
  readonly numero?: number;
  /**
   * `papel` es la corriente; `acento` la destaca; `tinta` es la más fuerte; `fuera` es algo que no está aquí. También
   * puede llevar el color de un volumen.
   */
  readonly tono?: 'papel' | 'acento' | 'tinta' | 'fuera' | `v${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8}`;
  readonly centrada?: boolean;
  /** Lleva un dibujo dentro: su título va arriba y dentro puede haber letreros. */
  readonly lienzo?: boolean;
}

export interface Hoja {
  /** Una caja. Mide lo que pida su texto, y como poco `alto`. */
  readonly caja: (
    sitio: { x: number; y: number; ancho: number; alto?: number },
    datos: DatosDeCaja,
  ) => CajaPuesta;
  /** Varias cajas en fila, todas con el alto de la más alta. Con `anchos`, cada una el suyo. */
  readonly fila: (
    sitio: { x: number; y: number; ancho: number; hueco?: number; anchos?: readonly number[] },
    cajas: readonly DatosDeCaja[],
  ) => readonly CajaPuesta[];
  /** Un marco que rodea unas cajas y les da un nombre. Lo de dentro no cuenta como que lo pisa. */
  readonly marco: (zona: Zona, titulo: string, tono?: Tinta) => CajaPuesta;
  readonly flecha: (
    desde: Salida,
    hasta: Salida,
    datos?: { texto?: string; tinta?: Tinta; rayas?: boolean; doble?: boolean; codo?: number; lado?: Lado },
  ) => void;
  readonly texto: (
    sitio: { x: number; y: number; ancho?: number },
    texto: string,
    datos?: {
      tamano?: number;
      tinta?: Tinta;
      cara?: Cara;
      ancla?: 'start' | 'middle' | 'end';
      /** Los renglones para los que hay sitio, si no puede ocupar más. */
      renglones?: number;
    },
  ) => Zona;
  readonly icono: (sitio: { x: number; y: number; lado: number }, icono: Icono, tinta?: Tinta) => void;
  readonly trazo: (trazo: Trazo) => void;
  /** Lo que se ha dibujado y el alto que ocupa. Si algo está mal, lanza un error con todo lo que hay que arreglar. */
  readonly cerrar: () => { readonly trazos: readonly Trazo[]; readonly alto: number };
}

const TITULO = 17;
const CUERPO = 14.5;
const PIE = 14;
const DICHO = 13.5;
const ENTRE_LINEAS = 1.36;
const DENTRO = 14;
const ICONO = 24;
const HOLGURA = 0.5;
/** Lo que se separa de las cajas el letrero de una flecha. */
const APARTADO = 5;
/** Lo que queda en blanco debajo de lo último. */
const MARGEN = 38;

const seCruzan = (una: Zona, otra: Zona, margen = 0): boolean =>
  una.x < otra.x + otra.ancho - margen &&
  otra.x < una.x + una.ancho - margen &&
  una.y < otra.y + otra.alto - margen &&
  otra.y < una.y + una.alto - margen;
const contiene = (fuera: Zona, dentro: Zona): boolean =>
  dentro.x >= fuera.x - HOLGURA &&
  dentro.y >= fuera.y - HOLGURA &&
  dentro.x + dentro.ancho <= fuera.x + fuera.ancho + HOLGURA &&
  dentro.y + dentro.alto <= fuera.y + fuera.alto + HOLGURA;

type Punto = readonly [x: number, y: number];
const enElBorde = ([caja, lado, parte = 0.5]: Salida): Punto => {
  if (lado === 'arriba') return [caja.x + caja.ancho * parte, caja.y];
  if (lado === 'abajo') return [caja.x + caja.ancho * parte, caja.y + caja.alto];
  if (lado === 'izquierda') return [caja.x, caja.y + caja.alto * parte];
  return [caja.x + caja.ancho, caja.y + caja.alto * parte];
};
const vertical = (lado: Lado): boolean => lado === 'arriba' || lado === 'abajo';

/** Lo que se aparta una flecha que da la vuelta por fuera. */
const RODEO = 30;
/** Por dónde va una flecha: recta si puede, con un codo si sale por un lado y entra por otro, y si no con dos. */
export function recorrido(desde: Salida, hasta: Salida, codo = 0.5): readonly Punto[] {
  const [a, b] = [enElBorde(desde), enElBorde(hasta)];
  const [sale, entra] = [vertical(desde[1]), vertical(hasta[1])];
  if (desde[1] === hasta[1]) {
    // Sale y entra por el mismo lado: da la vuelta por fuera de las dos.
    const signo = desde[1] === 'arriba' || desde[1] === 'izquierda' ? -1 : 1;
    const cual = sale ? 1 : 0;
    const fuera = (signo < 0 ? Math.min(a[cual], b[cual]) : Math.max(a[cual], b[cual])) + signo * RODEO;
    return sale ? [a, [a[0], fuera], [b[0], fuera], b] : [a, [fuera, a[1]], [fuera, b[1]], b];
  }
  if (sale && entra) {
    if (Math.abs(a[0] - b[0]) < 1) return [a, [a[0], b[1]]];
    const y = a[1] + (b[1] - a[1]) * codo;
    return [a, [a[0], y], [b[0], y], b];
  }
  if (!sale && !entra) {
    if (Math.abs(a[1] - b[1]) < 1) return [a, [b[0], a[1]]];
    const x = a[0] + (b[0] - a[0]) * codo;
    return [a, [x, a[1]], [x, b[1]], b];
  }
  return [a, sale ? [a[0], b[1]] : [b[0], a[1]], b];
}

const RADIO = 9;
/** El mismo recorrido con las esquinas redondeadas. */
function redondeado(puntos: readonly Punto[]): string {
  const [primero] = puntos;
  if (primero === undefined) return '';
  const n = (numero: number): string => String(Math.round(numero * 100) / 100);
  const partes = [`M${n(primero[0])} ${n(primero[1])}`];
  puntos.slice(1).forEach((punto, i) => {
    const [antes, luego] = [puntos[i], puntos[i + 2]];
    if (antes === undefined) return;
    if (luego === undefined) {
      partes.push(`L${n(punto[0])} ${n(punto[1])}`);
      return;
    }
    const acercar = (otro: Punto): Punto => {
      const largo = Math.hypot(otro[0] - punto[0], otro[1] - punto[1]);
      const cuanto = Math.min(RADIO, largo / 2) / Math.max(largo, 1e-6);
      return [punto[0] + (otro[0] - punto[0]) * cuanto, punto[1] + (otro[1] - punto[1]) * cuanto];
    };
    const [entra, sale] = [acercar(antes), acercar(luego)];
    partes.push(`L${n(entra[0])} ${n(entra[1])}Q${n(punto[0])} ${n(punto[1])} ${n(sale[0])} ${n(sale[1])}`);
  });
  return partes.join('');
}

/** El triángulo de la punta, en el último punto y mirando hacia donde va el último trecho. */
function punta(puntos: readonly Punto[]): string {
  const [fin, antes] = [puntos.at(-1), puntos.at(-2)];
  if (fin === undefined || antes === undefined) return '';
  const angulo = Math.atan2(fin[1] - antes[1], fin[0] - antes[0]);
  const [coseno, seno] = [Math.cos(angulo), Math.sin(angulo)];
  const en = (x: number, y: number): string =>
    `${(fin[0] + x * coseno - y * seno).toFixed(2)} ${(fin[1] + x * seno + y * coseno).toFixed(2)}`;
  return `M${en(0, 0)}L${en(-9, -4.6)}L${en(-7.2, 0)}L${en(-9, 4.6)}Z`;
}

function trozosDe(texto: string, cara: Cara): readonly Trozo[] {
  return texto
    .split(/(`[^`]+`|\*[^*]+\*)/u)
    .filter((parte) => parte !== '')
    .map((parte): Trozo => {
      if (parte.startsWith('`')) return { texto: parte.slice(1, -1), cara: 'codigo' };
      if (parte.startsWith('*')) return { texto: parte.slice(1, -1), cara: 'cursiva' };
      return { texto: parte, cara };
    });
}

/** La letra de código es más ancha y más alta: a igual cuerpo parece mayor que la del texto. */
export const cuerpoDe = (cara: Cara, tamano: number): number => (cara === 'codigo' ? tamano * 0.9 : tamano);

export function abrirHoja(
  letra: Letra,
  { ancho, alto: pedido }: { readonly ancho: number; readonly alto?: number },
): Hoja {
  const trazos: Trazo[] = [];
  const cajas: CajaPuesta[] = [];
  const marcos: CajaPuesta[] = [];
  const lienzos = new Set<CajaPuesta>();
  const letreros: (Zona & { readonly de: string; readonly deFlecha: boolean })[] = [];
  const flechas: { readonly puntos: readonly Punto[]; readonly de: string; readonly a: string }[] = [];
  const mal: string[] = [];

  const anchoDe = (renglon: Renglon, tamano: number): number =>
    renglon.reduce(
      (suma, trozo) => suma + letra.ancho(trozo.texto, trozo.cara, cuerpoDe(trozo.cara, tamano)),
      0,
    );

  /** Parte un texto en renglones que caben en un ancho, sin dejar una palabra corta sola en el último. */
  const partir = (texto: string, cara: Cara, tamano: number, cabe: number): readonly Renglon[] => {
    const palabras = trozosDe(texto, cara).flatMap((trozo) =>
      trozo.texto.split(/(?<=\s)/u).map((palabra) => ({ texto: palabra, cara: trozo.cara })),
    );
    const enAncho = (tope: number): readonly Trozo[][] => {
      const renglones: Trozo[][] = [[]];
      for (const palabra of palabras) {
        const ultimo = renglones.at(-1) ?? [];
        const pegada = ultimo.length > 0 && !/\s$/u.test(ultimo.at(-1)?.texto ?? '');
        const probado = [...ultimo, { ...palabra, texto: palabra.texto.trimEnd() }];
        if (ultimo.length > 0 && !pegada && anchoDe(probado, tamano) > tope) renglones.push([palabra]);
        else ultimo.push(palabra);
      }
      return renglones;
    };
    const naturales = enAncho(cabe);
    const quedaCorto = (renglones: readonly Renglon[]): boolean => {
      const anchos = renglones.map((renglon) => anchoDe(renglon, tamano));
      return (anchos.at(-1) ?? 0) < Math.max(...anchos) * 0.55;
    };
    let tope = cabe;
    // Si el último renglón sale con una palabra suelta, se estrechan todos hasta que lleve alguna más.
    while (
      naturales.length > 1 &&
      tope > cabe * 0.7 &&
      quedaCorto(enAncho(tope)) &&
      enAncho(tope - 4).length === naturales.length
    )
      tope -= 4;
    return enAncho(tope).map((renglon) => {
      const limpio = renglon.map((trozo, i) =>
        i === renglon.length - 1 ? { ...trozo, texto: trozo.texto.trimEnd() } : trozo,
      );
      if (anchoDe(limpio, tamano) > cabe + HOLGURA)
        mal.push(`«${limpio.map((trozo) => trozo.texto).join('')}» no cabe en ${Math.round(cabe)}`);
      return limpio;
    });
  };

  /** Escribe unos renglones desde arriba y dice lo que ocupan. */
  const escribir = (
    renglones: readonly Renglon[],
    {
      x,
      y,
      tamano,
      tinta,
      ancla,
    }: { x: number; y: number; tamano: number; tinta: Tinta; ancla: 'start' | 'middle' | 'end' },
  ): Zona => {
    const paso = tamano * ENTRE_LINEAS;
    renglones.forEach((renglon, i) => {
      trazos.push({ clase: 'texto', x, y: y + paso * i + tamano * 1.02, tamano, tinta, ancla, renglon });
    });
    const largo = Math.max(0, ...renglones.map((renglon) => anchoDe(renglon, tamano)));
    const desde = ancla === 'start' ? x : ancla === 'middle' ? x - largo / 2 : x - largo;
    return { x: desde, y, ancho: largo, alto: paso * renglones.length };
  };

  const partesDe = (datos: DatosDeCaja, anchoDeCaja: number) => {
    const conIcono = datos.icono !== undefined && datos.centrada !== true;
    const util = anchoDeCaja - 2 * DENTRO;
    const delTitulo = conIcono ? util - ICONO - 9 : util;
    const titulo = datos.titulo === undefined ? [] : partir(datos.titulo, 'firme', TITULO, delTitulo);
    const cuerpo = datos.texto === undefined ? [] : partir(datos.texto, 'texto', CUERPO, util);
    const pie = datos.pie === undefined ? [] : partir(datos.pie, 'codigo', PIE, util);
    const altoDelTitulo = Math.max(titulo.length * TITULO * ENTRE_LINEAS, conIcono ? ICONO : 0);
    const iconoEncima = datos.centrada === true && datos.icono !== undefined ? ICONO + 6 : 0;
    const altos = [altoDelTitulo, cuerpo.length * CUERPO * ENTRE_LINEAS, pie.length * PIE * ENTRE_LINEAS];
    const huecos = altos.filter((uno) => uno > 0).length - 1;
    return {
      ...{ titulo, cuerpo, pie, altoDelTitulo, iconoEncima, conIcono },
      alto:
        2 * DENTRO + iconoEncima + altos.reduce((suma, uno) => suma + uno, 0) + Math.max(0, huecos) * 5 - 3,
    };
  };

  const dibujarIcono = (icono: Icono, x: number, y: number, lado: number, tinta: Tinta): void => {
    const escala = lado / 24;
    trazos.push({
      ...{ clase: 'camino', d: ICONOS[icono], relleno: null, borde: tinta, grosor: 1.5 / Math.sqrt(escala) },
      mover: `translate(${x} ${y}) scale(${Math.round(escala * 1000) / 1000})`,
    });
  };

  const caja: Hoja['caja'] = ({ x, y, ancho: suAncho, alto: suAlto = 0 }, datos) => {
    const partes = partesDe(datos, suAncho);
    const zona = { x, y, ancho: suAncho, alto: Math.ceil(Math.max(suAlto, partes.alto)) };
    const nombre = datos.titulo ?? datos.texto ?? datos.pie ?? 'una caja';
    const puesta = { ...zona, nombre };
    cajas.push(puesta);
    if (datos.lienzo === true) lienzos.add(puesta);
    const tono = datos.tono ?? 'papel';
    const delVolumen = tono.startsWith('v') ? VOLUMENES_POR_TONO.get(tono) : undefined;
    const oscura = tono === 'tinta';
    const tintaDelTitulo: Tinta = oscura ? 'sobre' : (delVolumen?.firme ?? 'tinta');
    if (tono !== 'fuera')
      trazos.push({
        ...{
          clase: 'rect',
          zona: { ...zona, y: zona.y + 2.5 },
          radio: 7,
          relleno: 'sombra',
          borde: null,
          grosor: 0,
        },
        opacidad: 0.12,
      });
    trazos.push({
      ...{ clase: 'rect', zona, radio: 7, grosor: 1.25 },
      relleno:
        delVolumen?.suave ??
        (tono === 'acento' ? 'suave' : oscura ? 'acento' : tono === 'fuera' ? null : 'elevado'),
      borde: delVolumen?.firme ?? (tono === 'acento' || oscura ? 'acento' : 'firme'),
      ...(tono === 'fuera' && { rayas: '5 4' }),
    });
    const alMedio = datos.centrada === true;
    const xDelTexto = alMedio ? x + suAncho / 2 : x + DENTRO;
    // Si le dan más alto del que pide, lo de dentro se queda arriba. Un título solo va en el medio.
    const soloTitulo = partes.cuerpo.length === 0 && partes.pie.length === 0 && datos.lienzo !== true;
    const enElMedio = alMedio || soloTitulo;
    let bajo = y + DENTRO - 1.5 + (enElMedio ? (zona.alto - partes.alto) / 2 : 0);
    if (partes.iconoEncima > 0 && datos.icono !== undefined) {
      dibujarIcono(datos.icono, x + (suAncho - ICONO) / 2, bajo, ICONO, tintaDelTitulo);
      bajo += partes.iconoEncima;
    }
    if (partes.conIcono && datos.icono !== undefined)
      dibujarIcono(datos.icono, x + DENTRO - 2, bajo - 1, ICONO, tintaDelTitulo);
    if (partes.titulo.length > 0) {
      const alto = partes.titulo.length * TITULO * ENTRE_LINEAS;
      const sitio = {
        x: partes.conIcono ? xDelTexto + ICONO + 7 : xDelTexto,
        y: bajo + (partes.altoDelTitulo - alto) / 2,
      };
      escribir(partes.titulo, {
        ...sitio,
        tamano: TITULO,
        tinta: tintaDelTitulo,
        ancla: alMedio ? 'middle' : 'start',
      });
      bajo += partes.altoDelTitulo + 5;
    }
    if (partes.cuerpo.length > 0) {
      const tinta: Tinta = oscura ? 'sobre' : 'tinta';
      escribir(partes.cuerpo, {
        x: xDelTexto,
        y: bajo,
        tamano: CUERPO,
        tinta,
        ancla: alMedio ? 'middle' : 'start',
      });
    }
    if (partes.pie.length > 0) {
      const alto = partes.pie.length * PIE * ENTRE_LINEAS;
      const sitio = { x: xDelTexto, y: y + zona.alto - DENTRO + 2 - alto };
      escribir(partes.pie, {
        ...sitio,
        tamano: PIE,
        tinta: oscura ? 'sobre' : 'secundaria',
        ancla: alMedio ? 'middle' : 'start',
      });
    }
    if (datos.numero !== undefined) {
      const centro = { x: x + 1, y: y + 1 };
      trazos.push({
        ...{ clase: 'rect', radio: 11, relleno: 'acento', borde: 'papel', grosor: 2 },
        zona: { x: centro.x - 11, y: centro.y - 11, ancho: 22, alto: 22 },
      });
      const renglon = [{ texto: String(datos.numero), cara: 'firme' as const }];
      trazos.push({
        clase: 'texto',
        x: centro.x,
        y: centro.y + 4.6,
        tamano: 13,
        tinta: 'sobre',
        ancla: 'middle',
        renglon,
      });
    }
    return puesta;
  };

  const texto: Hoja['texto'] = (
    { x, y, ancho: cabe = ancho },
    dicho,
    { tamano = CUERPO, tinta = 'tinta', cara = 'texto', ancla = 'start', renglones: hay = Infinity } = {},
  ) => {
    const renglones = partir(dicho, cara, tamano, cabe);
    if (renglones.length > hay) mal.push(`«${dicho}» pide ${renglones.length} renglones y tiene ${hay}`);
    const zona = escribir(renglones, { x, y, tamano, tinta, ancla });
    letreros.push({ ...zona, de: dicho, deFlecha: false });
    return zona;
  };

  return {
    caja,
    fila: ({ x, y, ancho: total, hueco = 20, anchos }, datos) => {
      const igual = (total - hueco * (datos.length - 1)) / datos.length;
      const suyos = datos.map((_, i) => anchos?.[i] ?? igual);
      const altoComun = Math.max(...datos.map((uno, i) => partesDe(uno, suyos[i] ?? igual).alto));
      let donde = x;
      return datos.map((uno, i) => {
        const suAncho = suyos[i] ?? igual;
        const puesta = caja({ x: donde, y, ancho: suAncho, alto: Math.ceil(altoComun) }, uno);
        donde += suAncho + hueco;
        return puesta;
      });
    },
    marco: (zona, titulo, tono = 'firme') => {
      const puesto = { ...zona, nombre: titulo };
      marcos.push(puesto);
      trazos.push({ clase: 'rect', zona, radio: 10, relleno: 'hundido', borde: 'linea', grosor: 1.25 });
      const renglones = partir(titulo, 'cursiva', 15, zona.ancho - 24);
      escribir(renglones, {
        x: zona.x + 14,
        y: zona.y + 9,
        tamano: 15,
        tinta: tono === 'firme' ? 'secundaria' : tono,
        ancla: 'start',
      });
      return puesto;
    },
    flecha: (
      desde,
      hasta,
      { texto: dicho, tinta = 'secundaria', rayas = false, doble = false, codo, lado } = {},
    ) => {
      const puntos = recorrido(desde, hasta, codo);
      flechas.push({ puntos, de: desde[0].nombre, a: hasta[0].nombre });
      trazos.push({
        ...{ clase: 'camino', d: redondeado(puntos), relleno: null, borde: tinta, grosor: 1.6 },
        ...(rayas && { rayas: '5 4' }),
      });
      trazos.push({ clase: 'camino', d: punta(puntos), relleno: tinta, borde: null, grosor: 0 });
      if (doble)
        trazos.push({
          clase: 'camino',
          d: punta(puntos.toReversed()),
          relleno: tinta,
          borde: null,
          grosor: 0,
        });
      if (dicho === undefined) return;
      // El letrero va junto al trecho más largo: encima si es horizontal, a su derecha si baja.
      const trechos = puntos.slice(1).map((fin, i) => ({ inicio: puntos[i] ?? fin, fin }));
      const [largo] = trechos.toSorted((una, otra) => medida(otra) - medida(una));
      if (largo === undefined) return;
      const medio: Punto = [(largo.inicio[0] + largo.fin[0]) / 2, (largo.inicio[1] + largo.fin[1]) / 2];
      const tumbado = Math.abs(largo.inicio[1] - largo.fin[1]) < 1;
      const donde = lado ?? (tumbado ? 'arriba' : 'derecha');
      const renglones = dicho.split('\n').map((linea) => trozosDe(linea, 'cursiva'));
      const altoDicho = renglones.length * DICHO * ENTRE_LINEAS;
      const sitio =
        donde === 'arriba'
          ? { x: medio[0], y: medio[1] - altoDicho - 4, ancla: 'middle' as const }
          : donde === 'abajo'
            ? { x: medio[0], y: medio[1] + 5, ancla: 'middle' as const }
            : donde === 'derecha'
              ? { x: medio[0] + 8, y: medio[1] - altoDicho / 2, ancla: 'start' as const }
              : { x: medio[0] - 8, y: medio[1] - altoDicho / 2, ancla: 'end' as const };
      letreros.push({
        ...escribir(renglones, { ...sitio, tamano: DICHO, tinta: 'secundaria' }),
        de: dicho,
        deFlecha: true,
      });
    },
    texto,
    icono: ({ x, y, lado }, icono, tinta = 'tinta') => {
      dibujarIcono(icono, x, y, lado, tinta);
    },
    trazo: (trazo) => {
      trazos.push(trazo);
    },
    cerrar: () => {
      const loMasBajo = Math.max(0, ...[...cajas, ...marcos, ...letreros].map((una) => una.y + una.alto));
      const alto = Math.ceil(pedido ?? loMasBajo + MARGEN);
      const hoja = { x: 0, y: 0, ancho, alto };
      for (const una of [...cajas, ...marcos])
        if (!contiene(hoja, una)) mal.push(`«${una.nombre}» se sale de la hoja`);
      for (const uno of letreros)
        if (!contiene(hoja, uno)) mal.push(`El letrero «${uno.de}» se sale de la hoja`);
      cajas.forEach((una, i) => {
        for (const otra of cajas.slice(i + 1))
          if (seCruzan(una, otra)) mal.push(`«${una.nombre}» y «${otra.nombre}» se pisan`);
        for (const marco of marcos)
          if (seCruzan(una, marco) && !contiene(marco, una))
            mal.push(`«${una.nombre}» queda a medias en «${marco.nombre}»`);
      });
      letreros.forEach((uno, i) => {
        for (const una of cajas) {
          if (lienzos.has(una) && contiene(una, uno)) continue;
          if (seCruzan(uno, una, 1)) mal.push(`El letrero «${uno.de}» pisa «${una.nombre}»`);
          else if (uno.deFlecha && seCruzan(uno, una, -APARTADO))
            mal.push(`El letrero «${uno.de}» va pegado a «${una.nombre}»`);
        }
        for (const otro of letreros.slice(i + 1))
          if (seCruzan(uno, otro, 1)) mal.push(`Los letreros «${uno.de}» y «${otro.de}» se pisan`);
        for (const { puntos, de, a } of flechas)
          if (trechosDe(puntos).some((trecho) => seCruzan(uno, trecho, 1)))
            mal.push(`El letrero «${uno.de}» pisa la flecha de «${de}» a «${a}»`);
      });
      for (const { puntos, de, a } of flechas)
        for (const una of cajas) {
          const dentro = { x: una.x + 2, y: una.y + 2, ancho: una.ancho - 4, alto: una.alto - 4 };
          if (trechosDe(puntos).some((trecho) => seCruzan(dentro, trecho)))
            mal.push(`La flecha de «${de}» a «${a}» cruza «${una.nombre}»`);
        }
      if (mal.length > 0) throw new Error([...new Set(mal)].join('\n'));
      return { trazos, alto };
    },
  };
}

const medida = ({ inicio, fin }: { readonly inicio: Punto; readonly fin: Punto }): number =>
  Math.hypot(fin[0] - inicio[0], fin[1] - inicio[1]);
/** Cada trecho de una flecha como una zona muy fina, para ver con qué se cruza. */
const trechosDe = (puntos: readonly Punto[]): readonly Zona[] =>
  puntos.slice(1).map((fin, i) => {
    const inicio = puntos[i] ?? fin;
    const [x, y] = [Math.min(inicio[0], fin[0]), Math.min(inicio[1], fin[1])];
    return {
      x: x - 0.8,
      y: y - 0.8,
      ancho: Math.abs(fin[0] - inicio[0]) + 1.6,
      alto: Math.abs(fin[1] - inicio[1]) + 1.6,
    };
  });

const VOLUMENES_POR_TONO: ReadonlyMap<string, { readonly firme: Tinta; readonly suave: Tinta }> = new Map([
  ['v1', { firme: 'v1', suave: 'v1suave' }],
  ['v2', { firme: 'v2', suave: 'v2suave' }],
  ['v3', { firme: 'v3', suave: 'v3suave' }],
  ['v4', { firme: 'v4', suave: 'v4suave' }],
  ['v5', { firme: 'v5', suave: 'v5suave' }],
  ['v6', { firme: 'v6', suave: 'v6suave' }],
  ['v7', { firme: 'v7', suave: 'v7suave' }],
  ['v8', { firme: 'v8', suave: 'v8suave' }],
]);
