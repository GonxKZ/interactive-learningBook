/**
 * La mesa en cualquier momento, también entre dos instantes. Es una función del tiempo: no guarda nada, así
 * que arrastrar el cabezal hacia delante y hacia atrás pasa por los mismos fotogramas, como en una mesa de
 * montaje, y se puede soltar en mitad de un vuelo.
 *
 * Una línea hace varias cosas y se ven por orden: primero se va lo que termina, luego cambia lo que ya
 * estaba, luego llega lo que nace y por último se escribe en lo que ha nacido.
 */
import { duracion, evaluar, RESORTES } from '#dominio/fisica/resorte.ts';
import type { Resorte } from '#dominio/fisica/resorte.ts';
import type { Cambios, Escritura, Historia } from './cambios.ts';
import type { Disposicion, Escena, Hilo, Hoja, Letrero } from './escena.ts';
import type { Fuente } from './expresiones.ts';
import { destinoDe } from './memoria.ts';
import type { Memoria } from './memoria.ts';

// — Las fases de un paso ———————————————————————————————————————————————————————————

/** Un tramo del paso, de 0 a 1. */
export type Tramo = readonly [desde: number, hasta: number];

export interface Partitura {
  /** Milisegundos que dura el paso a velocidad normal. */
  readonly duracion: number;
  /** Lo que termina se va, y lo que devuelve se queda en el aire. */
  readonly irse: Tramo;
  /** Cambia lo que ya existía. */
  readonly cambiar: Tramo;
  /** Llegan hojas nuevas. */
  readonly llegar: Tramo;
  /** Se escribe en lo que acaba de llegar. */
  readonly estrenar: Tramo;
  /** Lo demás se recoloca: a la vez que se va lo que sobra o que llega lo nuevo. */
  readonly colocar: Tramo;
}

/** Milisegundos de cada fase, si tiene algo que hacer. */
const TIEMPOS = { irse: 620, cambiar: 760, llegar: 680, estrenar: 760, nada: 380 } as const;
/** Cada fase empieza cuando a la anterior le queda esta parte: el movimiento no se para entre dos. */
const SOLAPE = 0.3;

export function partituraDe(cambios: Cambios, nuevos: ReadonlySet<string>, estrena: boolean): Partitura {
  const hay = {
    irse: cambios.marcosIdos.length > 0,
    cambiar:
      cambios.escrituras.length > 0 ||
      cambios.bloquesLiberados.length > 0 ||
      cambios.enLibres.length > 0 ||
      cambios.impresion !== null,
    llegar: nuevos.size > 0,
    estrenar: estrena,
  };
  let reloj = 0;
  const tramos = new Map<string, Tramo>();
  for (const fase of ['irse', 'cambiar', 'llegar', 'estrenar'] as const) {
    if (!hay[fase]) continue;
    const desde = reloj === 0 ? 0 : reloj - TIEMPOS[fase] * SOLAPE;
    reloj = desde + TIEMPOS[fase];
    tramos.set(fase, [desde, reloj]);
  }
  const total = Math.max(reloj, TIEMPOS.nada);
  const tramo = (fase: string): Tramo => {
    const [desde, hasta] = tramos.get(fase) ?? [0, total];
    return [desde / total, hasta / total];
  };
  return {
    duracion: total,
    irse: tramo('irse'),
    cambiar: tramo('cambiar'),
    llegar: tramo('llegar'),
    estrenar: tramo('estrenar'),
    colocar: tramo(hay.irse ? 'irse' : hay.llegar ? 'llegar' : 'cambiar'),
  };
}

/** Cuánto se ha recorrido de un tramo, de 0 a 1. */
export function avance(p: number, [desde, hasta]: Tramo): number {
  return Math.min(1, Math.max(0, (p - desde) / (hasta - desde)));
}

/** El recorrido de un resorte, de 0 a 1, como función de la parte del tiempo que ha pasado. */
function conResorte(resorte: Resorte): (p: number) => number {
  const salida = { distancia: 1, velocidad: 0 };
  const segundos = duracion(resorte, salida, 0.002);
  return (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - evaluar(resorte, salida, p * segundos).distancia);
}

export const colocarse = conResorte(RESORTES.desplazamiento);
export const caer = conResorte(RESORTES.inercia);
/** Arranca y frena sin prisa: un valor que lleva algo de un sitio a otro. */
export const viajar = (p: number): number => p * p * p * (p * (p * 6 - 15) + 10);

