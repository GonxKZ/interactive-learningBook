/**
 * Las piezas de la mesa `struct`: la regla con sus miembros y sus huecos, el array sobre sus líneas de
 * caché y la declaración línea a línea. Un miembro que es una struct o un array se abre en los suyos,
 * hasta llegar a los escalares.
 */
import type { Cita, IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { escribirAgregado, escribirMiembro } from '../comun/codigo.ts';
import type { Agregado, Lenguaje, Miembro } from '../comun/declaracion.ts';
import { bytesDe, formaDeTipo } from '../comun/disposicion.ts';
import type { Colocacion } from '../comun/disposicion.ts';
import { cantidad, enumerar, numero, tamano } from '../comun/textos.ts';
import { FUENTE_DE_LOS_ESCALARES } from '../comun/tipos.ts';
import { disposicionDe } from '../comun/validacion.ts';
import type { Declaraciones } from '../comun/validacion.ts';
import { UN_MILLON, crucesDeLinea } from './optimizar.ts';
import type { EstadoDeStruct } from './motor.ts';

export const CITA_ABI: Cita = { recurso: 'system-v-2025-amd64-psabi', lugar: '§3.1.2, p. 17-20' };
export const CITA_ITANIUM: Cita = { recurso: '07-spec-2026-itanium-cxx-abi', lugar: '§2.4' };
const N4950 = '07-spec-2023-wg21-cpp23-n4950';
const N3220 = '04-especificacion-2024-wg14-c23-n3220';
export const CITA_C23: Cita = { recurso: N3220, lugar: '§6.7.3.2, párr. 17, p. 107' };

export const CITA_CPP23: Cita = {
  recurso: N4950,
  lugar: '§11.4.1, párr. 20, p. 273',
};
export const CITA_CACHE: Cita = { recurso: 'drepper-2007-memory', lugar: '§6.2.1, p. 51-53' };

/** Quién dice que en una unión todos empiezan en el mismo sitio. */
const citaDeLaUnion = (lenguaje: Lenguaje): Cita =>
  lenguaje === 'c'
    ? { recurso: N3220, lugar: '§6.7.3.2, párr. 18, p. 107' }
    : { recurso: N4950, lugar: '§11.5.1, párr. 3, p. 293' };

/** Quién dice que los miembros van en el orden en que se escriben. */
const citaDelOrden = (lenguaje: Lenguaje): Cita => (lenguaje === 'c' ? CITA_C23 : CITA_CPP23);

/** Cuántas líneas de caché del array se enseñan una a una. De las demás se dan los totales. */
export const LINEAS_A_LA_VISTA = 8;

const slug = (nombre: string): string => nombre.toLowerCase().replaceAll('_', '-');
export const idDeBase = (base: string): IdPieza => `base/${slug(base)}`;
export const idDeMiembro = (nombre: string): IdPieza => `miembro/${slug(nombre)}`;
export const idDeRelleno = (de: IdPieza): IdPieza => `relleno/${de}`;
const idDeRellenoFinal = (de: IdPieza): IdPieza => `relleno-final/${de}`;
const idDeCodigo = (nombre: string): IdPieza => `codigo/${slug(nombre)}`;
const idDeLinea = (indice: number): IdPieza => `linea/${indice}`;

/** «el byte 8», «los bytes 2 y 3», «los bits 30 a 33»: dónde está algo, para seguir una frase. */
export function sitio(desde: number, bits: number): string {
  const enBytes = desde % 8 === 0 && bits % 8 === 0;
  const primero = enBytes ? desde / 8 : desde;
  const ultimo = primero + (enBytes ? bits / 8 : bits) - 1;
  const [uno, varios] = enBytes ? ['byte', 'bytes'] : ['bit', 'bits'];
  return bits === 0 || ultimo === primero
    ? `el ${uno} ${numero(primero)}`
    : `los ${varios} ${numero(primero)} ${ultimo === primero + 1 ? 'y' : 'a'} ${numero(ultimo)}`;
}

export const enMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);
/** El mismo sitio como dato suelto: «Bytes 8 a 15». */
const rotuloDeSitio = (desde: number, bits: number): string =>
  enMayuscula(sitio(desde, bits).replace(/^(?:el|los) /u, ''));

