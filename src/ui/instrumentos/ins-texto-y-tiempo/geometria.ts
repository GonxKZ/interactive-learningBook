/**
 * Dónde va cada cosa en el plano. Todo se cuenta en dos unidades: carriles hacia abajo y pasos hacia la derecha. Aquí
 * no hay píxeles ni colores: los pone la hoja de estilos, y por eso el mismo plano sirve en un teléfono y en papel.
 *
 * Una línea del texto ocupa un carril, o más si a su altura llega a haber varios objetos a la vez. Los carriles se
 * reservan desde el principio, mirando la ejecución entera: el dibujo no cambia de alto mientras avanza.
 */
import type { DeclaracionAnalizada } from '#dominio/instrumentos/ins-texto-y-tiempo/analisis.ts';
import {
  correr,
  valorActual,
  type Intervalo,
  type Maquina,
  type Objeto,
} from '#dominio/instrumentos/ins-texto-y-tiempo/maquina.ts';
import type { Programa } from '#dominio/instrumentos/ins-texto-y-tiempo/programa.ts';
import { lineasVivas, type Fragmento } from '#dominio/instrumentos/ins-texto-y-tiempo/texto.ts';

export interface Fila {
  readonly numero: number;
  readonly fragmentos: readonly Fragmento[];
  /** `andamio` es lo que ni se ejecuta ni declara nada: cabeceras y lo que envuelve a una estructura. */
  readonly clase: 'viva' | 'andamio' | 'vacia';
  /** A su altura habrá alguna barra, aunque todavía no haya empezado. */
  readonly conBarra: boolean;
  /** Primer carril, contando desde 1, y cuántos ocupa. */
  readonly carril: number;
  readonly carriles: number;
}

/** Un trozo de tiempo en columnas: 4,5 es la mitad del paso 4. */
export interface Trozo {
  readonly desde: number;
  readonly hasta: number;
}

export interface Barra {
  readonly objeto: Objeto;
  readonly carril: number;
  readonly sitio: Trozo;
  /** Sin acabar, llega hasta el presente y queda abierta por la derecha. */
  readonly abierta: boolean;
  readonly vida: Trozo | null;
  /** Sigue reservada, pero ya no hay forma de llegar a ella. */
  readonly perdida: Trozo | null;
  readonly valores: readonly (Trozo & { readonly texto: string; readonly ultimo: boolean })[];
}

export interface Franja {
  readonly declaracion: DeclaracionAnalizada;
  /** Columna del margen, para que dos ámbitos que coinciden no se pisen. */
  readonly columna: number;
  readonly desde: number;
  readonly hasta: number;
  readonly huecos: readonly { readonly desde: number; readonly hasta: number }[];
}

export interface Region {
  readonly llamada: number;
  readonly desde: number;
  readonly hasta: number;
  readonly tiempo: Trozo;
}

/** Un paso de la línea quebrada: baja o sube desde donde estaba y avanza una columna. */
export interface Tramo {
  readonly paso: number;
  readonly carril: number;
  readonly antes: number | null;
}

export interface Flecha {
  readonly objeto: number;
  readonly destino: number;
  readonly desde: number;
  readonly hasta: number;
  /** La columna en la que se acaba lo que hay al otro lado; `null` si sigue ahí. */
  readonly rotaDesde: number | null;
  /** Se separan un poco si salen varias a la vez. */
  readonly orden: number;
}

export interface Plano {
  readonly filas: readonly Fila[];
  /** Caracteres del renglón más largo. */
  readonly largo: number;
  readonly carriles: number;
  readonly franjas: readonly Franja[];
  readonly columnasDeFranjas: number;
  readonly barras: readonly Barra[];
  readonly regiones: readonly Region[];
  readonly tramos: readonly Tramo[];
  readonly flechas: readonly Flecha[];
  /** Lo que imprime el programa entero. Lo que aún no ha salido guarda su sitio. */
  readonly salida: readonly { readonly texto: string; readonly impresa: boolean }[];
}

