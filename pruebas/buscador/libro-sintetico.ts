/**
 * Un libro del tamaño que tendrá el terminado, para que lo que se mide hoy valga entonces.
 *
 * Los nombres son inventados pero tienen la forma de los de verdad: palabras con tildes sacadas de un
 * vocabulario que se reparte como en los textos reales (unas pocas palabras muchísimo, la mayoría poco),
 * títulos de capítulo cortos, títulos de obra largos y en inglés, autores con nombre y apellido, años
 * entre 1936 y 2026. Los identificadores se forman como los forma cada equipo: los apartados con el
 * titular entero, como hace Astro; los términos con su nombre sin tildes; los capítulos con dos o tres
 * palabras; las piezas a veces con su nombre y a veces con una abreviatura. Con la misma semilla sale
 * siempre el mismo libro.
 *
 * Las cantidades de LIBRO_TERMINADO salen de lo que ya se sabe del libro: 241 capítulos en el esqueleto,
 * 19 apartados en el capítulo modelo, 1.453 términos, 297 láminas, 330 instrumentos y 202 rayos X
 * citados en los planes, 1.753 obras publicables en el catálogo y 187 hitos en el grafo. Lo que aún no se
 * puede contar (cuántas piezas tendrá cada lámina, cuántas fórmulas y disecciones habrá) se estima por lo
 * alto. También las escenas: los planes reparten 19 a lab03, 12 a lab04 y 12 a lab12, y lab02 tiene dos
 * mesas; aquí cada laboratorio tiene tres mesas de siete escenas, y cada instrumento, cuatro escenas.
 */
import { crearAzar, tirarReal } from '../../src/domain/azar/azar.ts';
import type { Azar } from '../../src/domain/azar/azar.ts';
import {
  CARPETAS,
  LABORATORIOS,
  MITOS,
  VOLUMENES,
  esIdInstrumento,
} from '../../src/domain/compartido/identificadores.ts';
import type { Conexion, Elemento } from '../../src/domain/conexiones/conexiones.ts';
import type { Seccion } from '../../src/domain/conexiones/sentidos.ts';
import type { PlanDeCapitulo } from '../../src/domain/curriculo/capitulo.ts';
import { idsDeMesas } from '../../src/domain/laboratorios/nucleo/motor.ts';
import type { Termino } from '../../src/domain/ontologia/termino.ts';
import type { EscenaConTitulo, EscenasDeCadaMesa } from '../../src/application/busqueda/nombrados.ts';
import type { Libro } from '../../src/application/libro/libro.ts';
import {
  armarLibro,
  capitulo,
  carpeta,
  diseccion,
  ecuacion,
  hiperarista,
  hito,
  laboratorio,
  lamina,
  mesa,
  mito,
  obra,
  pieza,
  ruta,
  secuencia,
  termino,
  volumen,
} from '../../src/application/busqueda/_pruebas/fabrica.ts';

export interface Tamano {
  readonly capitulosPorVolumen: number;
  readonly seccionesPorCapitulo: number;
  readonly terminosPorCapitulo: number;
  readonly laminas: number;
  readonly piezasPorLamina: number;
  readonly disecciones: number;
  readonly piezasPorDiseccion: number;
  readonly mesasPorLaboratorio: number;
  readonly escenasPorMesa: number;
  readonly instrumentos: number;
  readonly escenasPorInstrumento: number;
  readonly ecuaciones: number;
  readonly secuencias: number;
  readonly rayosx: number;
  readonly hitos: number;
  readonly obras: number;
  readonly hiperaristas: number;
  readonly rutas: number;
}

/** 8 volúmenes de 30 capítulos: 240, como los 241 del esqueleto. */
export const LIBRO_TERMINADO: Tamano = {
  capitulosPorVolumen: 30,
  seccionesPorCapitulo: 20,
  terminosPorCapitulo: 6,
  laminas: 300,
  piezasPorLamina: 24,
  disecciones: 120,
  piezasPorDiseccion: 12,
  mesasPorLaboratorio: 3,
  escenasPorMesa: 7,
  instrumentos: 330,
  escenasPorInstrumento: 4,
  ecuaciones: 160,
  secuencias: 120,
  rayosx: 200,
  hitos: 187,
  obras: 1753,
  hiperaristas: 15,
  rutas: 10,
};

