/**
 * Lo que el texto de un capítulo aporta al índice de conexiones.
 *
 * Quien lee el MDX entrega los componentes tal como están escritos, con su línea y su apartado. Aquí se
 * decide qué significa cada uno: <Define> explica un término, <F> cita una obra, <Mito> refuta un mito.
 * Y se avisa de lo que no puede significar nada: un componente que no existe, un atributo mal escrito.
 */
import { esNombreEstable } from '../compartido/identificadores.ts';
import type { IdCapitulo, IdSeccion } from '../compartido/identificadores.ts';
import type { PlanDeCapitulo } from '../curriculo/capitulo.ts';
import { CATEGORIAS_EPISTEMICAS } from '../epistemologia/categoria.ts';
import type { ClaseDeElemento, Conexion, Elemento, Motivo } from './conexiones.ts';
import { aportacion, claveDe } from './datos.ts';
import type { Aportacion } from './datos.ts';
import type { Seccion } from './sentidos.ts';

/**
 * Valor de un atributo tal como se ha escrito: texto, número, sí o no, o lista de textos y números.
 * `null` si es una expresión que solo se sabe ejecutando el capítulo.
 */
export type ValorDeAtributo = string | number | boolean | readonly (string | number)[] | null;

/** Un componente escrito en un capítulo. */
export interface Aparicion {
  readonly componente: string;
  readonly atributos: Readonly<Record<string, ValorDeAtributo>>;
  /** Apartado en el que está escrito; `null` si va antes del primer titular. */
  readonly seccion: IdSeccion | null;
  readonly linea: number;
  /** Componentes que lo rodean, del más externo al más cercano. */
  readonly dentro: readonly string[];
}

/** Algo escrito que no se sostiene: dónde está, qué pasa y cómo se arregla. */
export interface DefectoDeTexto {
  readonly linea: number;
  readonly que: string;
  readonly arreglo: string;
}

export interface TextoAportado extends Aportacion {
  /** Título de lo que va incrustado en el capítulo: la pregunta de cada predicción, el de cada ejercicio. */
  readonly incrustados: readonly (readonly [Elemento, string])[];
  readonly defectos: readonly DefectoDeTexto[];
  /** Primera línea en la que está escrita una conexión; `null` si no sale de ningún componente. */
  readonly lineaDe: (conexion: Conexion) => number | null;
}

type ClaseDeValor = 'texto' | 'numero' | 'texto-o-numero' | 'logico' | 'lista';

interface Atributo {
  readonly clase: ClaseDeValor;
  readonly obligatorio: boolean;
  /** Valores admitidos, si son unos pocos. */
  readonly valores?: readonly string[];
  /** Cómo se arregla que falte, si hace falta decir algo más que su nombre. */
  readonly siFalta?: string;
}

const obligatorio = (clase: ClaseDeValor = 'texto', extra: Partial<Atributo> = {}): Atributo => ({
  clase,
  obligatorio: true,
  ...extra,
});
const opcional = (clase: ClaseDeValor = 'texto', extra: Partial<Atributo> = {}): Atributo => ({
  clase,
  obligatorio: false,
  ...extra,
});

