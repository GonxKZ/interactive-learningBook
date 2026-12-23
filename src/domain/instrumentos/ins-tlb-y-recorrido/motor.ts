/**
 * Una TLB de un solo nivel, totalmente asociativa, delante de unas tablas de cuatro niveles, y un bucle que lee
 * enteros. Se cuentan lecturas de memoria: una si la traducción está, cinco si no.
 */
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';
import type { Motor, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  ENTEROS_POR_PAGINA,
  cuantasPaginas,
  cuantosAccesos,
  leerAcceso,
  nombreDe,
  seguidosEnLaPagina,
} from './recorrido.ts';
import type { Acceso, Recorrido } from './recorrido.ts';

export const LECTURAS_POR_RECORRIDO = 4;

export interface Configuracion {
  /** Cuántas traducciones caben. */
  readonly entradas: number;
  readonly reemplazo: 'la-mas-antigua' | 'al-azar';
  /** Decide a quién se echa cuando se elige al azar. */
  readonly semilla: number;
  readonly recorrido: Recorrido;
}

interface Entrada {
  readonly pagina: number;
  readonly marco: number;
  /** Número de la última lectura que la usó. */
  readonly usada: number;
}

interface Ultimo extends Acceso {
  readonly acierto: boolean;
  /** Lugar de la entrada que ha servido, contando desde 0. */
  readonly hueco: number;
}

/** Las lecturas seguidas de una misma página, hasta que el bucle pasa a otra. */
export interface Visita {
  readonly pagina: number;
  readonly leidas: number;
  readonly fallos: number;
}

export interface Estado {
  readonly reemplazo: Configuracion['reemplazo'];
  readonly recorrido: Recorrido;
  readonly azar: Azar;
  readonly entradas: readonly (Entrada | null)[];
  /** Lecturas del programa que ya se han hecho. */
  readonly hechos: number;
  readonly fallos: number;
  /** Lecturas de memoria, contando las de las tablas. */
  readonly lecturas: number;
  /** Por dónde ha ido el bucle, en orden. */
  readonly visitas: readonly Visita[];
  readonly ultimo: Ultimo | null;
}

export type Accion =
  /** La lectura que toca. */
  | { readonly tipo: 'leer' }
  /** La que toca y todas las que la siguen en su misma página. */
  | { readonly tipo: 'seguir' }
  /** Lo que pasa al cambiar de proceso si las entradas no llevan identificador. */
  | { readonly tipo: 'vaciar' }
  | { readonly tipo: 'invalidar'; readonly pagina: number };

export type Suceso =
  | {
      readonly tipo: 'acierto';
      readonly nombre: string;
      readonly pagina: number;
      readonly hueco: number;
      readonly cuantos: number;
    }
  | { readonly tipo: 'fallo'; readonly nombre: string; readonly pagina: number }
  | { readonly tipo: 'recorre'; readonly pagina: number; readonly marco: number }
  | {
      readonly tipo: 'apunta';
      readonly pagina: number;
      readonly hueco: number;
      readonly echada: number | null;
      readonly alAzar: boolean;
    }
  | { readonly tipo: 'vacia'; readonly cuantas: number }
  | { readonly tipo: 'ya-vacia' }
  | { readonly tipo: 'invalida'; readonly pagina: number; readonly hueco: number }
  | { readonly tipo: 'no-estaba'; readonly pagina: number }
  | { readonly tipo: 'terminado' };

/** Lo que dicen las tablas. Los marcos no guardan ningún orden, como en una máquina que lleva un rato en marcha. */
const marcoDe = (pagina: number): number => (37 + 57 * pagina) % 256;

const conEspacios = (numero: number): string => {
  const cifras = String(numero);
  return cifras.length < 5 ? cifras : cifras.replaceAll(/\B(?=(?:\d{3})+$)/gu, '\u202F');
};
export const hueco = (lugar: number): string => `tlb/hueco-${lugar + 1}`;
export const idDePagina = (pagina: number): string => `pagina-${pagina}`;
const estaTerminado = ({ recorrido, hechos }: Estado): boolean => hechos >= cuantosAccesos(recorrido);
const lugarDe = ({ entradas }: Estado, pagina: number): number =>
  entradas.findIndex((entrada) => entrada?.pagina === pagina);