const entre = (a: number, b: number, p: number): number => a + (b - a) * p;

// — Lo que se ve ———————————————————————————————————————————————————————————————————

/** Dónde está una hoja y cómo está girada. En las unidades de la escena; la altura, en cuartos de rem. */
export interface Postura {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
  /** Altura sobre la mesa. */
  readonly z: number;
  /** Grados. */
  readonly cabecea: number;
  readonly ladea: number;
  readonly opacidad: number;
}

export interface HojaEnEscena {
  readonly id: string;
  readonly postura: Postura;
  /** Lo que tiene impreso antes y después; una de las dos puede faltar. */
  readonly antes: Hoja | null;
  readonly despues: Hoja | null;
  /** De 0 a 1, cuánto se ve ya lo de después. */
  readonly tinta: number;
  /** Lo que sobresale el canto de la hoja por debajo. */
  readonly grueso: number;
}

/** Un hilo en el espacio: cuatro puntos de una curva y lo que corre pegado a la casilla. */
export interface HiloEnEscena {
  readonly id: string;
  /** Doce números: x, y, z de cada punto. */
  readonly curva: readonly number[];
  readonly riel: number;
  readonly arranque: number;
  readonly sale: Hilo['sale'];
  /** De 0 a 1, cuánto hay tendido desde el puntero. */
  readonly tendido: number;
  readonly opacidad: number;
  readonly suelto: boolean;
  readonly cerca: boolean;
  readonly entra: Hilo['entra'];
}

/** Desde dónde o hasta dónde viaja un valor. */
export type Lugar =
  | { readonly clase: 'casilla'; readonly id: string; readonly byte: number }
  /** Un trozo de la línea que se ejecuta. */
  | { readonly clase: 'codigo'; readonly desde: number; readonly hasta: number }
  | { readonly clase: 'hoja'; readonly id: string }
  /** Una posición en lo último que se ha escrito en la salida. */
  | { readonly clase: 'salida'; readonly lugar: number };

export interface Viajero {
  readonly id: string;
  readonly texto: string;
  readonly de: Lugar;
  readonly a: Lugar;
  /** De 0 a 1. */
  readonly recorrido: number;
}

export interface Fotograma {
  /** El instante en que está o el que se deja atrás. */
  readonly indice: number;
  readonly parte: number;
  readonly hojas: readonly HojaEnEscena[];
  readonly hilos: readonly HiloEnEscena[];
  readonly viajeros: readonly Viajero[];
  /** Datos que se están leyendo para calcular algo: el índice, el puntero que se sigue. */
  readonly consultados: ReadonlySet<string>;
  readonly partitura: Partitura | null;
  /** Los nombres de las zonas y la altura a la que van: si se cierra lo de encima, suben con ello. */
  readonly letreros: readonly { readonly letrero: Letrero; readonly y: number }[];
}

/** Altura entre dos hojas seguidas, y la de la pila más alta: con muchas llamadas, cada hoja es más fina. */
const PASO = 3.2;
const PILA_MAS_ALTA = 30;
/** Desde dónde cae una hoja nueva y hasta dónde se levanta la que se va. */
const CAIDA = { z: 62, y: -14, cabecea: -34, ladea: 5 } as const;
const VUELO = { z: 54, y: -20, cabecea: 26, ladea: -6 } as const;

interface Paso {
  readonly antes: Escena;
  readonly despues: Escena;
  readonly cambios: Cambios;
  readonly partitura: Partitura;
  readonly porId: ReadonlyMap<string, Escritura>;
  /** Hojas que nacen en este paso. */
  readonly nuevas: ReadonlySet<string>;
  readonly viajes: readonly (Omit<Viajero, 'recorrido'> & { readonly tramo: Tramo })[];
  readonly consultados: ReadonlySet<string>;
  readonly pasoAntes: number;
  readonly pasoDespues: number;
}

function pasoDe({ hojas }: Escena): number {
  const niveles = Math.max(1, ...[...hojas.values()].map(({ nivel }) => nivel));
  return Math.min(PASO, PILA_MAS_ALTA / niveles);
}

function enReposo(hoja: Hoja, paso: number): Postura {
  const { x, y, ancho, alto } = hoja.caja;
  return { x, y, ancho, alto, z: hoja.nivel * paso, cabecea: 0, ladea: 0, opacidad: 1 };
}

