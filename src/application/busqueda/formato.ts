/**
 * El índice de nombres tal como viaja al navegador.
 *
 * Va en tres partes, por orden de urgencia. La primera es lo que da nombre a las cosas del libro (términos,
 * capítulos, láminas, laboratorios, fórmulas, historia); la segunda, los apartados y las piezas de las
 * láminas, que son muchos y cuelgan de la primera; la tercera, las obras de la biblioteca. Cada parte se
 * apoya en las anteriores: usa sus palabras y señala sus entradas por su posición. Se busca con las que
 * hayan llegado.
 *
 * Una parte tiene un texto (JSON, con las palabras nuevas y qué grupos trae) y una ristra de números en
 * pocos bytes con todo lo demás, columna a columna, para que lo parecido quede junto y se comprima mejor. No
 * se escribe nada que se pueda volver a calcular: el identificador que sale del título, el contexto que nombra
 * a lo que contiene la entrada, sus otros nombres o sus datos.
 *
 * El archivo lleva versión: un buscador que no la entiende lo dice en lugar de leer mal.
 */
import { CLASES_DE_ELEMENTO, claseDe } from '#dominio/conexiones/conexiones.ts';
import type { ClaseDeElemento, Elemento } from '#dominio/conexiones/conexiones.ts';
import { Escritor, Lector } from './bytes.ts';
import { COSTUMBRES, MARCA, PRIMERA_DEL_VOCABULARIO, trocear } from './fichas.ts';
import type { Costumbre, Marca, Trozo } from './fichas.ts';
import { REGLA, SEPARADOR_DE_DATOS, crearIndice, idDelTitulo } from './indice.ts';
import type { Fila, Indice, Rango } from './indice.ts';
import type { Nombrado } from './nombrados.ts';
import { plegar } from './texto.ts';

export const VERSION_DEL_INDICE = 2;

export interface ParteDelIndice {
  readonly texto: string;
  readonly numeros: Uint8Array;
}

export const PARTES_DEL_INDICE = 3;

/** En qué parte va cada clase, contando desde cero. */
export function parteDe(clase: ClaseDeElemento): number {
  if (clase === 'recurso') return 2;
  return clase === 'seccion' || clase === 'pieza' ? 1 : 0;
}

/** De qué clase es lo que contiene a una entrada cuyo nombre lleva almohadilla. */
const CONTENEDORES: Readonly<Partial<Record<ClaseDeElemento, readonly ClaseDeElemento[]>>> = {
  seccion: ['capitulo'],
  pieza: ['lamina', 'diseccion'],
  laboratorio: ['laboratorio'],
  instrumento: ['instrumento'],
};

/** Los términos se escriben en minúsculas; las obras en inglés, con mayúscula en casi todas las palabras. */
const costumbreDeTitulos = (clase: ClaseDeElemento): Costumbre =>
  clase === 'termino' ? 'tal-cual' : clase === 'recurso' ? 'mayusculas' : 'mayuscula-inicial';
const COSTUMBRE = {
  alias: 'tal-cual',
  datos: 'mayusculas',
  contextos: 'tal-cual',
  identificadores: 'identificador',
} as const;

/** Entre vocablo y vocablo. Ningún nombre del libro lo lleva. */
const SALTO = '\n';

/** La regla que saca un identificador de su título. */
function reglaDe(id: string, titulo: string): number {
  const sueltas = [REGLA.comoTitular, REGLA.aMano].find((regla) => idDelTitulo(regla, titulo) === id);
  if (sueltas !== undefined) return sueltas;
  const conPrimeras = REGLA.aparte + id.split('-').length;
  return idDelTitulo(conPrimeras, titulo) === id ? conPrimeras : REGLA.aparte;
}

/** Lo que comparten al principio todos los identificadores de un grupo, hasta un guion: «lam-», «track-». */
function principioComun(ids: readonly string[]): string {
  const [primero = '', ...resto] = ids;
  let largo = resto.length === 0 ? 0 : primero.length;
  for (const id of resto) while (!id.startsWith(primero.slice(0, largo))) largo -= 1;
  return primero.slice(0, primero.slice(0, largo).lastIndexOf('-') + 1);
}

/** Lo que se apunta, en su orden: un número o un texto, que se numera cuando ya hay vocabulario. */
type Apunte = number | readonly Trozo[];