/** Las visitas con unas lecturas más. Si el bucle sigue en la misma página, es la misma visita. */
function apuntar(
  visitas: readonly Visita[],
  pagina: number,
  leidas: number,
  fallos: number,
): readonly Visita[] {
  const ultima = visitas.at(-1);
  if (ultima?.pagina !== pagina) return [...visitas, { pagina, leidas, fallos }];
  return [
    ...visitas.slice(0, -1),
    { pagina, leidas: ultima.leidas + leidas, fallos: ultima.fallos + fallos },
  ];
}

/** El lugar de la entrada que lleva más tiempo sin usarse. Solo se pregunta cuando no queda ninguno libre. */
const laMasAntigua = (entradas: Estado['entradas']): number =>
  entradas.reduce(
    (vieja, entrada, lugar) => ((entrada?.usada ?? 0) < (entradas[vieja]?.usada ?? 0) ? lugar : vieja),
    0,
  );

function elegirLugar({ entradas, reemplazo, azar }: Estado): { readonly lugar: number; readonly azar: Azar } {
  const libre = entradas.indexOf(null);
  if (libre >= 0) return { lugar: libre, azar };
  if (reemplazo === 'la-mas-antigua') return { lugar: laMasAntigua(entradas), azar };
  const tirada = tirarEntero(azar, 0, entradas.length - 1);
  return { lugar: tirada.valor, azar: tirada.azar };
}

const conEntrada = (estado: Estado, lugar: number, entrada: Entrada | null): Estado['entradas'] =>
  estado.entradas.map((otra, sitio) => (sitio === lugar ? entrada : otra));

/** Lee una vez, y si la traducción no está, va a buscarla. */
function leerUna(estado: Estado): { readonly estado: Estado; readonly sucesos: readonly Suceso[] } {
  const acceso = leerAcceso(estado.recorrido, estado.hechos);
  const { nombre, pagina } = acceso;
  const marco = marcoDe(pagina);
  const entrada: Entrada = { pagina, marco, usada: estado.hechos };
  const encontrada = lugarDe(estado, pagina);
  if (encontrada >= 0) {
    return {
      estado: {
        ...estado,
        entradas: conEntrada(estado, encontrada, entrada),
        hechos: estado.hechos + 1,
        lecturas: estado.lecturas + 1,
        visitas: apuntar(estado.visitas, pagina, 1, 0),
        ultimo: { ...acceso, acierto: true, hueco: encontrada },
      },
      sucesos: [{ tipo: 'acierto', nombre, pagina, hueco: encontrada, cuantos: 1 }],
    };
  }
  const { lugar, azar } = elegirLugar(estado);
  return {
    estado: {
      ...estado,
      azar,
      entradas: conEntrada(estado, lugar, entrada),
      hechos: estado.hechos + 1,
      fallos: estado.fallos + 1,
      lecturas: estado.lecturas + LECTURAS_POR_RECORRIDO + 1,
      visitas: apuntar(estado.visitas, pagina, 1, 1),
      ultimo: { ...acceso, acierto: false, hueco: lugar },
    },
    sucesos: [
      { tipo: 'fallo', nombre, pagina },
      { tipo: 'recorre', pagina, marco },
      {
        tipo: 'apunta',
        pagina,
        hueco: lugar,
        echada: estado.entradas[lugar]?.pagina ?? null,
        alAzar: estado.reemplazo === 'al-azar',
      },
    ],
  };
}