const SILABAS_ES = Array.from([
  'ba',
  'ca',
  'de',
  'fi',
  'go',
  'la',
  'me',
  'ni',
  'po',
  'ra',
  'se',
  'ti',
  'vo',
  'ción',
  'tra',
  'pre',
]).concat(['bli', 'gué', 'ñu', 'cá', 'mé', 'sí', 'tó', 'lu', 'rre', 'zo']);
const SILABAS_EN = Array.from([
  'ba',
  'ker',
  'ing',
  'tion',
  'st',
  'or',
  'en',
  'ly',
  'com',
  'pu',
  'ter',
  'th',
  'ar',
  'mem',
]).concat(['cache', 'ex', 'pro', 'cess', 'al', 'ware', 'sys', 'tem', 'net', 'work']);
const VACIAS_ES = ['de', 'la', 'el', 'en', 'y', 'para', 'los', 'del', 'con', 'que'];
const VACIAS_EN = ['the', 'of', 'and', 'for', 'in', 'a', 'to', 'with'];
const NOMBRES = [
  'Ana',
  'Luis',
  'Marta',
  'Peter',
  'John',
  'Mary',
  'Ulrich',
  'Leslie',
  'Barbara',
  'Jeff',
  'Onur',
];

/** Azar que se va gastando: cómodo para generar miles de nombres seguidos. */
class Dado {
  #azar: Azar;

  constructor(semilla: number) {
    this.#azar = crearAzar(semilla);
  }

  real(): number {
    const { valor, azar } = tirarReal(this.#azar);
    this.#azar = azar;
    return valor;
  }

  entero(minimo: number, maximo: number): number {
    return minimo + Math.floor(this.real() * (maximo - minimo + 1));
  }

  uno<Cosa>(opciones: readonly Cosa[]): Cosa {
    const elegida = opciones[this.entero(0, opciones.length - 1)];
    if (elegida === undefined) throw new RangeError('No hay entre qué elegir');
    return elegida;
  }

  /** La palabra número k sale con probabilidad proporcional a 1/k, como en los textos de verdad (Zipf). */
  frecuente<Cosa>(opciones: readonly Cosa[]): Cosa {
    const elegida = opciones[Math.floor(Math.exp(this.real() * Math.log(opciones.length + 1))) - 1];
    if (elegida === undefined) throw new RangeError('No hay entre qué elegir');
    return elegida;
  }
}

function vocabulario(dado: Dado, silabas: readonly string[], cuantas: number): readonly string[] {
  const palabras = new Set<string>();
  while (palabras.size < cuantas) {
    palabras.add(Array.from({ length: dado.entero(1, 4) }, () => dado.uno(silabas)).join(''));
  }
  return [...palabras];
}

/** Como escribe una persona un identificador: sin tildes, en minúsculas y con guiones. */
const aMano = (texto: string): string =>
  texto
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-|-$/gu, '');

/** Como pone Astro el identificador de un titular (con títulos que solo tienen letras y espacios). */
const comoTitular = (texto: string): string => texto.toLowerCase().replaceAll(' ', '-');