/** Sitúa intervalos en la primera pista en la que no tocan a ninguno. */
function enPistas<Uno>(cosas: readonly Uno[], intervalo: (cosa: Uno) => Intervalo): readonly number[] {
  const ocupadas: Intervalo[][] = [];
  return cosas.map((cosa) => {
    const suyo = intervalo(cosa);
    const cabe = (pista: readonly Intervalo[]): boolean =>
      pista.every(
        (otro) =>
          (otro.hasta !== null && otro.hasta < suyo.desde) ||
          (suyo.hasta !== null && suyo.hasta < otro.desde),
      );
    const libre = ocupadas.findIndex(cabe);
    const pista = libre === -1 ? ocupadas.length : libre;
    (ocupadas[pista] ??= []).push(suyo);
    return pista;
  });
}

/** La línea a cuya altura se dibuja un objeto: donde se declara o donde se pide. */
function lineaDe(maquina: Maquina, objeto: Objeto): number {
  const { declaraciones, texto } = maquina.analisis;
  const declarado = declaraciones.find(({ id }) => id === objeto.declaracion);
  return declarado?.linea ?? texto.sentencias[objeto.creadoEn ?? ''] ?? 1;
}

const enteras = new WeakMap<Programa, Maquina>();

/** La ejecución completa del mismo programa. Si aún se está escribiendo, lo que lleva hecho. */
function entera(maquina: Maquina): Maquina {
  const abierto = maquina.programa.elementos.some(
    (elemento) => elemento.clase === 'funcion' && elemento.funcion.abierta,
  );
  if (abierto || maquina.final !== null) return maquina;
  const hecha = enteras.get(maquina.programa) ?? correr(maquina.programa);
  enteras.set(maquina.programa, hecha);
  return hecha;
}

/** En qué carril de su línea va cada objeto. Un faro va dentro del de su almacén. */
function carrilesDe(maquina: Maquina): {
  readonly porLinea: ReadonlyMap<number, number>;
  readonly porObjeto: ReadonlyMap<number, number>;
} {
  const porLinea = new Map<number, number>();
  const porObjeto = new Map<number, number>();
  const sueltos = maquina.objetos.filter(({ dentroDe }) => dentroDe === null);
  for (const [linea, suyos] of Map.groupBy(sueltos, (objeto) => lineaDe(maquina, objeto))) {
    // Lo declarado arriba y lo que se pide en esa línea, debajo.
    const enOrden = [...suyos].sort(
      (uno, otro) => Number(uno.declaracion === null) - Number(otro.declaracion === null) || uno.id - otro.id,
    );
    const pistas = enPistas(enOrden, ({ sitio }) => sitio);
    enOrden.forEach(({ id }, lugar) => porObjeto.set(id, pistas[lugar] ?? 0));
    porLinea.set(linea, Math.max(...pistas) + 1);
  }
  return { porLinea, porObjeto };
}

/** Lo que acaba en un paso se dibuja hasta la mitad de su columna: estaba al empezar y al terminar ya no. */
const enColumnas = ({ desde, hasta }: Intervalo, ahora: number): Trozo => ({
  desde,
  hasta: hasta === null ? ahora + 1 : hasta + 0.5,
});

function textoDelValor(objeto: Objeto, lugar: number): string {
  const valor = objeto.valores[lugar]?.valor ?? null;
  if (valor === null) return '';
  if (valor.clase === 'entero') return String(valor.n);
  return valor.a === null ? 'nulo' : '→';
}

function barraDe(objeto: Objeto, carril: number, ahora: number): Barra {
  const sitio = enColumnas(objeto.sitio, ahora);
  const { inalcanzableDesde, tipo } = objeto;
  const ultimo = objeto.valores.length - 1;
  return {
    objeto,
    carril,
    sitio,
    abierta: objeto.sitio.hasta === null,
    // Un almacén solo es sitio: lo que vive son los faros que se construyen en él.
    vida: objeto.vida === null || tipo === 'almacen' ? null : enColumnas(objeto.vida, ahora),
    // Quien guardaba su dirección acaba a mitad de ese paso.
    perdida: inalcanzableDesde === null ? null : { desde: inalcanzableDesde + 0.5, hasta: sitio.hasta },
    valores:
      tipo === 'almacen'
        ? []
        : objeto.valores.map(({ paso }, lugar) => ({
            desde: paso,
            hasta: objeto.valores[lugar + 1]?.paso ?? sitio.hasta,
            texto: tipo === 'bytes' ? `${objeto.bytes} B` : textoDelValor(objeto, lugar),
            ultimo: lugar === ultimo && objeto.sitio.hasta === null,
          })),
  };
}