/** «7 bytes», «2 bits», «1 byte y 4 bits». */
export function cuanto(bits: number): string {
  const [enteros, sueltos] = [Math.floor(bits / 8), bits % 8];
  return [
    ...(enteros > 0 || sueltos === 0 ? [cantidad(enteros, 'byte', 'bytes')] : []),
    ...(sueltos > 0 ? [cantidad(sueltos, 'bit', 'bits')] : []),
  ].join(' y ');
}

/** Si `cuanto(bits)` se dice en singular. */
export const esUno = (bits: number): boolean => bits === 1 || bits === 8;

/** Si hay más de un campo sin nombre, a partir del segundo llevan número, para distinguirlos. */
export const llamarSinNombre = (nombre: string): string => {
  const cual = Number(/^sin_nombre_(\d+)$/u.exec(nombre)?.[1] ?? 1);
  return `el campo sin nombre${cual === 1 ? '' : ` n.º ${cual}`}`;
};

/** Algo que ocupa bits de la regla: un miembro, una base, un elemento de un array o un hueco. */
export interface Nudo {
  readonly id: IdPieza;
  readonly padre: IdPieza;
  readonly clase: 'base' | 'miembro' | 'elemento' | 'relleno' | 'relleno-final';
  /** Cómo se llega a él en el código: `p.x`, `v[2]`. En un hueco, el de lo que viene detrás; al final, el de quien lo deja. */
  readonly camino: string;
  /** Cómo se llama a un campo de bits sin nombre. Entonces `camino` lleva hasta quien lo tiene dentro. */
  readonly sinNombre: string | null;
  readonly tipo: string;
  /** Primer bit dentro del agregado entero. */
  readonly desde: number;
  readonly bits: number;
  readonly colocacion: Colocacion | null;
  readonly partes: readonly IdPieza[];
}

interface Lugar {
  readonly padre: IdPieza;
  readonly camino: string;
  readonly desde: number;
}

/** Los nudos de un componente ya colocado: su hueco de delante, él y todo lo que lleva dentro. */
function nudosDeComponente(
  colocacion: Colocacion,
  dentroDe: Pick<Agregado, 'miembros'>,
  { padre, camino, desde }: Lugar,
  id: IdPieza,
  contexto: Declaraciones,
): readonly Nudo[] {
  const esBase = colocacion.clase === 'base';
  const miembro = esBase
    ? null
    : (dentroDe.miembros.find(({ nombre }) => nombre === colocacion.componente) ?? null);
  const sinNombre = miembro?.anonimo === true ? llamarSinNombre(miembro.nombre) : null;
  const suyo = sinNombre === null ? `${camino}${colocacion.componente}` : camino.slice(0, -1);
  const principio = desde + colocacion.desde;
  const tipo = miembro?.tipo ?? colocacion.componente;
  const interior =
    miembro?.flexible === true
      ? []
      : nudosDeTipo(tipo, miembro?.cuantos, { padre: id, camino: suyo, desde: principio }, contexto);
  const nudo: Nudo = {
    id,
    padre,
    clase: colocacion.clase,
    camino: suyo,
    sinNombre,
    tipo: miembro?.cuantos === undefined ? tipo : `${tipo}[${miembro.cuantos}]`,
    desde: principio,
    bits: colocacion.bits,
    colocacion,
    partes: interior.filter((otro) => otro.padre === id).map((otro) => otro.id),
  };
  const hueco = colocacion.desde - colocacion.antes;
  // Un vacío que se pone en el byte 0 queda antes del primer sitio libre: no deja hueco.
  if (hueco <= 0) return [nudo, ...interior];
  const relleno: Nudo = {
    id: idDeRelleno(id),
    padre,
    clase: 'relleno',
    camino: suyo,
    sinNombre,
    tipo,
    desde: desde + colocacion.antes,
    bits: hueco,
    colocacion,
    partes: [],
  };
  return [relleno, nudo, ...interior];
}