/** Lee todo lo que queda de la página en la que se está. De la segunda en adelante, todas aciertan. */
function leerPagina(estado: Estado): { readonly estado: Estado; readonly sucesos: readonly Suceso[] } {
  const seguidos = seguidosEnLaPagina(estado.recorrido, estado.hechos);
  const primera = leerUna(estado);
  const { ultimo } = primera.estado;
  if (seguidos === 1 || ultimo === null) return primera;
  const { hueco: lugar, pagina } = ultimo;
  const final = estado.hechos + seguidos - 1;
  const acceso = leerAcceso(estado.recorrido, final);
  const aciertos: Suceso = {
    tipo: 'acierto',
    nombre: acceso.nombre,
    pagina,
    hueco: lugar,
    cuantos: ultimo.acierto ? seguidos : seguidos - 1,
  };
  return {
    estado: {
      ...primera.estado,
      entradas: conEntrada(primera.estado, lugar, { pagina, marco: marcoDe(pagina), usada: final }),
      hechos: final + 1,
      lecturas: primera.estado.lecturas + seguidos - 1,
      visitas: apuntar(primera.estado.visitas, pagina, seguidos - 1, 0),
      ultimo: { ...acceso, acierto: true, hueco: lugar },
    },
    sucesos: ultimo.acierto ? [aciertos] : [...primera.sucesos, aciertos],
  };
}

function reducir(
  estado: Estado,
  accion: Accion,
): { readonly estado: Estado; readonly sucesos: readonly Suceso[] } {
  if (accion.tipo === 'vaciar') {
    const cuantas = estado.entradas.filter((entrada) => entrada !== null).length;
    if (cuantas === 0) return { estado, sucesos: [{ tipo: 'ya-vacia' }] };
    return {
      estado: { ...estado, entradas: estado.entradas.map(() => null) },
      sucesos: [{ tipo: 'vacia', cuantas }],
    };
  }
  if (accion.tipo === 'invalidar') {
    const { pagina } = accion;
    const lugar = lugarDe(estado, pagina);
    if (lugar < 0) return { estado, sucesos: [{ tipo: 'no-estaba', pagina }] };
    return {
      estado: { ...estado, entradas: conEntrada(estado, lugar, null) },
      sucesos: [{ tipo: 'invalida', pagina, hueco: lugar }],
    };
  }
  if (estaTerminado(estado)) return { estado, sucesos: [{ tipo: 'terminado' }] };
  return accion.tipo === 'leer' ? leerUna(estado) : leerPagina(estado);
}

function siguiente(estado: Estado): Accion | null {
  if (estaTerminado(estado)) return null;
  const { pagina } = leerAcceso(estado.recorrido, estado.hechos);
  const quedan = seguidosEnLaPagina(estado.recorrido, estado.hechos);
  return { tipo: quedan > 1 && lugarDe(estado, pagina) >= 0 ? 'seguir' : 'leer' };
}

function describir(accion: Accion, estado: Estado): string {
  if (accion.tipo === 'vaciar') return 'Vacía la TLB';
  if (accion.tipo === 'invalidar') return `Invalida la página ${accion.pagina}`;
  if (estaTerminado(estado)) return 'No queda nada que leer';
  const { nombre, pagina } = leerAcceso(estado.recorrido, estado.hechos);
  const quedan = seguidosEnLaPagina(estado.recorrido, estado.hechos);
  return accion.tipo === 'seguir' && quedan > 1
    ? `Lee los ${conEspacios(quedan)} enteros que quedan en la página ${pagina}`
    : `Lee \`${nombre}\`, en la página ${pagina}`;
}

const DIRECCION = ['direccion', 'direccion/pagina', 'direccion/byte'];
const LECTURAS = ['cuenta', 'cuenta/lecturas'];

