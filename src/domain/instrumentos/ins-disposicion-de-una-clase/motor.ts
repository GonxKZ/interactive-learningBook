/**
 * El compilador coloca los miembros de una clase uno detrás de otro, por el orden en que están escritos, y al final redondea
 * el tamaño. Quien lee los cambia de sitio y de tipo, y los hace estáticos.
 */
import type { IdPieza } from '../../compartido/identificadores.ts';
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';
import type { Motor, Narracion, PiezaViva, Transicion } from '../../laboratorios/nucleo/motor.ts';
import type { Colocacion } from '../../laboratorios/lab04/comun/disposicion.ts';
import { colocar, huecosDe, NOMBRE, sinUsar, TIPOS } from './clase.ts';
import type { Hueco, Miembro, Objeto, Tipo } from './clase.ts';

export interface Configuracion {
  /** En el orden en que están escritos. */
  readonly miembros: readonly Miembro[];
}
export interface Estado extends Configuracion {
  /** Cuántos ha mirado ya el compilador. */
  readonly van: number;
  /** Ha acabado, y el tamaño es el definitivo. */
  readonly cerrada: boolean;
}

export type Accion =
  | { readonly tipo: 'seguir' }
  | { readonly tipo: 'subir' | 'otro-tipo' | 'alternar'; readonly miembro: string };

interface Cambio {
  readonly miembro: Miembro;
  /** Lo que medía y lo que mide, si ya se sabía. */
  readonly media: number | null;
  readonly mide: number | null;
}
export type Suceso =
  | ({ readonly cambian: readonly IdPieza[] } & (
      | { readonly tipo: 'colocado'; readonly miembro: Miembro; readonly colocacion: Colocacion }
      | { readonly tipo: 'estatico'; readonly miembro: Miembro }
      | {
          readonly tipo: 'cerrada';
          readonly mide: number;
          readonly sobran: number;
          readonly alineacion: number;
        }
      | ({ readonly tipo: 'subido'; readonly delanteDe: string } & Cambio)
      | ({ readonly tipo: 'cambiado' } & Cambio)
      | ({ readonly tipo: 'alternado' } & Cambio)
    ))
  | { readonly tipo: 'no-procede'; readonly porque: string };

export const objetoDe = ({ miembros, van, cerrada }: Estado): Objeto => colocar(miembros, van, cerrada);

/* Lo que se puede hacer ------------------------------------------------------------------------------------ */

const siguienteTipo = (tipo: Tipo): Tipo => TIPOS[(TIPOS.indexOf(tipo) + 1) % TIPOS.length] ?? 'bool';

/** Con otro tipo se quita lo que llevara delante, que no vale para todos. */
const conOtroTipo = ({ nombre, tipo, estatico }: Miembro): Miembro => {
  const nuevo = siguienteTipo(tipo);
  return { nombre, tipo: nuevo, ...(estatico === true && nuevo !== 'Vacia' && { estatico }) };
};
/** A una `Vacia` se le pone `[[no_unique_address]]`, y a los demás, `static`. */
const alternado = ({ nombre, tipo, estatico, sinSitio }: Miembro): Miembro =>
  tipo === 'Vacia'
    ? { nombre, tipo, ...(sinSitio !== true && { sinSitio: true }) }
    : { nombre, tipo, ...(estatico !== true && { estatico: true }) };

type Hecho = { readonly estado: Estado; readonly suceso: SinCambios } | string;
type SinCambios = Suceso extends infer Uno
  ? Uno extends { readonly cambian: unknown }
    ? Omit<Uno, 'cambian'>
    : never
  : never;

function seguir(estado: Estado): Hecho {
  const { miembros, van, cerrada } = estado;
  if (cerrada) return 'Ya están todos en su sitio.';
  const miembro = miembros[van];
  if (miembro === undefined) {
    const despues = { ...estado, cerrada: true };
    const objeto = objetoDe(despues);
    const mide = objeto.mide ?? objeto.ocupa;
    return {
      estado: despues,
      suceso: { tipo: 'cerrada', mide, sobran: mide - objeto.ocupa, alineacion: objeto.alineacion },
    };
  }
  const despues = { ...estado, van: van + 1 };
  const colocacion = objetoDe(despues).colocados.at(-1);
  return {
    estado: despues,
    suceso:
      miembro.estatico === true || colocacion === undefined
        ? { tipo: 'estatico', miembro }
        : { tipo: 'colocado', miembro, colocacion },
  };
}