/** Los nudos que hay dentro de un tipo: los elementos si es un array, los miembros si es un agregado. */
function nudosDeTipo(
  tipo: string,
  cuantos: number | undefined,
  lugar: Lugar,
  contexto: Declaraciones,
): readonly Nudo[] {
  if (cuantos !== undefined) {
    const paso = 8 * (formaDeTipo(tipo, contexto)?.bytes ?? 0);
    return Array.from({ length: cuantos }, (_, elemento) => {
      const id = `${lugar.padre}/${elemento}`;
      const camino = `${lugar.camino}[${elemento}]`;
      const desde = lugar.desde + elemento * paso;
      const interior = nudosDeTipo(tipo, undefined, { padre: id, camino, desde }, contexto);
      const nudo: Nudo = {
        id,
        padre: lugar.padre,
        clase: 'elemento',
        camino,
        sinNombre: null,
        tipo,
        desde,
        bits: paso,
        colocacion: null,
        partes: interior.filter(({ padre }) => padre === id).map((otro) => otro.id),
      };
      return [nudo, ...interior];
    }).flat();
  }
  const suya = disposicionDe(tipo, contexto);
  const declarado = contexto.tipos.find(({ nombre }) => nombre === tipo);
  if (suya === undefined || declarado === undefined) return [];
  const ocupado = Math.max(0, ...suya.colocados.map(({ desde, bits }) => desde + bits));
  const sobra = suya.vacia ? 0 : 8 * suya.bytes - ocupado;
  const final: Nudo = {
    id: idDeRellenoFinal(lugar.padre),
    padre: lugar.padre,
    clase: 'relleno-final',
    camino: lugar.camino,
    sinNombre: null,
    tipo,
    desde: lugar.desde + ocupado,
    bits: sobra,
    colocacion: null,
    partes: [],
  };
  const dentro = suya.colocados.flatMap((colocacion) =>
    nudosDeComponente(
      colocacion,
      declarado,
      { ...lugar, camino: `${lugar.camino}.` },
      `${lugar.padre}/${slug(colocacion.componente)}`,
      contexto,
    ),
  );
  return sobra > 0 ? [...dentro, final] : dentro;
}

const idDeComponente = ({ clase, componente }: Pick<Colocacion, 'clase' | 'componente'>): IdPieza =>
  clase === 'base' ? idDeBase(componente) : idDeMiembro(componente);

/** Todo lo que hay en la regla, de lo de fuera a lo de dentro. */
export const nudosDe = (estado: EstadoDeStruct): readonly Nudo[] =>
  estado.parcial.colocados.flatMap((colocacion) =>
    nudosDeComponente(
      colocacion,
      estado.agregado,
      { padre: 'regla', camino: '', desde: 0 },
      idDeComponente(colocacion),
      estado,
    ),
  );

/** Bits de relleno al final: los que hay entre el último dato y el tamaño redondeado. */
export function rellenoFinal({ disposicion, parcial }: EstadoDeStruct): number {
  if (disposicion === null) return 0;
  // Una clase vacía colocada al final gasta un byte sin poner ningún dato en él.
  const usados = parcial.bytes > bytesDe(parcial.bits) ? 8 * parcial.bytes : parcial.bits;
  return 8 * disposicion.bytes - usados;
}

const colocaTodavia = (estado: EstadoDeStruct): readonly IdPieza[] => [
  ...(estado.agregado.bases ?? []).map(idDeBase),
  ...estado.agregado.miembros.map(({ nombre }) => idDeMiembro(nombre)),
];

function partesDeLaRegla(estado: EstadoDeStruct, nudos: readonly Nudo[]): readonly IdPieza[] {
  const puestos = nudos.filter(({ padre }) => padre === 'regla').map(({ id }) => id);
  const pendientes = colocaTodavia(estado).filter((id) => !puestos.includes(id));
  return [...puestos, ...pendientes, ...(rellenoFinal(estado) > 0 ? ['relleno-final'] : [])];
}

/** C no deja poner en un array una struct que acaba en un miembro flexible (C23, §6.7.3.2, párr. 3). */
export const cabeEnUnArray = ({ miembros }: Pick<Agregado, 'miembros'>): boolean =>
  !miembros.some(({ flexible }) => flexible === true);