function mezclar(a: Postura, b: Postura, p: number): Postura {
  return {
    x: entre(a.x, b.x, p),
    y: entre(a.y, b.y, p),
    ancho: entre(a.ancho, b.ancho, p),
    alto: entre(a.alto, b.alto, p),
    z: entre(a.z, b.z, p),
    cabecea: entre(a.cabecea, b.cabecea, p),
    ladea: entre(a.ladea, b.ladea, p),
    opacidad: entre(a.opacidad, b.opacidad, p),
  };
}

const ARCO = { minimo: 3, porAltura: 0.16, maximo: 15 } as const;

const enComun = ({ id, riel, arranque, sale, entra, suelto, cerca }: Hilo) =>
  ({ id, riel, arranque, sale, entra, suelto, cerca }) as const;

/** La curva de un hilo en reposo, atado a sus dos hojas. */
function curvaDe(hilo: Hilo, { hojas }: Escena, paso: number): readonly number[] {
  const { desde, hasta, sale, entra, holgura } = hilo;
  const z0 = (hojas.get(hilo.deHoja)?.nivel ?? 0) * paso;
  const z1 = (hojas.get(hilo.aHoja)?.nivel ?? 0) * paso;
  const largo = Math.hypot(hasta.y - desde.y, 2);
  const arco = Math.min(ARCO.maximo, ARCO.minimo + largo * ARCO.porAltura);
  const signo = (lado: Hilo['sale']): number => (lado === 'derecha' ? 1 : -1);
  // Una curva de Bézier se queda en las tres cuartas partes de lo que se apartan sus dos mandos.
  const vuelta = sale === entra ? holgura / 0.75 : Math.abs(hasta.x - desde.x) * 0.55;
  return [
    ...[desde.x, desde.y, z0],
    ...[desde.x + signo(sale) * vuelta, desde.y, z0 + arco],
    ...[hasta.x + signo(entra) * vuelta, hasta.y, z1 + arco],
    ...[hasta.x, hasta.y, z1],
  ];
}

function textoDe(memoria: Memoria, id: string): string {
  const destino = destinoDe(memoria, id);
  const dato = destino === null ? undefined : memoria.fichas.get(destino.id)?.dato;
  if (dato === undefined) return '';
  if (destino?.id === id) return dato.valor;
  const codigo = Number.parseInt(dato.representacion?.slice((destino?.byte ?? 0) * 2).slice(0, 2) ?? '', 16);
  return caracterDe(codigo);
}

/** Cómo se enseña un byte de un texto. Lo que no se puede dibujar va escrito como en C. */
export function caracterDe(codigo: number): string {
  if (Number.isNaN(codigo)) return '';
  if (codigo === 0) return '\\0';
  if (codigo === 10) return '\\n';
  if (codigo === 9) return '\\t';
  return codigo >= 32 && codigo < 127 ? String.fromCodePoint(codigo) : '·';
}

function lugarDeFuente(
  fuente: Fuente,
  memoria: Memoria,
  instante: { readonly devuelto?: { readonly marco: string } },
): Lugar | null {
  if (fuente.clase === 'literal') return { clase: 'codigo', desde: fuente.desde, hasta: fuente.hasta };
  if (fuente.clase === 'devuelto') {
    return instante.devuelto === undefined
      ? null
      : { clase: 'hoja', id: `${instante.devuelto.marco}~devuelto` };
  }
  const destino = destinoDe(memoria, fuente.id);
  return destino === null ? null : { clase: 'casilla', id: destino.id, byte: destino.byte };
}

/** La película de una ejecución en una mesa. */
export class Pelicula {
  readonly disposicion: Disposicion;
  readonly historia: Historia;
  readonly #pasos = new Map<number, Paso>();

  constructor(historia: Historia, disposicion: Disposicion) {
    this.historia = historia;
    this.disposicion = disposicion;
  }

  get ultimo(): number {
    return this.historia.instantes.length - 1;
  }

  duracionDe(indice: number): number {
    return indice < this.ultimo ? this.#paso(indice).partitura.duracion : TIEMPOS.nada;
  }

  fotograma(tiempo: number): Fotograma {
    const t = Math.min(this.ultimo, Math.max(0, tiempo));
    const indice = Math.min(Math.floor(t), Math.max(0, this.ultimo - (t < this.ultimo ? 1 : 0)));
    const parte = t - indice;
    return parte === 0 ? this.#quieto(indice) : this.#enMarcha(indice, parte);
  }