/** Los componentes del libro y lo que admite cada uno. Es el contrato de docs/guias/componentes/README.md. */
export const COMPONENTES: Readonly<Record<string, Readonly<Record<string, Atributo>>>> = {
  // Uno de los dos, `valor` o `bytes`: lo comprueba el propio componente al construir.
  Bytes: {
    valor: opcional('texto-o-numero'),
    bytes: opcional(),
    tipo: obligatorio(),
    orden: opcional('texto', { valores: ['little', 'big'] }),
    editable: opcional('logico'),
  },
  C: { id: obligatorio(), a: opcional() },
  CajaDeParticulas: {
    titulo: obligatorio(),
    version: opcional(),
    cuantas: opcional('numero'),
    semilla: opcional('numero'),
    pasos: opcional('numero'),
    seguida: opcional('numero'),
    capas: opcional('lista'),
    memoria: opcional('logico'),
    bits: opcional('logico'),
    versiones: opcional('lista'),
    cantidades: opcional('lista'),
  },
  Codigo: {
    ejemplo: obligatorio(),
    archivo: obligatorio(),
    region: opcional(),
    resalta: opcional(),
    llamadas: opcional('lista'),
    compara: opcional(),
    sinDesenlace: opcional('logico'),
  },
  Comparativa: { id: opcional(), titulo: obligatorio() },
  Cronologia: { hitos: obligatorio('lista') },
  Define: { id: obligatorio() },
  Desarrolla: { tema: obligatorio() },
  Diseccion: { id: obligatorio() },
  Ecuacion: { id: obligatorio() },
  Ejecucion: { id: obligatorio(), desde: opcional('numero'), hasta: opcional('numero') },
  Ejercicio: {
    id: obligatorio(),
    titulo: obligatorio(),
    tipo: obligatorio('texto', { valores: ['lapiz', 'instrumento', 'codigo', 'diseno'] }),
  },
  Epi: { c: obligatorio('texto', { valores: CATEGORIAS_EPISTEMICAS }) },
  F: {
    id: obligatorio(),
    en: obligatorio('texto', { siFalta: 'Añade en="…" con el lugar exacto de la obra' }),
  },
  Hito: { id: obligatorio() },
  Instrumento: { id: obligatorio(), escena: opcional() },
  Laboratorio: { id: obligatorio(), escena: opcional() },
  Lamina: { id: obligatorio(), pieza: opcional(), recorrido: opcional() },
  Medicion: { id: obligatorio() },
  Mito: { n: obligatorio('numero') },
  Nota: { titulo: opcional() },
  Opcion: { correcta: opcional('logico'), salida: opcional() },
  Pista: {},
  Predice: { id: obligatorio(), pregunta: obligatorio(), ejemplo: opcional(), paso: opcional() },
  RayosX: { id: obligatorio(), capas: opcional('lista') },
  Respuesta: {},
  Salida: { ejemplo: obligatorio(), paso: opcional() },
  Secuencia: { id: obligatorio() },
  Solucion: {},
  T: { id: obligatorio(), adelanto: opcional() },
  TallerDeL: {
    programa: obligatorio(),
    hojas: opcional('lista'),
    abierta: opcional(),
    conProgramas: opcional('logico'),
    prefijo: opcional(),
  },
};

/** «a», «a y b», «a, b y c». */
function enumerar(nombres: readonly string[]): string {
  const ultimo = nombres.at(-1) ?? '';
  return nombres.length < 2 ? ultimo : `${nombres.slice(0, -1).join(', ')} y ${ultimo}`;
}

function esDeClase(valor: ValorDeAtributo, clase: ClaseDeValor): boolean {
  switch (clase) {
    case 'texto':
      return typeof valor === 'string';
    case 'numero':
      return typeof valor === 'number';
    case 'texto-o-numero':
      return typeof valor === 'string' || typeof valor === 'number';
    case 'logico':
      return typeof valor === 'boolean';
    case 'lista':
      return Array.isArray(valor);
  }
}

const COMO_SE_ESCRIBE: Readonly<Record<ClaseDeValor, (atributo: string) => string>> = {
  texto: (atributo) => `Escríbelo entre comillas: ${atributo}="…"`,
  numero: (atributo) => `Escríbelo entre llaves: ${atributo}={6}`,
  'texto-o-numero': (atributo) =>
    `Escríbelo entre comillas o, si es un número, entre llaves: ${atributo}={6}`,
  logico: (atributo) => `Escríbelo solo, sin valor: ${atributo}`,
  lista: (atributo) => `Escríbela entre llaves: ${atributo}={['ms-…', 'ms-…']}`,
};

const QUE_ESPERA: Readonly<Record<ClaseDeValor, string>> = {
  texto: 'un texto',
  numero: 'un número',
  'texto-o-numero': 'un texto o un número',
  logico: 'un sí o un no',
  lista: 'una lista',
};