export function disponer(maquina: Maquina): Plano {
  const { texto, declaraciones } = maquina.analisis;
  const completa = entera(maquina);
  const { porLinea, porObjeto } = carrilesDe(completa);
  const vivas = lineasVivas(texto);

  const filas: Fila[] = [];
  let siguiente = 1;
  for (const { numero, fragmentos } of texto.lineas) {
    const carriles = porLinea.get(numero) ?? 1;
    const clase = vivas.has(numero) ? 'viva' : fragmentos.length === 0 ? 'vacia' : 'andamio';
    filas.push({
      numero,
      fragmentos,
      clase,
      conBarra: porLinea.has(numero),
      carril: siguiente,
      carriles,
    });
    siguiente += carriles;
  }
  const primerCarril = (linea: number): number => filas[linea - 1]?.carril ?? 1;
  const ultimoCarril = (linea: number): number => primerCarril(linea) + (filas[linea - 1]?.carriles ?? 1) - 1;

  const enElMargen = enPistas(declaraciones, ({ ambito }) => ({
    desde: ambito.desde.linea,
    hasta: ambito.hasta,
  }));
  const franjas = declaraciones.map((declaracion, lugar): Franja => {
    const { ambito } = declaracion;
    return {
      declaracion,
      columna: enElMargen[lugar] ?? 0,
      desde: primerCarril(ambito.desde.linea),
      hasta: ultimoCarril(ambito.hasta),
      huecos: ambito.huecos.map(({ desde, hasta }) => ({
        desde: primerCarril(desde.linea),
        hasta: ultimoCarril(hasta),
      })),
    };
  });

  const carrilDe = (objeto: Objeto): number => {
    const almacen = objeto.dentroDe === null ? undefined : maquina.objetos[objeto.dentroDe - 1];
    return almacen === undefined
      ? primerCarril(lineaDe(maquina, objeto)) + (porObjeto.get(objeto.id) ?? 0)
      : carrilDe(almacen);
  };
  const barras = maquina.objetos.map((objeto) => barraDe(objeto, carrilDe(objeto), maquina.paso));

  const regiones = maquina.llamadas.map(({ id, funcion, objeto, desde, hasta }): Region => {
    const { faro } = texto;
    const [abre, cierra] =
      objeto !== null && faro !== null
        ? funcion === 'Faro::Faro'
          ? [faro.constructor, faro.finConstructor]
          : [faro.destructor, faro.finDestructor]
        : [texto.bloques[funcion]?.apertura ?? 1, texto.bloques[funcion]?.cierre ?? texto.ultima];
    return {
      llamada: id,
      desde: primerCarril(abre),
      hasta: ultimoCarril(cierra),
      tiempo: enColumnas({ desde, hasta }, maquina.paso),
    };
  });

  const tramos: Tramo[] = [];
  for (const { paso, linea } of maquina.columnas) {
    if (linea === null) continue;
    const anterior = tramos.at(-1);
    tramos.push({ paso, carril: primerCarril(linea), antes: anterior?.carril ?? null });
  }

  const flechas: Flecha[] = [];
  for (const { objeto, carril, abierta } of barras) {
    const valor = abierta ? valorActual(objeto) : null;
    const destino = valor?.clase === 'puntero' && valor.a !== null ? barras[valor.a - 1] : undefined;
    if (destino === undefined) continue;
    flechas.push({
      objeto: objeto.id,
      destino: destino.objeto.id,
      desde: carril,
      hasta: destino.carril,
      rotaDesde: destino.abierta ? null : destino.sitio.hasta,
      orden: flechas.length,
    });
  }

  const largos = filas.map(({ fragmentos }) =>
    fragmentos.reduce((total, { texto: suyo }) => total + suyo.length, 0),
  );
  return {
    filas,
    largo: Math.max(...largos),
    carriles: siguiente - 1,
    franjas,
    columnasDeFranjas: Math.max(0, ...enElMargen.map((columna) => columna + 1)),
    barras,
    regiones,
    tramos,
    flechas,
    salida: completa.salida.map((suyo, lugar) => ({ texto: suyo, impresa: lugar < maquina.salida.length })),
  };
}