const lineasVisibles = (estado: EstadoDeStruct): number => {
  if (estado.disposicion === null || !cabeEnUnArray(estado.agregado)) return 0;
  const bytes = estado.disposicion.bytes * estado.elementosEnArray;
  return Math.min(LINEAS_A_LA_VISTA, Math.ceil(bytes / estado.bytesPorLinea));
};

/** Lo que se ve sin abrir nada. */
export const piezasPrincipales = ({ agregado }: EstadoDeStruct): readonly IdPieza[] =>
  cabeEnUnArray(agregado) ? ['codigo', 'regla', 'array'] : ['codigo', 'regla'];

/** Todos los identificadores que se pueden señalar en un estado. */
export function idsDe(estado: EstadoDeStruct): readonly IdPieza[] {
  const nudos = nudosDe(estado);
  return [
    ...new Set([
      'codigo',
      ...estado.agregado.miembros.map(({ nombre }) => idDeCodigo(nombre)),
      'regla',
      ...partesDeLaRegla(estado, nudos),
      ...nudos.map(({ id }) => id),
      ...piezasPrincipales(estado),
      ...Array.from({ length: lineasVisibles(estado) }, (_, indice) => idDeLinea(indice)),
    ]),
  ];
}

/** Por qué ha caído ahí, en una frase. Dentro de otro, la alineación se cuenta desde donde empieza ese. */
export function porQue(colocacion: Colocacion, dentroDe = ''): string {
  const { motivo, alineacion, natural, delTipo, desde, antes, unidad, choques } = colocacion;
  switch (motivo) {
    case 'seguido':
      return unidad === 0 && alineacion < natural
        ? 'Empieza en el primer sitio libre. Con `packed` le vale cualquiera.'
        : 'Empieza en el primer sitio libre, que ya le vale.';
    case 'alineado':
      return `Tiene que empezar en un múltiplo de ${alineacion}${alineacion > delTipo ? ` por su \`alignas(${alineacion})\`` : ''}${dentroDe === '' ? ', y' : `, contando desde el principio de \`${dentroDe}\`, y`} el primero libre queda ${cuanto(desde - antes)} más allá.`;
    case 'choque':
      return `En ${cantidad(choques, 'sitio anterior', 'sitios anteriores')} ya había otra clase vacía de su mismo tipo, y dos objetos del mismo tipo no pueden tener la misma dirección.`;
    case 'otra-unidad':
      return `No cabía en los ${cantidad(unidad - (antes % unidad), 'bit', 'bits')} que quedaban de su unidad de ${unidad}, así que empieza la siguiente.`;
    case 'ancho-cero':
      return `Es un campo de cero bits: no guarda nada y obliga a lo que venga detrás a empezar en una unidad nueva de ${unidad} bits.`;
    case 'en-cero':
      return 'No tiene datos, así que comparte el byte 0 con lo que haya allí y no gasta sitio.';
    case 'union':
      return 'En una unión todos los miembros empiezan en el byte 0, unos encima de otros.';
  }
}

/** Lo que no es un campo de bits y ha caído fuera de los múltiplos que pide su tipo. */
export const estaDesalineado = ({ colocacion, desde }: Pick<Nudo, 'colocacion' | 'desde'>): boolean =>
  colocacion?.unidad === 0 && desde % (8 * colocacion.natural) !== 0;

/** «`p.x`» o, si no tiene nombre, «el campo sin nombre de `p`». */
const llamar = ({ camino, sinNombre }: Pick<Nudo, 'camino' | 'sinNombre'>): string => {
  if (sinNombre === null) return `\`${camino}\``;
  return `${sinNombre}${camino === '' ? '' : ` de \`${camino}\``}`;
};

function examinarNudo(nudo: Nudo, estado: EstadoDeStruct): PiezaViva {
  const { id, padre, clase, camino, sinNombre, tipo, desde, bits, colocacion, partes } = nudo;
  const quien = llamar(nudo);
  const comun = {
    id,
    padre,
    partes,
    categoria: 'abi',
    cita: estado.lenguaje === 'c++' ? CITA_ITANIUM : CITA_ABI,
  } as const;
  if (clase === 'relleno') {
    return {
      ...comun,
      nombre: sinNombre === null ? `Hueco delante de ${quien}` : `Hueco delante d${quien}`,
      valor: `${rotuloDeSitio(desde, bits)}: ${cuanto(bits)} sin usar`,
      explicacion: `Aquí no hay ningún dato. ${enMayuscula(quien)} no podía empezar antes, y lo que quede escrito en este hueco no significa nada, aunque \`memcmp\` lo compare.`,
      relaciones: [
        {
          tipo: 'precede',
          hacia: id.slice('relleno/'.length),
          explicacion: `Detrás empieza ${quien}.`,
        },
      ],
    };
  }
  if (clase === 'relleno-final') {
    return {
      ...comun,
      nombre: `Relleno del final de \`${camino}\``,
      valor: `${rotuloDeSitio(desde, bits)}: ${cuanto(bits)} sin usar`,
      explicacion: `Es de \`${camino}\`, que ocupa un número entero de veces su alineación. Nadie más puede guardar nada aquí.`,
      relaciones: [],
    };
  }
  const desalineado = estaDesalineado(nudo);
  const cruces =
    padre === 'regla' && estado.disposicion !== null
      ? crucesDeLinea(
          { desde: desde / 8, bytes: bits / 8, paso: estado.disposicion.bytes },
          estado.elementosEnArray,
          estado.bytesPorLinea,
        )
      : 0;
  const porQueAhi =
    colocacion === null
      ? 'Los elementos de un array van seguidos.'
      : porQue(
          colocacion,
          sinNombre === null ? camino.slice(0, Math.max(0, camino.lastIndexOf('.'))) : camino,
        );
  const aviso = desalineado
    ? ` Queda desalineado: ${(colocacion?.natural ?? 1) > (colocacion?.delTipo ?? 1) ? 'su `alignas`' : 'su tipo'} pide un múltiplo de ${colocacion?.natural ?? 1}.`
    : '';
  // En un campo sin nombre no se puede escribir, así que no pisa a nadie.
  const relaciones: RelacionViva[] =
    estado.agregado.clase === 'union' && padre === 'regla' && sinNombre === null
      ? estado.agregado.miembros
          .filter(({ nombre, anonimo }) => idDeMiembro(nombre) !== id && anonimo !== true)
          .map(({ nombre }) => ({
            tipo: 'compite',
            hacia: idDeMiembro(nombre),
            explicacion: `Usan los mismos bytes: escribir en \`${camino}\` pisa lo que hubiera en \`${nombre}\`.`,
          }))
      : [];
  return {
    ...comun,
    nombre: clase === 'base' ? `Clase base ${quien}` : enMayuscula(quien),
    valor:
      bits === 0
        ? `${rotuloDeSitio(desde, 0)}, sin ocupar nada`
        : `${rotuloDeSitio(desde, bits)}: ${cuanto(bits)}`,
    explicacion: `Es ${clase === 'base' ? 'la parte heredada, de tipo' : 'de tipo'} \`${tipo}\`. ${porQueAhi}${aviso}`,
    ...(cruces > 0
      ? {
          cifras: [
            {
              nombre: 'Partidos entre dos líneas de caché',
              valor: `${numero(cruces)} de ${numero(estado.elementosEnArray)}`,
              categoria: 'abi',
              matiz: `en el array, con líneas de ${estado.bytesPorLinea} bytes`,
            },
          ],
        }
      : {}),
    relaciones,
  };
}