/** Las maneras de escribir una palabra en el vocabulario, de la que se prefiere a la que menos. */
type Formas = (palabra: string) => readonly string[];

/** Un número que puede ser negativo, como natural: 0, -1, 1, -2, 2… son 0, 1, 2, 3, 4… */
const conSigno = (numero: number): number => (numero < 0 ? -2 * numero - 1 : 2 * numero);
const sinSigno = (natural: number): number => (natural % 2 === 1 ? -(natural + 1) / 2 : natural / 2);

const esVocablo = (trozo: Trozo): trozo is string => typeof trozo === 'string';
const vocablosDe = (apuntes: readonly Apunte[]): readonly string[] =>
  apuntes.flatMap((apunte) => (typeof apunte === 'number' ? [] : apunte.filter(esVocablo)));

/** El libro que se está escribiendo, para encontrar cualquier entrada por su elemento. */
interface Lista {
  readonly nombrados: readonly Nombrado[];
  readonly posiciones: ReadonlyMap<Elemento, number>;
}

/** Posición de lo que contiene a una entrada, o -1 si no cuelga de nada que esté en el índice. */
function padreDe({ elemento }: Nombrado, { posiciones }: Lista): number {
  const clase = claseDe(elemento);
  const nombre = elemento.slice(clase.length + 1);
  const corte = nombre.indexOf('#');
  if (corte === -1) return -1;
  for (const candidata of CONTENEDORES[clase] ?? []) {
    const posicion = posiciones.get(`${candidata}:${nombre.slice(0, corte)}`);
    if (posicion !== undefined) return posicion;
  }
  return -1;
}

/** Parte el contexto por donde nombra algo que ya está escrito en otro sitio, y deja allí una marca. */
function trocearContexto(
  texto: string,
  huecos: readonly (readonly [Marca, string])[],
  formas: Formas,
): readonly Trozo[] {
  for (const [marca, valor] of huecos) {
    const donde = valor === '' ? -1 : texto.indexOf(valor);
    if (donde === -1) continue;
    return [
      ...trocearContexto(texto.slice(0, donde), huecos, formas),
      marca,
      ...trocearContexto(texto.slice(donde + valor.length), huecos, formas),
    ];
  }
  return trocear(texto, COSTUMBRE.contextos, formas);
}

interface Tramo {
  readonly clase: ClaseDeElemento;
  readonly entradas: readonly Nombrado[];
}

/** Las columnas de un tramo, en el orden en que se escriben. */
interface Columnas {
  readonly prefijo: string;
  readonly identificadores: readonly Apunte[];
  readonly demas: readonly Apunte[];
}

/** Todas las columnas de un tramo de entradas de la misma clase. */
function columnasDe(
  { clase, entradas }: Tramo,
  lista: Lista,
  formas: Formas,
  deIdentificador: Formas,
): Columnas {
  const padres = entradas.map((entrada) => padreDe(entrada, lista));
  const locales = entradas.map(({ elemento }, cual) => {
    const nombre = elemento.slice(clase.length + 1);
    return padres[cual] === -1 ? nombre : nombre.slice(nombre.indexOf('#') + 1);
  });
  const prefijo = principioComun(locales);
  const listaDeTextos = (textos: readonly string[], costumbre: Costumbre): readonly Apunte[] => [
    textos.length,
    ...textos.map((texto) => trocear(texto, costumbre, formas)),
  ];

  const titulos = entradas.map(({ titulo }) => trocear(titulo, costumbreDeTitulos(clase), formas));
  const identificadores = entradas.flatMap(({ titulo }, cual): readonly Apunte[] => {
    const id = (locales[cual] ?? '').slice(prefijo.length);
    const regla = reglaDe(id, titulo);
    return regla === REGLA.aparte
      ? [regla, trocear(id, COSTUMBRE.identificadores, deIdentificador)]
      : [regla];
  });
  const alias = entradas.flatMap((entrada) => listaDeTextos(entrada.alias, COSTUMBRE.alias));
  const datos = entradas.flatMap((entrada) => listaDeTextos(entrada.datos, COSTUMBRE.datos));

  let anterior = '';
  const contextos = entradas.map((entrada, cual): Apunte => {
    const padre = lista.nombrados[padres[cual] ?? -1];
    const trozos = trocearContexto(
      entrada.contexto,
      [
        [MARCA.tituloDelPadre, padre?.titulo ?? ''],
        [MARCA.aliasDelPadre, padre?.alias[0] ?? ''],
        [MARCA.alias, entrada.alias[0] ?? ''],
        [MARCA.datos, entrada.datos.join(SEPARADOR_DE_DATOS)],
        [MARCA.datosMenosUno, entrada.datos.slice(0, -1).join(SEPARADOR_DE_DATOS)],
      ],
      formas,
    );
    const suyo = JSON.stringify(trozos);
    const repetido = suyo === anterior;
    anterior = suyo;
    return repetido ? MARCA.igual : trozos;
  });

  // Lo que se explica casi siempre va seguido, así que se apunta cuánto se salta desde lo último.
  let ultimo = -1;
  const explica = entradas.flatMap((entrada) => [
    entrada.explica.length,
    ...entrada.explica.map((termino) => {
      const posicion = lista.posiciones.get(termino);
      if (posicion === undefined)
        throw new RangeError(`${entrada.elemento} explica ${termino}, que no está en el índice`);
      const salto = posicion - ultimo - 1;
      ultimo = posicion;
      return conSigno(salto);
    }),
  ]);
  let padreAnterior = -1;
  const saltosDePadre = padres.map((padre) => {
    const salto = padre - padreAnterior;
    padreAnterior = padre;
    return conSigno(salto);
  });
  return {
    prefijo,
    identificadores,
    demas: [...titulos, ...saltosDePadre, ...alias, ...datos, ...contextos, ...explica],
  };
}