function defectosDeAtributos(
  aparicion: Aparicion,
  admitidos: Readonly<Record<string, Atributo>>,
): DefectoDeTexto[] {
  const { componente, atributos, linea } = aparicion;
  const etiqueta = `<${componente}>`;
  const defectos: DefectoDeTexto[] = [];
  for (const [nombre, atributo] of Object.entries(admitidos)) {
    const valor = atributos[nombre];
    if (valor === undefined) {
      if (atributo.obligatorio) {
        defectos.push({
          linea,
          que: `${etiqueta} no dice «${nombre}»`,
          arreglo: atributo.siFalta ?? `Añade ${nombre}="…"`,
        });
      }
    } else if (valor === null) {
      defectos.push({
        linea,
        que: `${etiqueta} calcula «${nombre}» al ejecutarse y no se puede comprobar`,
        arreglo: 'Escribe el valor tal cual, sin expresiones',
      });
    } else if (!esDeClase(valor, atributo.clase)) {
      defectos.push({
        linea,
        que: `${etiqueta} espera ${QUE_ESPERA[atributo.clase]} en «${nombre}»`,
        arreglo: COMO_SE_ESCRIBE[atributo.clase](nombre),
      });
    } else if (atributo.valores !== undefined && !atributo.valores.some((admitido) => admitido === valor)) {
      defectos.push({
        linea,
        que: `${etiqueta} no admite «${String(valor)}» en «${nombre}»`,
        arreglo: `Usa uno de estos valores: ${atributo.valores.join(', ')}`,
      });
    }
  }
  const nombres = Object.keys(admitidos);
  for (const nombre of Object.keys(atributos)) {
    if (nombre in admitidos) continue;
    defectos.push({
      linea,
      que: `${etiqueta} no admite «${nombre}»`,
      arreglo:
        nombres.length === 0
          ? `Quítalo: ${etiqueta} no lleva atributos`
          : `Quítalo o corrige su nombre: ${etiqueta} admite ${enumerar(nombres)}`,
    });
  }
  return defectos;
}

function texto(atributos: Aparicion['atributos'], nombre: string): string | null {
  const valor = atributos[nombre];
  return typeof valor === 'string' ? valor : null;
}

/** Adónde apunta cada componente y por qué. Los que no apuntan a nada no están. */
function destinosDe(
  { componente, atributos }: Aparicion,
  hitosPropios: ReadonlySet<string>,
): readonly (readonly [Motivo, Elemento])[] {
  const id = texto(atributos, 'id');
  const hito = (cual: string): readonly [Motivo, Elemento] => [
    hitosPropios.has(cual) ? 'narra' : 'menciona',
    `hito:${cual}`,
  ];
  const conId = (motivo: Motivo, clase: ClaseDeElemento): readonly (readonly [Motivo, Elemento])[] =>
    id === null ? [] : [[motivo, `${clase}:${id}`]];
  switch (componente) {
    case 'Define':
      return id === null ? [] : [['explica', `termino:${id}`]];
    case 'T':
      return id === null ? [] : [['menciona', `termino:${id}`]];
    case 'F':
      return id === null ? [] : [['cita', `recurso:${id}`]];
    case 'C': {
      const a = texto(atributos, 'a');
      if (id === null) return [];
      return [['menciona', a === null ? `capitulo:${id}` : `seccion:${id}#${a}`]];
    }
    case 'Hito':
      return id === null ? [] : [hito(id)];
    case 'Cronologia': {
      const hitos = atributos['hitos'];
      return Array.isArray(hitos) ? hitos.map((cual) => hito(String(cual))) : [];
    }
    case 'Lamina': {
      const pieza = texto(atributos, 'pieza');
      if (id === null) return [];
      return [
        ['muestra', `lamina:${id}`],
        ...(pieza === null ? [] : [['muestra', `pieza:${id}#${pieza}`] as const]),
      ];
    }
    case 'Diseccion':
      return conId('muestra', 'diseccion');
    case 'RayosX':
      return conId('muestra', 'rayosx');
    case 'Secuencia':
      return conId('muestra', 'secuencia');
    case 'Ecuacion':
      return conId('muestra', 'ecuacion');
    case 'Medicion':
      return conId('muestra', 'medicion');
    case 'Ejecucion':
      return conId('ejecuta', 'ejemplo');
    case 'Laboratorio':
      return conId('ejecuta', 'laboratorio');
    case 'Instrumento':
      return conId('ejecuta', 'instrumento');
    case 'Codigo':
    case 'Salida': {
      const ejemplo = texto(atributos, 'ejemplo');
      return ejemplo === null
        ? []
        : [[componente === 'Codigo' ? 'muestra' : 'ejecuta', `ejemplo:${ejemplo}`]];
    }
    case 'Mito': {
      const n = atributos['n'];
      return typeof n === 'number' ? [['refuta', `mito:${n}`]] : [];
    }
    default:
      return [];
  }
}