const capitalizar = (texto: string): string => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`;

const primeras = (texto: string, cuantas: number): string => texto.split(' ').slice(0, cuantas).join(' ');

/** Añade un número al final hasta que el identificador no esté usado, como haría quien lo escribe. */
function sinRepetir(base: string, usados: Set<string>): string {
  let id = base === '' ? 'x' : base;
  for (let otro = 2; usados.has(id); otro += 1) id = `${base}-${otro}`;
  usados.add(id);
  return id;
}

export interface LibroSintetico {
  readonly libro: Libro;
  /** Las escenas de sus mesas e instrumentos, que el contenido no trae. */
  readonly escenas: EscenasDeCadaMesa;
}

export function libroSintetico(tamano: Tamano = LIBRO_TERMINADO, semilla = 2026): LibroSintetico {
  const dado = new Dado(semilla);
  const espanol = vocabulario(dado, SILABAS_ES, 6000);
  const ingles = vocabulario(dado, SILABAS_EN, 6000);
  const usados = new Set<string>();
  const unico = (base: string): string => sinRepetir(base, usados);
  const frase = (
    palabras: readonly string[],
    vacias: readonly string[],
    minimo: number,
    maximo: number,
  ): string =>
    capitalizar(
      Array.from({ length: dado.entero(minimo, maximo) }, (_, posicion) =>
        posicion > 0 && dado.real() < 0.3
          ? `${dado.uno(vacias)} ${dado.frecuente(palabras)}`
          : dado.frecuente(palabras),
      ).join(' '),
    );
  const enEspanol = (minimo: number, maximo: number): string => frase(espanol, VACIAS_ES, minimo, maximo);
  const enIngles = (minimo: number, maximo: number): string => frase(ingles, VACIAS_EN, minimo, maximo);
  /** Un identificador con el prefijo de su clase («lam-», «ins-»…) y las primeras palabras del título. */
  const conId = <Prefijo extends string>(prefijo: Prefijo, titulo: string): `${Prefijo}${string}` =>
    `${prefijo}${unico(`${prefijo}${aMano(primeras(titulo, 3))}`).slice(prefijo.length)}`;

  const terminos: Termino[] = [];
  const secciones: (readonly [string, readonly Seccion[]])[] = [];
  const conexiones: Conexion[] = [];
  const volumenes = VOLUMENES.map((numero) => {
    const capitulos: PlanDeCapitulo[] = [];
    for (let i = 0; i < tamano.capitulosPorVolumen; i += 1) {
      const titulo = enEspanol(2, 6);
      const id = unico(aMano(primeras(titulo, dado.entero(2, 3))));
      const suyos = Array.from({ length: tamano.terminosPorCapitulo }, () => {
        const nombre = enEspanol(1, 3).toLowerCase();
        const variantes = Array.from({ length: dado.entero(0, 2) }, () => enIngles(1, 1).toLowerCase());
        return termino(unico(aMano(nombre)), nombre, enIngles(1, 3).toLowerCase(), variantes);
      });
      terminos.push(...suyos);
      const anclas = new Set<string>();
      const apartados = Array.from({ length: tamano.seccionesPorCapitulo }, (_, cual): Seccion => {
        const tituloDelApartado = enEspanol(2, 7);
        const ancla = sinRepetir(comoTitular(tituloDelApartado), anclas);
        return { id: `${id}#${ancla}`, titulo: tituloDelApartado, nivel: cual % 3 === 0 ? 2 : 3 };
      });
      secciones.push([id, apartados]);
      suyos.forEach((suyo, cual) => {
        const donde = apartados[cual % apartados.length];
        if (donde !== undefined) {
          conexiones.push({ desde: `seccion:${donde.id}`, hacia: `termino:${suyo.id}`, motivo: 'explica' });
        }
      });
      capitulos.push(
        capitulo(
          id,
          titulo,
          suyos.map(({ id: suyo }) => suyo),
        ),
      );
    }
    return volumen(numero, capitulos);
  });

  const piezas = (cuantas: number) => {
    const ids = new Set<string>();
    return Array.from({ length: cuantas }, () => {
      const nombre = enEspanol(1, 4);
      const id = sinRepetir(dado.real() < 0.6 ? aMano(nombre) : aMano(primeras(nombre, 1)), ids);
      return pieza(id, nombre, dado.real() < 0.5 ? { ingles: enIngles(1, 3).toLowerCase() } : {});
    });
  };
  const laminas = Array.from({ length: tamano.laminas }, () => {
    const titulo = enEspanol(3, 6);
    return lamina(conId('lam-', titulo), titulo, piezas(tamano.piezasPorLamina));
  });
  const disecciones = Array.from({ length: tamano.disecciones }, () => {
    const titulo = enEspanol(3, 6);
    return diseccion(conId('dis-', titulo), titulo, piezas(tamano.piezasPorDiseccion));
  });
  const laboratorios = LABORATORIOS.map((id) => {
    const suyas = new Set<string>();
    const [primera = 'mesa', ...resto] = Array.from({ length: tamano.mesasPorLaboratorio }, () =>
      sinRepetir(aMano(enEspanol(1, 1)), suyas),
    );
    return laboratorio(id, enEspanol(2, 5), [primera, ...resto]);
  });
  const mesas = [
    ...laboratorios.flatMap((portada) => idsDeMesas(portada).map((id) => mesa(id, enEspanol(2, 5)))),
    ...Array.from({ length: tamano.instrumentos }, () => {
      const titulo = enEspanol(2, 5);
      return mesa(conId('ins-', titulo), titulo);
    }),
  ];
  // La última escena de cada mesa de un laboratorio es la libre, como pide el contrato.
  const escenas = new Map(
    mesas.map(({ id }) => {
      const suyas = new Set<string>();
      const enLaboratorio = !esIdInstrumento(id);
      const cuantas = enLaboratorio ? tamano.escenasPorMesa : tamano.escenasPorInstrumento;
      const lista = Array.from({ length: cuantas }, (_, cual): EscenaConTitulo => {
        if (enLaboratorio && cual === cuantas - 1) return { id: 'libre', titulo: 'Libre' };
        const titulo = enEspanol(2, 6);
        return { id: sinRepetir(aMano(primeras(titulo, 3)), suyas), titulo };
      });
      return [id, lista] as const;
    }),
  );
  const ecuaciones = Array.from({ length: tamano.ecuaciones }, () => {
    const titulo = enEspanol(2, 5);
    return ecuacion(conId('ec-', titulo), titulo);
  });
  const secuencias = Array.from({ length: tamano.secuencias }, () => {
    const titulo = enEspanol(2, 6);
    return secuencia(conId('sec-', titulo), titulo);
  });
  const rayosx = Array.from({ length: tamano.rayosx }, (): readonly [Elemento, string] => {
    const titulo = enEspanol(2, 6);
    return [`rayosx:${conId('rx-', titulo)}`, titulo];
  });
  const mitos = MITOS.map((id) => mito(id, enEspanol(6, 14)));
  const hitos = Array.from({ length: tamano.hitos }, () => {
    const anio = dado.entero(1936, 2026);
    const titulo = dado.real() < 0.5 ? enEspanol(5, 12) : enIngles(5, 12);
    return hito(conId(`ms-${anio}-`, titulo), anio, titulo);
  });
  const autor = (): string => `${dado.uno(NOMBRES)} ${capitalizar(dado.frecuente(ingles))}`;
  const recursos = Array.from({ length: tamano.obras }, () => {
    const anio = dado.entero(1936, 2026);
    const titulo = enIngles(3, 14);
    const autores = Array.from(
      { length: dado.real() < 0.02 ? dado.entero(10, 26) : dado.entero(1, 4) },
      autor,
    );
    const apellido = (autores[0] ?? '').split(' ').at(-1) ?? '';
    const id = unico(aMano(`${apellido} ${anio} ${primeras(titulo, 3)}`));
    return obra(id, titulo, autores, anio, { carpeta: dado.uno(CARPETAS.slice(1)) });
  });
  const libro = armarLibro({
    volumenes,
    secciones,
    terminos,
    conexiones,
    laminas,
    disecciones,
    laboratorios,
    mesas,
    ecuaciones,
    secuencias,
    incrustados: rayosx,
    mitos,
    hitos,
    recursos,
    hiperaristas: Array.from({ length: tamano.hiperaristas }, () => {
      const titulo = enEspanol(3, 7);
      return hiperarista(conId('he-', titulo), titulo);
    }),
    rutas: Array.from({ length: tamano.rutas }, () => {
      const titulo = enEspanol(3, 7);
      return ruta(conId('track-', titulo), titulo);
    }),
    carpetas: CARPETAS.slice(1).map((id) => carpeta(id, enEspanol(3, 7))),
  });
  return { libro, escenas };
}