/** Cuántas palabras van delante por ser las más usadas: son las que caben en un solo byte. */
const LAS_MAS_USADAS = 0x80 - PRIMERA_DEL_VOCABULARIO;

/** Las palabras nuevas, en el orden en que se numeran: las más usadas y, detrás, las demás por orden alfabético. */
function ordenarVocabulario(usos: ReadonlyMap<string, number>): readonly string[] {
  const alfabetico = (una: string, otra: string): number => (una < otra ? -1 : una > otra ? 1 : 0);
  const palabras = [...usos.keys()].sort(alfabetico);
  const porUso = palabras.toSorted((una, otra) => (usos.get(otra) ?? 0) - (usos.get(una) ?? 0));
  const primeras = new Set(porUso.slice(0, LAS_MAS_USADAS));
  return [
    ...primeras,
    ...palabras
      .filter((palabra) => !primeras.has(palabra))
      .sort((una, otra) => alfabetico(una.toLowerCase(), otra.toLowerCase())),
  ];
}

function escribirParte(tramos: readonly Tramo[], lista: Lista, fichas: Map<string, number>): ParteDelIndice {
  const recorrer = (formas: Formas, deIdentificador: Formas) =>
    tramos.map((tramo) => ({ ...tramo, ...columnasDe(tramo, lista, formas, deIdentificador) }));
  // Una primera vuelta dice qué palabras se escriben con mayúscula en algún sitio donde no se espera. En la
  // segunda valen también donde sí se espera, y «Lamport» no entra otra vez como «lamport». Los
  // identificadores aprovechan las palabras de los demás textos: «página» para «pagina».
  const primera = recorrer(
    (palabra) => [palabra.toLowerCase(), palabra],
    () => [],
  );
  const usadas = new Set([...fichas.keys(), ...primera.flatMap(({ demas }) => vocablosDe(demas))]);
  const porPlegada = new Map([...usadas].sort().map((palabra) => [plegar(palabra), palabra]));
  const grupos = recorrer(
    (palabra) => (usadas.has(palabra) ? [palabra] : [palabra.toLowerCase(), palabra]),
    (palabra) => [porPlegada.get(palabra) ?? palabra, palabra],
  );

  const apuntes = grupos.flatMap(({ demas, identificadores }) => [...demas, ...identificadores]);
  const usos = new Map<string, number>();
  for (const vocablo of vocablosDe(apuntes)) {
    if (vocablo.includes(SALTO)) throw new RangeError(`Hay un salto de línea en «${vocablo}»`);
    if (!fichas.has(vocablo)) usos.set(vocablo, (usos.get(vocablo) ?? 0) + 1);
  }
  const nuevas = ordenarVocabulario(usos);
  for (const vocablo of nuevas) fichas.set(vocablo, PRIMERA_DEL_VOCABULARIO + fichas.size);

  const escritor = new Escritor();
  for (const apunte of apuntes) {
    if (typeof apunte === 'number') {
      escritor.natural(apunte);
    } else {
      for (const trozo of apunte) escritor.natural(esVocablo(trozo) ? (fichas.get(trozo) ?? 0) : trozo);
      escritor.natural(MARCA.fin);
    }
  }
  return {
    texto: JSON.stringify({
      version: VERSION_DEL_INDICE,
      grupos: grupos.map(({ clase, entradas, prefijo }) => ({ clase, cuantos: entradas.length, prefijo })),
      vocablos: nuevas.length === 0 ? null : nuevas.join(SALTO),
    }),
    numeros: escritor.terminar(),
  };
}