/** Predicciones y ejercicios: tienen dirección propia dentro del capítulo. */
const INCRUSTABLES = {
  Predice: { clase: 'prediccion', nombre: 'una predicción', titulo: 'pregunta' },
  Ejercicio: { clase: 'ejercicio', nombre: 'un ejercicio', titulo: 'titulo' },
} as const;

function esIncrustable(componente: string): componente is keyof typeof INCRUSTABLES {
  return componente in INCRUSTABLES;
}

export function aportaCapitulo(
  id: IdCapitulo,
  plan: PlanDeCapitulo | null,
  secciones: readonly Seccion[],
  apariciones: readonly Aparicion[],
): TextoAportado {
  const capitulo: Elemento = `capitulo:${id}`;
  const hitosPropios = new Set<string>(plan?.hitos ?? []);
  const apartados = secciones.map(({ id: seccion }): Elemento => `seccion:${seccion}`);
  const conexiones: Conexion[] = apartados.map((seccion) => ({
    desde: capitulo,
    hacia: seccion,
    motivo: 'contiene',
  }));
  // Un capítulo escrito tiene su página aunque el plan aún no lo recoja; si falta en el plan, se avisa aparte.
  const elementos: Elemento[] = [capitulo, ...apartados];
  const incrustados: (readonly [Elemento, string])[] = [];
  const defectos: DefectoDeTexto[] = [];
  const vistos = new Map<string, number>();
  const lineas = new Map<string, number>();
  const anotar = (conexion: Conexion, linea: number): void => {
    conexiones.push(conexion);
    const clave = claveDe(conexion);
    if (!lineas.has(clave)) lineas.set(clave, linea);
  };

  for (const aparicion of apariciones) {
    const { componente, atributos, seccion, linea } = aparicion;
    // Las etiquetas en minúscula son HTML: no son componentes del libro.
    if (/^\p{Ll}/u.test(componente)) continue;
    const admitidos = COMPONENTES[componente];
    if (admitidos === undefined) {
      defectos.push({
        linea,
        que: `<${componente}> no es un componente del libro`,
        arreglo: 'Corrige el nombre; la lista está en docs/guias/componentes/README.md',
      });
      continue;
    }
    defectos.push(...defectosDeAtributos(aparicion, admitidos));
    const desde: Elemento = seccion === null ? capitulo : `seccion:${seccion}`;
    for (const [motivo, hacia] of destinosDe(aparicion, hitosPropios))
      anotar({ desde, hacia, motivo }, linea);

    if (!esIncrustable(componente)) continue;
    const { clase, nombre, titulo } = INCRUSTABLES[componente];
    const propio = texto(atributos, 'id');
    if (propio === null) continue;
    if (!esNombreEstable(propio)) {
      defectos.push({
        linea,
        que: `El id «${propio}» no sirve como dirección`,
        arreglo: 'Usa minúsculas sin tildes, cifras y guiones, como «que-imprime»',
      });
      continue;
    }
    const anterior = vistos.get(`${clase}:${propio}`);
    if (anterior !== undefined) {
      defectos.push({
        linea,
        que: `Ya hay ${nombre} «${propio}» en la línea ${anterior}`,
        arreglo: 'Dale otro id; el id sirve de dirección y no puede repetirse',
      });
      continue;
    }
    vistos.set(`${clase}:${propio}`, linea);
    const elemento: Elemento = `${clase}:${id}/${propio}`;
    elementos.push(elemento);
    anotar({ desde, hacia: elemento, motivo: 'contiene' }, linea);
    incrustados.push([elemento, texto(atributos, titulo) ?? '']);
    const ejemplo = texto(atributos, 'ejemplo');
    if (ejemplo !== null) anotar({ desde: elemento, hacia: `ejemplo:${ejemplo}`, motivo: 'ejecuta' }, linea);
  }
  return {
    ...aportacion(elementos, conexiones),
    incrustados,
    defectos,
    lineaDe: (conexion) => lineas.get(claveDe(conexion)) ?? null,
  };
}