function cambiar(estado: Estado, accion: Exclude<Accion, { tipo: 'seguir' }>): Hecho {
  const { miembros } = estado;
  const lugar = miembros.findIndex(({ nombre }) => nombre === accion.miembro);
  const miembro = miembros[lugar];
  if (miembro === undefined) return `La clase no tiene ningún miembro que se llame \`${accion.miembro}\`.`;
  const media = objetoDe(estado).mide;
  const con = (nuevos: readonly Miembro[]): { readonly estado: Estado; readonly mide: number | null } => {
    const despues = { ...estado, miembros: nuevos };
    return { estado: despues, mide: objetoDe(despues).mide };
  };
  if (accion.tipo === 'subir') {
    const deEncima = miembros[lugar - 1];
    if (deEncima === undefined) return `\`${miembro.nombre}\` ya es el primero.`;
    const hecho = con(miembros.with(lugar - 1, miembro).with(lugar, deEncima));
    return {
      estado: hecho.estado,
      suceso: { tipo: 'subido', miembro, delanteDe: deEncima.nombre, media, mide: hecho.mide },
    };
  }
  const nuevo = accion.tipo === 'otro-tipo' ? conOtroTipo(miembro) : alternado(miembro);
  const hecho = con(miembros.with(lugar, nuevo));
  return {
    estado: hecho.estado,
    suceso: {
      tipo: accion.tipo === 'otro-tipo' ? 'cambiado' : 'alternado',
      miembro: nuevo,
      media,
      mide: hecho.mide,
    },
  };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const hecho = accion.tipo === 'seguir' ? seguir(estado) : cambiar(estado, accion);
  if (typeof hecho === 'string') return { estado, sucesos: [{ tipo: 'no-procede', porque: hecho }] };
  const { estado: despues, suceso } = hecho;
  const cambian = [...new Set([...todas(estado), ...todas(despues)])].filter((id) =>
    haCambiado(examinar(estado, id), examinar(despues, id)),
  );
  return { estado: despues, sucesos: [{ ...suceso, cambian }] };
}

/* Lo que se cuenta ------------------------------------------------------------------------------------------- */

const enBytes = (cuantos: number): string => `${cuantos} ${cuantos === 1 ? 'byte' : 'bytes'}`;
const MIDEN: Readonly<Record<Tipo, number>> = { bool: 1, short: 2, int: 4, double: 8, Vacia: 1 };
const articulo = (tipo: Tipo): string => `${tipo === 'Vacia' ? 'una' : 'un'} \`${tipo}\``;

function contarDondeVa({ miembro, colocacion }: Extract<Suceso, { tipo: 'colocado' }>): string {
  const { nombre, tipo, sinSitio } = miembro;
  const { antes, desde, alineacion, choques, motivo } = colocacion;
  const byte = desde / 8;
  if (tipo === 'Vacia' && sinSitio === true)
    return choques > 0
      ? `\`${nombre}\` puede compartir su byte, pero no con otra \`Vacia\`. Dos objetos del mismo tipo no pueden estar en la misma dirección, y va al ${byte}.`
      : `\`${nombre}\` no guarda nada, y con \`[[no_unique_address]]\` puede compartir el byte ${byte} con otro. No ocupa sitio.`;
  if (choques > 0)
    return `En el sitio que le tocaba ya hay otra \`Vacia\`, y dos no pueden estar en la misma dirección. \`${nombre}\` va al byte ${byte}.`;
  if (tipo === 'Vacia')
    return `\`${nombre}\` no guarda nada, y aun así se lleva el byte ${byte} para tener su propia dirección.`;
  if (motivo === 'alineado')
    return `\`${nombre}\` es ${articulo(tipo)} y tiene que empezar en un múltiplo de ${alineacion}. Se ${desde - antes === 8 ? 'salta' : 'saltan'} ${enBytes((desde - antes) / 8)}, y va al ${byte}.`;
  return `\`${nombre}\` va al byte ${byte}${byte === 0 ? '' : ', justo detrás de lo anterior'}.`;
}

function contarElTamano({ media, mide }: Cambio): string {
  if (media === null || mide === null) return 'Lo que falta se coloca a partir de aquí.';
  return media === mide
    ? `La clase sigue midiendo ${enBytes(mide)}.`
    : `La clase medía ${enBytes(media)} y ahora mide ${mide}.`;
}