/** Escribe el libro en partes, de la más urgente a la que menos. */
export function escribirIndice(nombrados: readonly Nombrado[]): readonly ParteDelIndice[] {
  const partes = Array.from({ length: PARTES_DEL_INDICE }, (_, cual) =>
    nombrados.filter(({ elemento }) => parteDe(claseDe(elemento)) === cual),
  );
  const enOrden = partes.flat();
  const lista: Lista = {
    nombrados: enOrden,
    posiciones: new Map(enOrden.map(({ elemento }, posicion) => [elemento, posicion])),
  };
  const fichas = new Map<string, number>();
  return partes.map((suyos) => escribirParte(partirEnTramos(suyos), lista, fichas));
}

function partirEnTramos(nombrados: readonly Nombrado[]): readonly Tramo[] {
  const tramos: { clase: ClaseDeElemento; entradas: Nombrado[] }[] = [];
  for (const nombrado of nombrados) {
    const clase = claseDe(nombrado.elemento);
    const ultimo = tramos.at(-1);
    if (ultimo?.clase === clase) ultimo.entradas.push(nombrado);
    else tramos.push({ clase, entradas: [nombrado] });
  }
  return tramos;
}

const roto = (motivo: string): Error => new Error(`El índice de nombres está roto: ${motivo}`);

const esObjeto = (valor: unknown): valor is Readonly<Record<string, unknown>> =>
  typeof valor === 'object' && valor !== null;
const esLista = (valor: unknown): valor is readonly unknown[] => Array.isArray(valor);

interface GrupoLeido {
  readonly clase: ClaseDeElemento;
  readonly cuantos: number;
  readonly prefijo: string;
}

function leerGrupo(grupo: unknown): GrupoLeido {
  if (!esObjeto(grupo)) throw roto('un grupo no es un objeto');
  const { clase, cuantos, prefijo } = grupo;
  const conocida = CLASES_DE_ELEMENTO.find((candidata) => candidata === clase);
  if (conocida === undefined) throw roto(`la clase ${JSON.stringify(clase)} no existe`);
  if (typeof cuantos !== 'number' || typeof prefijo !== 'string')
    throw roto(`el grupo ${conocida} no dice cuántas entradas tiene o cómo empiezan`);
  return { clase: conocida, cuantos, prefijo };
}

function leerCabecera(texto: string): {
  readonly grupos: readonly GrupoLeido[];
  readonly vocablos: readonly string[];
} {
  let cabecera: unknown;
  try {
    cabecera = JSON.parse(texto);
  } catch {
    throw roto('la cabecera no es JSON');
  }
  if (!esObjeto(cabecera) || cabecera['version'] === undefined) throw roto('no dice de qué versión es');
  const { version, grupos, vocablos } = cabecera;
  if (version !== VERSION_DEL_INDICE) {
    throw new Error(
      `El índice de nombres es de la versión ${JSON.stringify(version)} y este buscador lee la ${VERSION_DEL_INDICE}`,
    );
  }
  if (!esLista(grupos)) throw roto('no tiene grupos');
  if (vocablos !== null && typeof vocablos !== 'string') throw roto('no tiene vocabulario');
  return { grupos: grupos.map(leerGrupo), vocablos: vocablos === null ? [] : vocablos.split(SALTO) };
}

const NINGUNO: Rango = { desde: 0, cuantos: 0 };