function narrar(suceso: Suceso): { readonly texto: string; readonly piezas?: readonly string[] } {
  switch (suceso.tipo) {
    case 'acierto': {
      const { nombre, pagina, cuantos } = suceso;
      const sitio = suceso.hueco + 1;
      return {
        texto:
          cuantos === 1
            ? `\`${nombre}\` acierta. La traducción de la página ${pagina} está en el hueco ${sitio} y basta una lectura, la del dato.`
            : `Los ${conEspacios(cuantos)} enteros que quedan en la página ${pagina} aciertan. La traducción ya está en el hueco ${sitio}, y cada uno cuesta una lectura.`,
        piezas: [...DIRECCION, hueco(suceso.hueco), idDePagina(pagina), ...LECTURAS, 'cuenta/aciertos'],
      };
    }
    case 'fallo':
      return {
        texto: `La página ${suceso.pagina} no está en la TLB, así que \`${suceso.nombre}\` es un fallo de TLB.`,
        piezas: [...DIRECCION, idDePagina(suceso.pagina), 'cuenta/fallos'],
      };
    case 'recorre':
      return {
        texto: `Se leen cuatro entradas de las tablas, una detrás de otra, y dicen que la página ${suceso.pagina} está en el marco ${suceso.marco}.`,
        piezas: ['tablas', ...LECTURAS],
      };
    case 'apunta': {
      const { pagina, echada, alAzar } = suceso;
      const motivo = alAzar ? 'elegida al azar' : 'la que llevaba más tiempo sin usarse';
      const principio = `La traducción de la página ${pagina} se apunta en el hueco ${suceso.hueco + 1}`;
      return {
        texto:
          echada === null
            ? `${principio}, que estaba libre, y se lee el dato.`
            : `${principio}. Para hacerle sitio se borra la de la página ${echada}, ${motivo}, y se lee el dato.`,
        piezas: ['tlb', hueco(suceso.hueco), ...(echada === null ? [] : [idDePagina(echada)])],
      };
    }
    case 'vacia':
      return {
        texto: `La TLB se vacía, como al pasar a otro proceso sin identificadores. ${
          suceso.cuantas === 1 ? 'Se pierde 1 traducción' : `Se pierden ${suceso.cuantas} traducciones`
        }.`,
      };
    case 'ya-vacia':
      return { texto: 'La TLB ya estaba vacía, así que no se pierde nada.' };
    case 'invalida':
      return {
        texto: `Se borra del hueco ${suceso.hueco + 1} la traducción de la página ${suceso.pagina}. La tabla no cambia, y la próxima lectura de esa página será un fallo.`,
        piezas: ['tlb', hueco(suceso.hueco), idDePagina(suceso.pagina)],
      };
    case 'no-estaba':
      return { texto: `La página ${suceso.pagina} no está en la TLB, así que no hay nada que borrar.` };
    case 'terminado':
      return { texto: 'El bucle ya ha leído todo lo que tenía que leer.' };
  }
}

function examinarHueco(estado: Estado, id: string, lugar: number): PiezaViva | null {
  const entrada = estado.entradas[lugar];
  if (entrada === undefined) return null;
  const base = { id, padre: 'tlb', nombre: `Hueco ${lugar + 1}`, partes: [] };
  if (entrada === null) {
    return {
      ...base,
      valor: 'vacío',
      explicacion: 'Aquí cabe una traducción más sin echar a nadie.',
      relaciones: [],
    };
  }
  const seIria =
    estado.reemplazo === 'la-mas-antigua' &&
    !estado.entradas.includes(null) &&
    laMasAntigua(estado.entradas) === lugar;
  return {
    ...base,
    valor: `página ${entrada.pagina}, marco ${entrada.marco}`,
    explicacion: seIria
      ? 'Una traducción guardada. Es la que lleva más tiempo sin usarse, así que será la siguiente en salir.'
      : 'Una traducción guardada. Mientras siga aquí, leer en esa página no obliga a mirar las tablas.',
    relaciones: [
      { tipo: 'copia', hacia: 'tablas', explicacion: 'Repite lo que decía la entrada del último nivel.' },
    ],
  };
}