function examinarPendiente(estado: EstadoDeStruct, id: IdPieza): PiezaViva | null {
  const { bases = [], miembros } = estado.agregado;
  const pendiente = [
    ...bases.map((base) => ({ suyo: idDeBase(base), nombre: `Clase base \`${base}\``, tipo: base })),
    ...miembros.map(({ nombre, tipo, anonimo }) => ({
      suyo: idDeMiembro(nombre),
      nombre: anonimo === true ? enMayuscula(llamarSinNombre(nombre)) : `\`${nombre}\``,
      tipo,
    })),
  ].find(({ suyo }) => suyo === id);
  if (pendiente === undefined) return null;
  const esUnion = estado.agregado.clase === 'union';
  return {
    id,
    padre: 'regla',
    nombre: pendiente.nombre,
    valor: 'Sin colocar',
    explicacion: esUnion
      ? `Es de tipo \`${pendiente.tipo}\`. Empezará en el byte 0, como los demás.`
      : `Es de tipo \`${pendiente.tipo}\` y espera su turno: los miembros se colocan en el orden en que se declaran.`,
    categoria: 'norma',
    cita: esUnion ? citaDeLaUnion(estado.lenguaje) : citaDelOrden(estado.lenguaje),
    partes: [],
    relaciones: [],
  };
}