/** Lee las primeras partes del índice, las que hayan llegado, en su orden. */
export function leerIndice(partes: readonly ParteDelIndice[]): Indice {
  const vocablos: string[] = [];
  const filas: Fila[] = [];
  // Cada ficha y cada final de texto ocupan al menos un byte: con el largo de lo que llega sobra sitio.
  const tope = partes.reduce((suma, { numeros }) => suma + numeros.length, 1);
  const fichas = new Uint32Array(tope);
  const inicios = new Uint32Array(tope);
  const costumbres = new Uint8Array(tope);
  let cuantasFichas = 0;
  let cuantosTextos = 0;

  for (const { texto, numeros } of partes) {
    const { grupos, vocablos: nuevos } = leerCabecera(texto);
    for (const vocablo of nuevos) vocablos.push(vocablo);
    const ultimaFicha = PRIMERA_DEL_VOCABULARIO + vocablos.length;
    const hasta = filas.length + grupos.reduce((suma, { cuantos }) => suma + cuantos, 0);
    const lector = new Lector(numeros, () => roto('se acaba antes de tiempo'));

    const leerTexto = (costumbre: Costumbre, primera = lector.natural()): number => {
      costumbres[cuantosTextos] = COSTUMBRES.indexOf(costumbre);
      for (let ficha = primera; ficha !== MARCA.fin; ficha = lector.natural()) {
        if (ficha >= ultimaFicha) throw roto(`la ficha ${ficha} no está en el vocabulario`);
        fichas[cuantasFichas] = ficha;
        cuantasFichas += 1;
      }
      cuantosTextos += 1;
      inicios[cuantosTextos] = cuantasFichas;
      return cuantosTextos - 1;
    };
    const leerLista = (costumbre: Costumbre): Rango => {
      const cuantos = lector.natural();
      if (cuantos === 0) return NINGUNO;
      const desde = leerTexto(costumbre);
      for (let otro = 1; otro < cuantos; otro += 1) leerTexto(costumbre);
      return { desde, cuantos };
    };
    const leerPosicion = (posicion: number, quien: string): number => {
      if (posicion < 0 || posicion >= hasta)
        throw roto(`${quien} señala la entrada ${posicion}, que no existe`);
      return posicion;
    };

    for (const { clase, cuantos, prefijo } of grupos) {
      const columna = <Cosa>(leer: () => Cosa): readonly Cosa[] => Array.from({ length: cuantos }, leer);
      const titulos = columna(() => leerTexto(costumbreDeTitulos(clase)));
      let padre = -1;
      const padres = columna(() => {
        padre += sinSigno(lector.natural());
        return padre === -1 ? padre : leerPosicion(padre, clase);
      });
      const alias = columna(() => leerLista(COSTUMBRE.alias));
      const datos = columna(() => leerLista(COSTUMBRE.datos));
      let contexto = -1;
      const contextos = columna(() => {
        const primera = lector.natural();
        if (primera !== MARCA.igual) contexto = leerTexto(COSTUMBRE.contextos, primera);
        else if (contexto === -1) throw roto(`el primer contexto de ${clase} dice que repite el anterior`);
        return contexto;
      });
      let ultimo = -1;
      const explica = columna(() =>
        Array.from({ length: lector.natural() }, () => {
          ultimo = leerPosicion(ultimo + 1 + sinSigno(lector.natural()), clase);
          return ultimo;
        }),
      );
      const reglas = columna(() => {
        const regla = lector.natural();
        return [regla, regla === REGLA.aparte ? leerTexto(COSTUMBRE.identificadores) : -1] as const;
      });
      titulos.forEach((titulo, cual) => {
        const [regla, id] = reglas[cual] ?? [REGLA.comoTitular, -1];
        filas.push({
          clase,
          prefijo,
          regla,
          id,
          padre: padres[cual] ?? -1,
          titulo,
          alias: alias[cual] ?? NINGUNO,
          datos: datos[cual] ?? NINGUNO,
          contexto: contextos[cual] ?? -1,
          explica: explica[cual] ?? [],
        });
      });
    }
    if (lector.quedan > 0) throw roto(`sobran ${lector.quedan} bytes al final`);
  }
  return crearIndice(
    filas,
    {
      fichas: fichas.subarray(0, cuantasFichas),
      inicios: inicios.subarray(0, cuantosTextos + 1),
      costumbres: costumbres.subarray(0, cuantosTextos),
    },
    vocablos,
  );
}