function contarElAlternado({ miembro }: Extract<Suceso, { tipo: 'alternado' }>): string {
  const { nombre, tipo, estatico, sinSitio } = miembro;
  if (tipo === 'Vacia')
    return sinSitio === true
      ? `\`${nombre}\` renuncia a tener una dirección para ella sola.`
      : `\`${nombre}\` vuelve a pedir una dirección para ella sola.`;
  return estatico === true
    ? `Ahora hay un solo \`${nombre}\` para toda la clase, y sale del objeto.`
    : `Cada objeto vuelve a llevar su \`${nombre}\`.`;
}

function contar(suceso: Exclude<Suceso, { tipo: 'no-procede' }>): string {
  switch (suceso.tipo) {
    case 'colocado':
      return contarDondeVa(suceso);
    case 'estatico':
      return `\`${suceso.miembro.nombre}\` es estático. Hay uno para toda la clase, con las variables globales, y en el objeto no ocupa nada.`;
    case 'cerrada':
      if (suceso.sobran === suceso.mide)
        return 'Un objeto sin nada dentro mide 1 byte, para que dos distintos no estén en la misma dirección.';
      return suceso.sobran === 0
        ? `Ocupa ${enBytes(suceso.mide)}, que ya es múltiplo de ${suceso.alineacion}, y así se queda.`
        : `El más exigente pide múltiplos de ${suceso.alineacion}, y el tamaño también tiene que serlo. Se ${suceso.sobran === 1 ? 'añade' : 'añaden'} ${enBytes(suceso.sobran)} al final, y la clase mide ${suceso.mide}.`;
    case 'subido':
      return `\`${suceso.miembro.nombre}\` va ahora delante de \`${suceso.delanteDe}\`. ${contarElTamano(suceso)}`;
    case 'cambiado':
      return `\`${suceso.miembro.nombre}\` es ahora ${articulo(suceso.miembro.tipo)}. ${contarElTamano(suceso)}`;
    case 'alternado':
      return `${contarElAlternado(suceso)} ${contarElTamano(suceso)}`;
  }
}

const narrar = (suceso: Suceso): Narracion =>
  suceso.tipo === 'no-procede' ? { texto: suceso.porque } : { texto: contar(suceso), piezas: suceso.cambian };

function describir(accion: Accion, { miembros, van, cerrada }: Estado): string {
  if (accion.tipo === 'seguir') {
    const toca = miembros[van];
    if (cerrada) return 'Sigue, aunque ya están todos en su sitio';
    return toca === undefined ? 'Redondea el tamaño' : `Coloca \`${toca.nombre}\``;
  }
  const miembro = miembros.find(({ nombre }) => nombre === accion.miembro);
  const nombre = `\`${accion.miembro}\``;
  if (accion.tipo === 'subir') return `Sube ${nombre} un puesto`;
  if (miembro === undefined) return `Cambia ${nombre}, que no está en la clase`;
  if (accion.tipo === 'otro-tipo') return `Que ${nombre} sea ${articulo(siguienteTipo(miembro.tipo))}`;
  if (miembro.tipo === 'Vacia')
    return miembro.sinSitio === true
      ? `Quítale a ${nombre} \`[[no_unique_address]]\``
      : `Ponle a ${nombre} \`[[no_unique_address]]\``;
  return miembro.estatico === true ? `Que ${nombre} no sea estático` : `Que ${nombre} sea estático`;
}

/* Lo que se examina ------------------------------------------------------------------------------------------- */

export type Parte = 'sitio' | 'tipo' | 'delante';
const PARTES: readonly Parte[] = ['sitio', 'delante', 'tipo'];
export const idDeMiembro = (nombre: string): IdPieza => `miembro-${nombre}`;
export const idDeParte = (nombre: string, parte: Parte): IdPieza => `${idDeMiembro(nombre)}/${parte}`;
export const idEnElObjeto = (nombre: string): IdPieza => `objeto/${nombre}`;
/** Los huecos se llaman por el miembro que tienen detrás, que es el que los pide. */
export const idDeHueco = ({ por }: Pick<Hueco, 'por'>): IdPieza => `objeto/hueco-${por ?? 'final'}`;
export const idFuera = (nombre: string): IdPieza => `fuera/${nombre}`;
/** La única función de la clase, que nadie cambia. */
export const FUNCION = 'mover';

const estaFuera = ({ miembros, van }: Estado): readonly Miembro[] =>
  miembros.slice(0, van).filter(({ estatico }) => estatico === true);