function porQueEsaAlineacion({ agregado, parcial }: EstadoDeStruct, alineacion: number): string {
  const pedida = Math.max(1, ...parcial.colocados.map((uno) => uno.alineacion));
  if (pedida < alineacion) return `Se alinea a ${alineacion} porque lo pide su declaración.`;
  if (agregado.empaquetado === true && alineacion === 1) return 'Se alinea a 1, por ir empaquetada.';
  return `Se alinea a ${alineacion}, como el más exigente de sus componentes.`;
}

function fraseDelRelleno(propio: number, heredado: number): string {
  const son = (bits: number): string => `${cuanto(bits)} ${esUno(bits) ? 'es' : 'son'}`;
  if (propio === 0 && heredado === 0) return 'No tiene ni un bit de relleno.';
  if (heredado === 0) return `De ellos, ${son(propio)} de relleno.`;
  if (propio === 0) return `De ellos, ${son(heredado)} de relleno, dentro de sus miembros.`;
  return `De ellos, ${son(propio)} de relleno, y ${cuanto(heredado)} más ya ${esUno(heredado) ? 'venía' : 'venían'} dentro de sus miembros.`;
}

/** Los bits de relleno: los que deja la propia declaración y los que ya venían dentro de sus miembros. */
export function rellenoDe(estado: EstadoDeStruct): { readonly propio: number; readonly heredado: number } {
  const nudos = nudosDe(estado);
  const vacio = (suyo: boolean): number =>
    nudos
      .filter(({ clase, padre }) => clase.startsWith('relleno') && (padre === 'regla') === suyo)
      .reduce((suma, { bits }) => suma + bits, 0);
  return {
    propio: vacio(true) + rellenoFinal(estado),
    // En una unión, el relleno de un miembro puede estar debajo de los datos de otro.
    heredado: estado.agregado.clase === 'union' ? 0 : vacio(false),
  };
}

function examinarRegla(estado: EstadoDeStruct): PiezaViva {
  const { disposicion, parcial, agregado, optimo } = estado;
  const nudos = nudosDe(estado);
  const { propio: huecos, heredado: heredados } = rellenoDe(estado);
  const puestos = parcial.colocados.length;
  const total = (agregado.bases?.length ?? 0) + agregado.miembros.length;
  const alineacion = disposicion?.alineacion ?? parcial.alineacion;
  const mejor = optimo.demostrado ? 'El mejor orden posible' : 'El mejor orden encontrado';
  return {
    id: 'regla',
    padre: null,
    nombre: `\`${agregado.nombre}\` en la memoria`,
    valor: disposicion === null ? `${tamano(parcial.bytes)}, a medio colocar` : tamano(disposicion.bytes),
    explicacion:
      disposicion === null
        ? `Van puestos ${puestos} de ${total} componentes. El tamaño no se sabe hasta el final, cuando se redondea.`
        : `Ocupa ${tamano(disposicion.bytes)}. ${fraseDelRelleno(huecos, heredados)} ${porQueEsaAlineacion(estado, alineacion)}`,
    categoria: 'abi',
    cita: estado.lenguaje === 'c++' ? CITA_ITANIUM : CITA_ABI,
    cifras: [
      { nombre: 'Alineación', valor: cantidad(alineacion, 'byte', 'bytes'), categoria: 'abi' },
      { nombre: 'Relleno', valor: cuanto(huecos + heredados), categoria: 'abi' },
      { nombre: mejor, valor: cantidad(optimo.bytes, 'byte', 'bytes'), categoria: 'abi' },
    ],
    partes: partesDeLaRegla(estado, nudos),
    relaciones: [],
  };
}