function examinarPagina(estado: Estado, id: string, pagina: number): PiezaViva | null {
  const { recorrido, visitas } = estado;
  if (pagina >= cuantasPaginas(recorrido)) return null;
  const lugar = lugarDe(estado, pagina);
  const suyas = visitas.filter((visita) => visita.pagina === pagina);
  const sumar = (cual: 'leidas' | 'fallos'): string =>
    conEspacios(suyas.reduce((suma, visita) => suma + visita[cual], 0));
  const primero = pagina * ENTEROS_POR_PAGINA;
  return {
    id,
    padre: null,
    nombre: `La página ${pagina}`,
    valor: lugar < 0 ? 'su traducción no está en la TLB' : `su traducción está en el hueco ${lugar + 1}`,
    explicacion: `Son 4096 bytes seguidos de los datos, y empieza en \`${nombreDe(recorrido, primero)}\`. ${
      lugar < 0
        ? 'La próxima lectura que caiga en ella tendrá que mirar las tablas.'
        : 'Mientras la traducción siga ahí, leer en ella cuesta una lectura de memoria.'
    }`,
    cifras: [
      { nombre: 'Lecturas del bucle', valor: sumar('leidas'), categoria: 'implementacion' },
      { nombre: 'Han fallado', valor: sumar('fallos'), categoria: 'implementacion' },
    ],
    partes: [],
    relaciones:
      lugar < 0
        ? []
        : [
            {
              tipo: 'necesita',
              hacia: hueco(lugar),
              explicacion: 'Aquí está apuntado en qué marco se encuentra.',
            },
          ],
  };
}

function examinarDireccion({ ultimo }: Estado, id: string): PiezaViva | null {
  const parte = { padre: 'direccion', partes: [] };
  switch (id) {
    case 'direccion':
      return {
        id,
        padre: null,
        nombre: 'Lo que se acaba de leer',
        valor: ultimo === null ? 'todavía ninguna' : `\`${ultimo.nombre}\``,
        explicacion: 'La última lectura del bucle. Su dirección se parte en página y posición.',
        partes: ['direccion/pagina', 'direccion/byte'],
        relaciones: [],
      };
    case 'direccion/pagina':
      return {
        ...parte,
        id,
        nombre: 'Página',
        valor: String(ultimo?.pagina ?? 'ninguna'),
        explicacion: 'Lo único que hay que traducir. Es lo que se compara con todas las entradas de la TLB.',
        relaciones: [
          {
            tipo: 'alimenta',
            hacia: 'tlb',
            explicacion: 'Se busca este número en todos los huecos a la vez.',
          },
        ],
      };
    case 'direccion/byte':
      return {
        ...parte,
        id,
        nombre: 'Posición en la página',
        valor: String(ultimo?.byte ?? 'ninguna'),
        explicacion: 'De 0 a 4095. No se traduce, porque en el marco está en la misma posición.',
        relaciones: [],
      };
    default:
      return null;
  }
}