const deArriba = ({ miembros }: Estado): readonly IdPieza[] => [
  ...miembros.map(({ nombre }) => idDeMiembro(nombre)),
  'objeto',
  'fuera',
];
const enElObjeto = (estado: Estado): readonly IdPieza[] => {
  const objeto = objetoDe(estado);
  return [
    ...objeto.colocados.map(({ componente }) => idEnElObjeto(componente)),
    ...huecosDe(objeto).map(idDeHueco),
  ];
};
const loDeFuera = (estado: Estado): readonly IdPieza[] =>
  [FUNCION, ...estaFuera(estado).map(({ nombre }) => nombre)].map(idFuera);
const todas = (estado: Estado): readonly IdPieza[] => [
  ...deArriba(estado),
  ...estado.miembros.flatMap(({ nombre }) => PARTES.map((parte) => idDeParte(nombre, parte))),
  ...enElObjeto(estado),
  ...loDeFuera(estado),
];

const loQueLlevaDelante = ({ estatico, sinSitio }: Miembro): string =>
  estatico === true ? '`static`' : sinSitio === true ? '`[[no_unique_address]]`' : 'nada';

function examinarMiembro(estado: Estado, lugar: number): PiezaViva | null {
  const miembro = estado.miembros[lugar];
  if (miembro === undefined) return null;
  const { nombre, tipo } = miembro;
  return {
    id: idDeMiembro(nombre),
    padre: null,
    nombre: `La línea de \`${nombre}\``,
    valor: `${lugar + 1}.ª, ${articulo(tipo)}`,
    explicacion:
      lugar < estado.van
        ? 'El compilador ya ha pasado por ella.'
        : 'El compilador todavía no ha llegado a ella.',
    partes: PARTES.map((parte) => idDeParte(nombre, parte)),
    relaciones: [],
  };
}

function examinarParte(miembro: Miembro, lugar: number, parte: Parte): PiezaViva {
  const { nombre, tipo } = miembro;
  const base = { id: idDeParte(nombre, parte), padre: idDeMiembro(nombre), partes: [], relaciones: [] };
  switch (parte) {
    case 'sitio':
      return {
        ...base,
        nombre: `El orden de \`${nombre}\``,
        valor: `${lugar + 1}.º`,
        explicacion:
          'Los miembros se colocan en el orden en que están escritos, y el compilador no lo cambia.',
      };
    case 'tipo':
      return {
        ...base,
        nombre: `El tipo de \`${nombre}\``,
        valor: `\`${tipo}\``,
        explicacion:
          tipo === 'Vacia'
            ? 'Una clase sin nada dentro. Mide 1 byte para que dos objetos no estén en la misma dirección.'
            : `Mide ${enBytes(MIDEN[tipo])} y puede empezar ${tipo === 'bool' ? 'en cualquiera' : `en un múltiplo de ${MIDEN[tipo]}`}.`,
        termino: 'alineacion',
      };
    case 'delante':
      return {
        ...base,
        nombre: `Lo que lleva delante \`${nombre}\``,
        valor: loQueLlevaDelante(miembro),
        explicacion:
          tipo === 'Vacia'
            ? 'Con `[[no_unique_address]]` puede compartir su byte con otro miembro.'
            : 'Con `static` hay uno para toda la clase, y no está en los objetos.',
        ...(tipo !== 'Vacia' && { termino: 'miembro-estatico' }),
      };
  }
}

function loQuePide({ por }: Hueco, { colocados }: Objeto): string {
  if (por !== null) return `Se saltan para que \`${por}\` empiece donde tiene que empezar.`;
  return colocados.length === 0
    ? 'No hay nada dentro, y aun así cada objeto necesita su propia dirección.'
    : 'Hace falta para que, en un array, el objeto siguiente quede tan bien colocado como este.';
}