function examinarRellenoFinal(estado: EstadoDeStruct): PiezaViva | null {
  const bits = rellenoFinal(estado);
  if (bits === 0 || estado.disposicion === null) return null;
  const { alineacion, bytes } = estado.disposicion;
  return {
    id: 'relleno-final',
    padre: 'regla',
    nombre: 'Relleno del final',
    valor: `${rotuloDeSitio(8 * bytes - bits, bits)}: ${cuanto(bits)} sin usar`,
    explicacion:
      alineacion === 1
        ? 'Acaba el último byte. Un tamaño se cuenta en bytes enteros.'
        : `Redondea el tamaño a un múltiplo de ${alineacion}. Sin él, el segundo elemento de un array empezaría donde no debe.`,
    categoria: 'abi',
    cita: CITA_ABI,
    partes: [],
    relaciones: cabeEnUnArray(estado.agregado)
      ? [{ tipo: 'alimenta', hacia: 'array', explicacion: 'Deja alineado el siguiente elemento del array.' }]
      : [],
  };
}

function examinarArray(estado: EstadoDeStruct): PiezaViva {
  const { disposicion, elementosEnArray: cuantos, bytesPorLinea, agregado, optimo } = estado;
  const comun = {
    id: 'array',
    padre: null,
    nombre: `Array de ${numero(cuantos)}`,
    categoria: 'abi',
    cita: CITA_CACHE,
    relaciones: [
      {
        tipo: 'necesita',
        hacia: 'regla',
        explicacion: `Cada elemento empieza donde acaba el anterior, así que el paso es el tamaño de \`${agregado.nombre}\`.`,
      },
    ],
  } as const;
  if (disposicion === null) {
    return {
      ...comun,
      valor: 'Sin medir',
      explicacion: 'Hasta que no se cierra la declaración no se sabe cuánto mide cada elemento.',
      partes: [],
    };
  }
  const bytes = disposicion.bytes * cuantos;
  const lineas = Math.ceil(bytes / bytesPorLinea);
  const partidos = crucesDeLinea(
    { desde: 0, bytes: disposicion.bytes, paso: disposicion.bytes },
    cuantos,
    bytesPorLinea,
  );
  return {
    ...comun,
    valor: `${tamano(bytes)}, ${cantidad(lineas, 'línea', 'líneas')} de caché`,
    explicacion: `${cantidad(cuantos, 'elemento', 'elementos')} de ${tamano(disposicion.bytes)} ${cuantos === 1 ? 'ocupa' : 'ocupan'} ${tamano(bytes)}. Para ${cuantos === 1 ? 'leerlo' : 'leerlos todos'} hay que traer ${cantidad(lineas, 'línea', 'líneas')} de ${bytesPorLinea} bytes.`,
    cifras: [
      {
        nombre: 'Elementos a caballo entre dos líneas',
        valor: `${numero(partidos)} de ${numero(cuantos)}`,
        categoria: 'abi',
        matiz: 'si el array empieza al principio de una línea',
      },
      {
        nombre: 'Lo que ahorra el mejor orden en un millón',
        valor: tamano(Math.max(0, disposicion.bytes - optimo.bytes) * UN_MILLON),
        categoria: 'abi',
      },
    ],
    partes: Array.from({ length: lineasVisibles(estado) }, (_, indice) => idDeLinea(indice)),
  };
}

function enterosDeLaLinea(primero: number, ultimo: number): readonly string[] {
  if (ultimo < primero) return [];
  if (ultimo === primero) return [`el elemento ${numero(primero)} entero`];
  return [`los elementos ${numero(primero)} ${ultimo === primero + 1 ? 'y' : 'a'} ${numero(ultimo)} enteros`];
}