function examinarCuenta({ hechos, fallos, lecturas }: Estado, id: string): PiezaViva | null {
  const parte = { padre: 'cuenta', partes: [], relaciones: [] };
  switch (id) {
    case 'cuenta': {
      const media = String(Math.round((1000 * lecturas) / Math.max(hechos, 1)) / 1000).replace('.', ',');
      return {
        id,
        padre: null,
        nombre: 'La cuenta',
        valor: `${media} lecturas de memoria por entero`,
        explicacion:
          'Cuántas veces se va a la memoria, de media, para leer un entero. Lo mejor posible es una.',
        partes: ['cuenta/aciertos', 'cuenta/fallos', 'cuenta/lecturas'],
        relaciones: [],
      };
    }
    case 'cuenta/aciertos':
      return {
        ...parte,
        id,
        nombre: 'Aciertos',
        valor: conEspacios(hechos - fallos),
        explicacion: 'Lecturas del bucle que han encontrado su traducción en la TLB.',
      };
    case 'cuenta/fallos':
      return {
        ...parte,
        id,
        nombre: 'Fallos',
        valor: conEspacios(fallos),
        explicacion: 'Lecturas del bucle que han tenido que recorrer las tablas.',
      };
    case 'cuenta/lecturas':
      return {
        ...parte,
        id,
        nombre: 'Lecturas de memoria',
        valor: conEspacios(lecturas),
        explicacion: 'Una por cada entero y cuatro más por cada fallo.',
      };
    default:
      return null;
  }
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'tlb') {
    const ocupados = estado.entradas.filter((entrada) => entrada !== null).length;
    return {
      id,
      padre: null,
      nombre: 'La TLB',
      valor: `${ocupados} de ${estado.entradas.length} huecos ocupados`,
      explicacion: 'Las últimas traducciones usadas. Cualquier página puede estar en cualquier hueco.',
      partes: estado.entradas.map((_, lugar) => hueco(lugar)),
      relaciones: [],
    };
  }
  if (id === 'tablas') {
    return {
      id,
      padre: null,
      nombre: 'Las tablas de páginas',
      valor: estado.fallos === 1 ? 'recorridas 1 vez' : `recorridas ${conEspacios(estado.fallos)} veces`,
      explicacion:
        'Están en la memoria y tienen la traducción de todas las páginas. Mirarlas cuesta cuatro lecturas.',
      partes: [],
      relaciones: [
        {
          tipo: 'alimenta',
          hacia: 'tlb',
          explicacion: 'Lo que se encuentra aquí queda apuntado para la próxima vez.',
        },
      ],
    };
  }
  const pagina = /^pagina-(0|[1-9]\d*)$/u.exec(id)?.[1];
  if (pagina !== undefined) return examinarPagina(estado, id, Number(pagina));
  const lugar = /^tlb\/hueco-([1-9]\d*)$/u.exec(id)?.[1];
  if (lugar !== undefined) return examinarHueco(estado, id, Number(lugar) - 1);
  return examinarDireccion(estado, id) ?? examinarCuenta(estado, id);
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-tlb-y-recorrido',
  iniciar: ({ entradas, reemplazo, semilla, recorrido }) => ({
    reemplazo,
    recorrido,
    azar: crearAzar(semilla),
    entradas: Array.from({ length: entradas }, () => null),
    hechos: 0,
    fallos: 0,
    lecturas: 0,
    visitas: [],
    ultimo: null,
  }),
  reducir,
  siguiente,
  describir,
  narrar,
  reloj: {
    momento: ({ lecturas }) => lecturas,
    describir: (momento) => `${conEspacios(momento)} ${momento === 1 ? 'lectura' : 'lecturas'} de memoria`,
  },
  piezas: ({ recorrido }) => [
    'direccion',
    'tlb',
    'tablas',
    ...Array.from({ length: cuantasPaginas(recorrido) }, (_, pagina) => idDePagina(pagina)),
    'cuenta',
  ],
  examinar,
  invariantes: [
    {
      nombre: 'las lecturas de memoria son una por cada entero y cuatro más por cada fallo',
      seCumple: ({ hechos, fallos, lecturas }) => lecturas === hechos + LECTURAS_POR_RECORRIDO * fallos,
    },
    {
      nombre: 'lo que se apunta de cada página suma todas las lecturas del bucle y todos los fallos',
      seCumple: ({ hechos, fallos, visitas }) =>
        visitas.reduce((suma, { leidas }) => suma + leidas, 0) === hechos &&
        visitas.reduce((suma, visita) => suma + visita.fallos, 0) === fallos,
    },
    {
      nombre: 'ninguna página tiene dos entradas en la TLB',
      seCumple: ({ entradas }) => {
        const paginas = entradas.flatMap((entrada) => entrada?.pagina ?? []);
        return new Set(paginas).size === paginas.length;
      },
    },
    {
      nombre: 'cada traducción guardada es la que dicen las tablas',
      seCumple: ({ entradas }) =>
        entradas.every((entrada) => entrada === null || entrada.marco === marcoDe(entrada.pagina)),
    },
  ],
};