  #quieto(indice: number): Fotograma {
    const escena = this.disposicion.escena(indice);
    const paso = pasoDe(escena);
    return {
      indice,
      parte: 0,
      hojas: [...escena.hojas.values()].map((hoja) => ({
        id: hoja.id,
        postura: enReposo(hoja, paso),
        antes: null,
        despues: hoja,
        tinta: 1,
        grueso: hoja.nivel === 0 ? 0 : paso,
      })),
      hilos: [...escena.hilos.values()].map((hilo) => ({
        ...enComun(hilo),
        curva: curvaDe(hilo, escena, paso),
        tendido: 1,
        opacidad: 1,
      })),
      viajeros: [],
      consultados: new Set(),
      partitura: null,
      letreros: escena.letreros.map((letrero) => ({ letrero, y: letrero.caja.y })),
    };
  }

  #paso(indice: number): Paso {
    let paso = this.#pasos.get(indice);
    if (paso === undefined) {
      paso = this.#preparar(indice);
      this.#pasos.set(indice, paso);
    }
    return paso;
  }

  #preparar(indice: number): Paso {
    const antes = this.disposicion.escena(indice);
    const despues = this.disposicion.escena(indice + 1);
    const cambios = this.historia.cambios(indice);
    const nuevas = new Set([...cambios.marcosNuevos, ...cambios.bloquesNuevos]);
    const memorias = [this.historia.memoria(indice), this.historia.memoria(indice + 1)] as const;
    const duenyo = (id: string): string => memorias[1].fichas.get(id)?.contenedor.id ?? '';
    const alFinal = ({ id, origen }: Escritura): boolean =>
      nuevas.has(duenyo(id)) || origen.clase === 'reserva';
    const partitura = partituraDe(cambios, nuevas, cambios.escrituras.some(alFinal));

    const viajes: (Omit<Viajero, 'recorrido'> & { readonly tramo: Tramo })[] = [];
    const consultados = new Set<string>();
    const [previa, posterior] = memorias;
    const mandar = (fuente: Fuente, a: Lugar, tramo: Tramo, id: string): void => {
      if (fuente.clase === 'dato' && fuente.camino) {
        consultados.add(fuente.id);
        return;
      }
      const de = lugarDeFuente(fuente, previa, previa.instante);
      const texto =
        fuente.clase === 'literal'
          ? fuente.texto
          : fuente.clase === 'devuelto'
            ? (previa.instante.devuelto?.valor ?? '')
            : textoDe(previa, fuente.id) || textoDe(posterior, fuente.id);
      // Una dirección no viaja: lo que se mueve es el cabo de su hilo.
      if (de !== null && texto !== '' && !texto.startsWith('‹')) viajes.push({ id, texto, de, a, tramo });
    };
    for (const escritura of cambios.escrituras) {
      const { id, origen, bytes } = escritura;
      if (origen.clase !== 'fuentes') continue;
      const tramo = alFinal(escritura) ? partitura.estrenar : partitura.cambiar;
      const a: Lugar = { clase: 'casilla', id, byte: bytes.length === 1 ? (bytes[0] ?? 0) : 0 };
      origen.fuentes.forEach((fuente, i) => {
        const deSiMismo = fuente.clase === 'dato' && fuente.id === id;
        if (!deSiMismo) mandar(fuente, a, tramo, `${id}<${i}`);
      });
    }
    const { devuelto } = posterior.instante;
    if (devuelto !== undefined) {
      cambios.devuelto.forEach((fuente, i) => {
        mandar(fuente, { clase: 'hoja', id: `${devuelto.marco}~devuelto` }, partitura.irse, `devuelto<${i}`);
      });
    }
    // En un bloque libre no hay casillas: lo escrito cae en la hoja, y ahí se pierde de vista.
    cambios.enLibres.forEach(({ bloque, fuentes }, i) => {
      fuentes.forEach((fuente, j) => {
        mandar(fuente, { clase: 'hoja', id: bloque }, partitura.cambiar, `libre<${i}.${j}`);
      });
    });
    cambios.impresion?.datos.forEach(({ fuentes, lugar }, i) => {
      fuentes.forEach((fuente, j) => {
        mandar(fuente, { clase: 'salida', lugar }, partitura.cambiar, `salida<${i}.${j}`);
      });
    });

    return {
      antes,
      despues,
      cambios,
      partitura,
      nuevas,
      viajes,
      consultados,
      porId: new Map(cambios.escrituras.map((escritura) => [escritura.id, escritura])),
      pasoAntes: pasoDe(antes),
      pasoDespues: pasoDe(despues),
    };
  }

  #enMarcha(indice: number, p: number): Fotograma {
    const paso = this.#paso(indice);
    const { partitura, antes, despues } = paso;
    const colocadas = colocarse(avance(p, partitura.colocar));
    return {
      indice,
      parte: p,
      hojas: this.#hojas(paso, p),
      hilos: this.#hilos(paso, p),
      viajeros: paso.viajes.map(({ tramo, ...viaje }) => ({ ...viaje, recorrido: avance(p, tramo) })),
      consultados: p < partitura.cambiar[1] ? paso.consultados : new Set(),
      partitura,
      letreros: despues.letreros.map((letrero) => {
        const previo = antes.letreros.find(({ id }) => id === letrero.id) ?? letrero;
        return { letrero, y: entre(previo.caja.y, letrero.caja.y, colocadas) };
      }),
    };
  }

  #hojas(paso: Paso, p: number): readonly HojaEnEscena[] {
    const { antes, despues, partitura, nuevas, pasoAntes, pasoDespues } = paso;
    const colocadas = colocarse(avance(p, partitura.colocar));
    const lista: HojaEnEscena[] = [];
    for (const hoja of despues.hojas.values()) {
      const previa = antes.hojas.get(hoja.id);
      const final = enReposo(hoja, pasoDespues);
      const grueso = hoja.nivel === 0 ? 0 : pasoDespues;
      if (previa !== undefined) {
        const tramo = this.#tramoDeTinta(paso, hoja.id);
        const postura = mezclar(enReposo(previa, pasoAntes), final, colocadas);
        const tinta = viajar(avance(p, [entre(tramo[0], tramo[1], 0.72), tramo[1]]));
        lista.push({ id: hoja.id, postura, antes: previa, despues: hoja, tinta, grueso });
        continue;
      }
      const devuelto = hoja.que.clase === 'devuelto';
      const q = avance(
        p,
        devuelto ? partitura.irse : nuevas.has(hoja.id) ? partitura.llegar : partitura.colocar,
      );
      const llegada = caer(q);
      const bloque = hoja.que.clase === 'bloque';
      const postura: Postura = {
        ...final,
        y: final.y + (bloque || devuelto ? 0 : CAIDA.y * (1 - llegada)),
        // Un trozo del montón ya estaba en la mesa: se recorta y sube. Una llamada cae desde arriba.
        z: bloque ? final.z * llegada : final.z + CAIDA.z * (1 - llegada) * (devuelto ? 0.4 : 1),
        cabecea: bloque || devuelto ? 0 : CAIDA.cabecea * (1 - llegada),
        ladea: bloque || devuelto ? 0 : CAIDA.ladea * (1 - llegada),
        opacidad: Math.min(1, q * 4),
      };
      lista.push({ id: hoja.id, postura, antes: null, despues: hoja, tinta: 1, grueso });
    }
    for (const hoja of antes.hojas.values()) {
      if (despues.hojas.has(hoja.id)) continue;
      const devuelto = hoja.que.clase === 'devuelto';
      const q = avance(p, devuelto ? partitura.cambiar : partitura.irse);
      const ida = q * q * (3 - 2 * q);
      const inicial = enReposo(hoja, pasoAntes);
      const postura: Postura = {
        ...inicial,
        y: inicial.y + (devuelto ? 0 : VUELO.y * ida),
        z: inicial.z + VUELO.z * ida * (devuelto ? 0.3 : 1),
        cabecea: devuelto ? 0 : VUELO.cabecea * ida,
        ladea: devuelto ? 0 : VUELO.ladea * ida,
        opacidad: 1 - avance(q, [devuelto ? 0 : 0.45, devuelto ? 0.35 : 1]),
      };
      lista.push({ id: hoja.id, postura, antes: null, despues: hoja, tinta: 1, grueso: pasoAntes });
    }
    return lista;
  }

  /** Cuándo se ve en una hoja lo que se ha escrito en ella: cuando llega el valor que viaja. */
  #tramoDeTinta({ cambios, partitura }: Paso, hoja: string): Tramo {
    if (cambios.bloquesLiberados.includes(hoja)) return partitura.cambiar;
    const suyas = cambios.escrituras.filter(({ id, origen }) => {
      const contenedor = this.#contenedorDe(id);
      return contenedor === hoja && origen.clase === 'reserva';
    });
    if (suyas.length > 0) return partitura.estrenar;
    const hayEscrituras = cambios.escrituras.some(({ id }) => this.#contenedorDe(id) === hoja);
    return hayEscrituras ? partitura.cambiar : partitura.colocar;
  }

  readonly #contenedores = new Map<string, string>();
  #contenedorDe(id: string): string {
    let contenedor = this.#contenedores.get(id);
    if (contenedor === undefined) {
      for (const [indice] of this.historia.instantes.entries()) {
        contenedor = this.historia.memoria(indice).fichas.get(id)?.contenedor.id;
        if (contenedor !== undefined) break;
      }
      this.#contenedores.set(id, contenedor ?? '');
    }
    return contenedor ?? '';
  }

  #hilos(paso: Paso, p: number): readonly HiloEnEscena[] {
    const { antes, despues, partitura, porId, nuevas, pasoAntes, pasoDespues, cambios } = paso;
    const colocadas = colocarse(avance(p, partitura.colocar));
    const lista: HiloEnEscena[] = [];
    const alFinal = (escritura: Escritura): boolean =>
      nuevas.has(this.#contenedorDe(escritura.id)) || escritura.origen.clase === 'reserva';

    for (const hilo of despues.hilos.values()) {
      const previo = antes.hilos.get(hilo.id);
      const final = curvaDe(hilo, despues, pasoDespues);
      const escritura = porId.get(hilo.id);
      const tramo =
        escritura === undefined
          ? partitura.colocar
          : alFinal(escritura)
            ? partitura.estrenar
            : partitura.cambiar;
      const q = avance(p, tramo);
      if (previo !== undefined) {
        const inicial = curvaDe(previo, antes, pasoAntes);
        const parte = escritura === undefined ? colocadas : viajar(q);
        const curva = final.map((valor, i) => entre(inicial[i] ?? valor, valor, parte));
        const suelto = parte < 0.5 ? previo.suelto : hilo.suelto;
        lista.push({
          ...enComun(hilo),
          suelto,
          riel: entre(previo.riel, hilo.riel, parte),
          curva,
          tendido: 1,
          opacidad: 1,
        });
        continue;
      }
      const madre = this.#hiloDelQueSale(paso, hilo, escritura);
      if (madre !== null) {
        // Copiar un puntero es atar otro cabo al mismo sitio: el hilo nuevo se separa del que ya había.
        const curva = final.map((valor, i) => entre(madre[i] ?? valor, valor, viajar(q)));
        lista.push({ ...enComun(hilo), curva, tendido: 1, opacidad: Math.min(1, q * 8) });
        continue;
      }
      lista.push({ ...enComun(hilo), curva: final, tendido: viajar(q), opacidad: q > 0 ? 1 : 0 });
    }
    for (const hilo of antes.hilos.values()) {
      if (despues.hilos.has(hilo.id)) continue;
      const curva = curvaDe(hilo, antes, pasoAntes);
      const conSuHoja = !despues.hojas.has(hilo.deHoja);
      const q = avance(p, conSuHoja && cambios.marcosIdos.length > 0 ? partitura.irse : partitura.cambiar);
      lista.push(
        conSuHoja
          ? { ...enComun(hilo), curva, tendido: 1, opacidad: 1 - avance(q, [0, 0.5]) }
          : { ...enComun(hilo), curva, tendido: 1 - viajar(q), opacidad: 1 },
      );
    }
    return lista;
  }

  #hiloDelQueSale(paso: Paso, hilo: Hilo, escritura: Escritura | undefined): readonly number[] | null {
    const { antes, pasoAntes, cambios } = paso;
    const fuentes =
      escritura === undefined
        ? hilo.id.endsWith('~devuelto')
          ? cambios.devuelto
          : []
        : escritura.origen.clase === 'fuentes'
          ? escritura.origen.fuentes
          : [];
    for (const fuente of fuentes) {
      if (fuente.clase === 'literal' || (fuente.clase === 'dato' && fuente.camino)) continue;
      const madre =
        fuente.clase === 'dato'
          ? antes.hilos.get(fuente.id)
          : [...antes.hilos.values()].find(({ id }) => id.endsWith('~devuelto'));
      if (madre !== undefined) return curvaDe(madre, antes, pasoAntes);
    }
    return null;
  }
}