function examinarLinea(estado: EstadoDeStruct, id: IdPieza): PiezaViva | null {
  const { disposicion, bytesPorLinea, elementosEnArray } = estado;
  const indice = Array.from({ length: lineasVisibles(estado) }, (_, cual) => cual).find(
    (cual) => idDeLinea(cual) === id,
  );
  if (indice === undefined || disposicion === null) return null;
  const { bytes } = disposicion;
  const principio = indice * bytesPorLinea;
  const fin = Math.min(principio + bytesPorLinea, bytes * elementosEnArray);
  const primero = Math.floor(principio / bytes);
  const ultimo = Math.ceil(fin / bytes) - 1;
  const primerEntero = Math.ceil(principio / bytes);
  const ultimoEntero = Math.floor((principio + bytesPorLinea) / bytes) - 1;
  const trozos = [...new Set([primero, ultimo])].filter((cual) => cual < primerEntero || cual > ultimoEntero);
  const dichos = [
    ...enterosDeLaLinea(primerEntero, Math.min(ultimoEntero, ultimo)),
    ...(trozos.length > 0
      ? [`${trozos.length === 1 ? 'un trozo del' : 'trozos del'} ${enumerar(trozos.map(numero))}`]
      : []),
  ];
  return {
    id,
    padre: 'array',
    nombre: `Línea ${indice} de caché`,
    valor: enMayuscula(enumerar(dichos)),
    explicacion: `Guarda los bytes ${numero(principio)} a ${numero(principio + bytesPorLinea - 1)} del array. El procesador trae la línea entera aunque solo se pida un byte.`,
    categoria: 'abi',
    cita: CITA_CACHE,
    partes: [],
    relaciones: [],
  };
}

function examinarCodigo(estado: EstadoDeStruct): PiezaViva {
  const { agregado, tipos, lenguaje } = estado;
  return {
    id: 'codigo',
    padre: null,
    nombre: 'La declaración',
    valor: `\`${escribirAgregado(agregado, lenguaje, tipos)}\``,
    explicacion:
      agregado.clase === 'union'
        ? 'En una unión todos los miembros empiezan en la misma dirección, así que da igual el orden en que se escriban.'
        : `En ${lenguaje === 'c' ? 'C' : 'C++'} los miembros van en memoria en el orden en que se escriben, y el compilador no puede cambiarlo.`,
    categoria: 'norma',
    cita: agregado.clase === 'union' ? citaDeLaUnion(lenguaje) : citaDelOrden(lenguaje),
    partes: agregado.miembros.map(({ nombre }) => idDeCodigo(nombre)),
    relaciones: [
      {
        tipo: 'describe',
        hacia: 'regla',
        explicacion: 'De este texto y de la ABI sale la posición de cada byte.',
      },
    ],
  };
}

function examinarLineaDeCodigo(estado: EstadoDeStruct, miembro: Miembro): PiezaViva {
  return {
    id: idDeCodigo(miembro.nombre),
    padre: 'codigo',
    nombre: `Declaración d${miembro.anonimo === true ? llamarSinNombre(miembro.nombre) : `e \`${miembro.nombre}\``}`,
    valor: `\`${escribirMiembro(miembro, estado.lenguaje, estado.tipos)}\``,
    explicacion:
      'Dice el tipo. La ABI dice cuántos bytes le tocan a cada tipo y en qué múltiplos puede empezar.',
    categoria: 'abi',
    cita: FUENTE_DE_LOS_ESCALARES,
    partes: [],
    relaciones: [
      {
        tipo: 'describe',
        hacia: idDeMiembro(miembro.nombre),
        explicacion: 'Es lo que se coloca en la regla.',
      },
    ],
  };
}

export function examinarPieza(estado: EstadoDeStruct, id: IdPieza): PiezaViva | null {
  if (id === 'regla') return examinarRegla(estado);
  if (id === 'array') return cabeEnUnArray(estado.agregado) ? examinarArray(estado) : null;
  if (id === 'codigo') return examinarCodigo(estado);
  if (id === 'relleno-final') return examinarRellenoFinal(estado);
  if (id.startsWith('codigo/')) {
    const miembro = estado.agregado.miembros.find(({ nombre }) => idDeCodigo(nombre) === id);
    return miembro === undefined ? null : examinarLineaDeCodigo(estado, miembro);
  }
  if (id.startsWith('linea/')) return examinarLinea(estado, id);
  const nudo = nudosDe(estado).find((uno) => uno.id === id);
  return nudo === undefined ? examinarPendiente(estado, id) : examinarNudo(nudo, estado);
}