function examinarEnElObjeto(estado: Estado, id: IdPieza): PiezaViva | null {
  const objeto = objetoDe(estado);
  const colocado = objeto.colocados.find(({ componente }) => idEnElObjeto(componente) === id);
  const base = { id, padre: 'objeto', partes: [], relaciones: [] };
  if (colocado !== undefined) {
    const { componente, desde, bits } = colocado;
    const [primero, bytes] = [desde / 8, bits / 8];
    return {
      ...base,
      nombre: `\`${componente}\`, en el objeto`,
      valor: bytes > 1 ? `bytes ${primero} a ${primero + bytes - 1}` : `byte ${primero}`,
      explicacion:
        bytes === 0
          ? 'No guarda nada, y comparte ese byte con otro o con el relleno.'
          : `Ocupa ${enBytes(bytes)}. Cada objeto lleva los suyos.`,
    };
  }
  const hueco = huecosDe(objeto).find((uno) => idDeHueco(uno) === id);
  if (hueco === undefined) return null;
  return {
    ...base,
    nombre: hueco.por === null ? 'Lo que sobra al final' : `El hueco de antes de \`${hueco.por}\``,
    valor: enBytes(hueco.bytes),
    explicacion: loQuePide(hueco, objeto),
    termino: 'relleno',
  };
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'objeto') {
    const objeto = objetoDe(estado);
    const nada = sinUsar(objeto);
    return {
      id,
      padre: null,
      nombre: `Una \`${NOMBRE}\``,
      valor: objeto.mide === null ? `lleva ${enBytes(objeto.ocupa)}` : `mide ${enBytes(objeto.mide)}`,
      explicacion: `Lo que hay en cada objeto. ${nada === 0 ? 'No tiene ningún byte sin usar.' : `Sin usar ${nada === 1 ? 'queda 1 byte' : `quedan ${nada} bytes`}.`}`,
      partes: enElObjeto(estado),
      relaciones: [],
    };
  }
  if (id === 'fuera')
    return {
      id,
      padre: null,
      nombre: 'Fuera de los objetos',
      valor: `${loDeFuera(estado).length} ${loDeFuera(estado).length === 1 ? 'cosa' : 'cosas'}`,
      explicacion: 'Lo que es de la clase y no de cada objeto. Está una sola vez en todo el programa.',
      partes: loDeFuera(estado),
      relaciones: [],
    };
  if (id === idFuera(FUNCION))
    return {
      id,
      padre: 'fuera',
      nombre: `\`${FUNCION}()\``,
      valor: 'una función',
      explicacion: 'Sus instrucciones están en el ejecutable, y todos los objetos usan las mismas.',
      partes: [],
      relaciones: [],
    };
  const deFuera = estaFuera(estado).find(({ nombre }) => idFuera(nombre) === id);
  if (deFuera !== undefined)
    return {
      id,
      padre: 'fuera',
      nombre: `\`${deFuera.nombre}\`, fuera de los objetos`,
      valor: `${articulo(deFuera.tipo)} para todos`,
      explicacion: 'Vive con las variables globales, y existe aunque no se haya creado ningún objeto.',
      termino: 'miembro-estatico',
      partes: [],
      relaciones: [],
    };
  for (const [lugar, miembro] of estado.miembros.entries()) {
    if (idDeMiembro(miembro.nombre) === id) return examinarMiembro(estado, lugar);
    const parte = PARTES.find((una) => idDeParte(miembro.nombre, una) === id);
    if (parte !== undefined) return examinarParte(miembro, lugar, parte);
  }
  return examinarEnElObjeto(estado, id);
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-disposicion-de-una-clase',
  iniciar: ({ miembros }) => ({ miembros, van: 0, cerrada: false }),
  reducir,
  siguiente: ({ cerrada }) => (cerrada ? null : { tipo: 'seguir' }),
  describir,
  narrar,
  piezas: deArriba,
  examinar,
  invariantes: [
    {
      nombre: 'el compilador no mira más miembros de los que hay, y no acaba sin mirarlos todos',
      seCumple: ({ miembros, van, cerrada }) =>
        van <= miembros.length && (!cerrada || van === miembros.length),
    },
    {
      nombre: 'no hay dos miembros con el mismo nombre',
      seCumple: ({ miembros }) => new Set(miembros.map(({ nombre }) => nombre)).size === miembros.length,
    },
    {
      nombre: 'cada miembro empieza en un múltiplo de lo que pide su tipo',
      seCumple: (estado) =>
        objetoDe(estado).colocados.every(({ desde, alineacion }) => (desde / 8) % alineacion === 0),
    },
    {
      nombre: 'los bytes de los miembros y los huecos suman el tamaño',
      seCumple: (estado) => {
        const objeto = objetoDe(estado);
        const llenos = objeto.colocados.reduce((suma, { bits }) => suma + bits / 8, 0);
        const total = objeto.mide ?? objeto.ocupa;
        // Una `Vacia` que no comparte su byte con nadie está en uno que tampoco es un hueco.
        return (
          llenos + sinUsar(objeto) <= total && total <= llenos + sinUsar(objeto) + estado.miembros.length
        );
      },
    },
  ],
};
