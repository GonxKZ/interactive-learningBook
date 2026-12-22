/**
 * Coloca los componentes de una struct, una unión o una clase uno a uno, como hace el compilador, con
 * las reglas de `comun/disposicion.ts`. Mover un miembro o cambiar la declaración la vuelve a colocar
 * entera, para que el efecto se vea al momento.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Narracion, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Agregado, Lenguaje } from '../comun/declaracion.ts';
import { bytesDe, cerrar, colocarBase, colocarMiembro, empezar } from '../comun/disposicion.ts';
import type { Colocacion, Disposicion, Parcial } from '../comun/disposicion.ts';
import { cantidad, enumerar, numero, tamano } from '../comun/textos.ts';
import { declaraciones, explicarProblema, problemasDe } from '../comun/validacion.ts';
import type { Declaraciones } from '../comun/validacion.ts';
import { UN_MILLON, mejorOrden } from './optimizar.ts';
import type { MejorOrden } from './optimizar.ts';
import {
  cabeEnUnArray,
  cuanto,
  enMayuscula,
  esUno,
  estaDesalineado,
  examinarPieza,
  idDeBase,
  idDeMiembro,
  idDeRelleno,
  idsDe,
  llamarSinNombre,
  piezasPrincipales,
  porQue,
  rellenoDe,
  rellenoFinal,
  sitio,
} from './piezas.ts';

export interface ConfiguracionDeStruct {
  readonly lenguaje: Lenguaje;
  /** Los tipos definidos antes, que la declaración puede usar. */
  readonly tipos: readonly Agregado[];
  readonly agregado: Agregado;
  readonly elementosEnArray: number;
  readonly bytesPorLinea: number;
}

export interface EstadoDeStruct extends ConfiguracionDeStruct, Declaraciones {
  readonly parcial: Parcial;
  /** El resultado, cuando ya está todo colocado y redondeado. */
  readonly disposicion: Disposicion | null;
  readonly optimo: MejorOrden;
}

export type AccionDeStruct =
  | { readonly tipo: 'colocar-siguiente' }
  | { readonly tipo: 'colocar-todo' }
  | { readonly tipo: 'mover-miembro'; readonly desde: number; readonly hacia: number }
  | { readonly tipo: 'ordenar-optimo' }
  | { readonly tipo: 'alternar-empaquetado' }
  /** El lector añade, quita o cambia miembros: la declaración entera, tal como queda. */
  | { readonly tipo: 'cambiar-declaracion'; readonly agregado: Agregado }
  | { readonly tipo: 'cambiar-elementos'; readonly cuantos: number }
  | { readonly tipo: 'volver-a-empezar' };

/** Qué ha hecho cambiar la declaración, para contarlo. */
type Cambio =
  | { readonly por: 'mover'; readonly miembro: string; readonly detrasDe: string | null }
  | { readonly por: 'ordenar'; readonly demostrado: boolean }
  | {
      readonly por: 'empaquetar';
      readonly empaquetado: boolean;
      readonly desalineados: number;
      /** Bits de relleno antes y después, contando los que hay dentro de los miembros. */
      readonly habia: number;
      readonly quedan: number;
      /** De dónde salen los que quedan. */
      readonly deDonde: readonly string[];
    }
  | { readonly por: 'escribir' };

export type SucesoDeStruct =
  | {
      readonly tipo: 'colocado';
      readonly colocacion: Colocacion;
      /** Cuántos componentes había ya colocados. */
      readonly orden: number;
      readonly nombrado: boolean;
      readonly flexible: boolean;
      readonly tipoEscrito: string;
      readonly piezas: readonly IdPieza[];
    }
  | {
      readonly tipo: 'cerrada';
      readonly nombre: string;
      readonly clase: 'struct' | 'union';
      readonly bytes: number;
      readonly alineacion: number;
      /** Bits de relleno al final. */
      readonly relleno: number;
      readonly piezas: readonly IdPieza[];
    }
  | {
      readonly tipo: 'colocada-de-golpe';
      readonly nombre: string;
      readonly bytes: number;
      readonly piezas: readonly IdPieza[];
    }
  | {
      readonly tipo: 'cambiada';
      readonly cambio: Cambio;
      readonly nombre: string;
      readonly antes: number;
      readonly despues: number;
      readonly piezas: readonly IdPieza[];
    }
  | {
      readonly tipo: 'elementos';
      readonly cuantos: number;
      readonly bytes: number;
      readonly lineas: number;
      readonly piezas: readonly IdPieza[];
    }
  | { readonly tipo: 'vaciada'; readonly nombre: string; readonly piezas: readonly IdPieza[] }
  | { readonly tipo: 'rechazada'; readonly motivo: string };

export type MotorDeStruct = Motor<ConfiguracionDeStruct, EstadoDeStruct, AccionDeStruct, SucesoDeStruct>;
type Paso = Transicion<EstadoDeStruct, SucesoDeStruct>;

export const MAXIMO_DE_ELEMENTOS_EN_ARRAY = 10_000_000;

const rechazar = (estado: EstadoDeStruct, motivo: string): Paso => ({
  estado,
  sucesos: [{ tipo: 'rechazada', motivo }],
});

const componentes = ({ bases = [], miembros }: Agregado): number => bases.length + miembros.length;

/** Coloca el componente que toca; `null` si ya están todos. */
function colocarUno(parcial: Parcial, estado: EstadoDeStruct): Parcial | null {
  const { agregado } = estado;
  const bases = agregado.bases ?? [];
  const indice = parcial.colocados.length;
  const base = bases[indice];
  if (base !== undefined) return colocarBase(parcial, base, agregado, estado);
  const miembro = agregado.miembros[indice - bases.length];
  return miembro === undefined ? null : colocarMiembro(parcial, miembro, agregado, estado);
}

function terminar(estado: EstadoDeStruct): EstadoDeStruct {
  let { parcial } = estado;
  for (let otro = colocarUno(parcial, estado); otro !== null; otro = colocarUno(parcial, estado)) {
    parcial = otro;
  }
  return { ...estado, parcial, disposicion: cerrar(parcial, estado.agregado, estado) };
}

/** Las piezas que se ven distintas en los dos estados, o que solo están en uno. */
function cambiadas(antes: EstadoDeStruct, despues: EstadoDeStruct): readonly IdPieza[] {
  return [...new Set([...idsDe(antes), ...idsDe(despues)])].filter((id) =>
    haCambiado(examinarPieza(antes, id), examinarPieza(despues, id)),
  );
}

/** El tamaño que tiene la declaración cuando está entera, aunque ahora esté a medio colocar. */
const bytesDeTodo = (estado: EstadoDeStruct): number =>
  (estado.disposicion ?? terminar(estado).disposicion)?.bytes ?? 0;

const desalineados = ({ parcial }: EstadoDeStruct): number =>
  parcial.colocados.filter((colocacion) => estaDesalineado({ colocacion, desde: colocacion.desde })).length;

const todoElRelleno = (estado: EstadoDeStruct): number => {
  const { propio, heredado } = rellenoDe(estado);
  return propio + heredado;
};

/** Qué relleno sigue ahí aunque se empaquete. */
function rellenoQueNoSeQuita(estado: EstadoDeStruct): readonly string[] {
  const { colocados, alineacion } = estado.parcial;
  const conHueco = colocados.filter(({ desde, antes }) => desde > antes);
  const redondeo = rellenoFinal(estado) > 0;
  return [
    ...(conHueco.some(({ motivo }) => motivo === 'alineado') || (redondeo && alineacion > 1)
      ? ['el que pide un `alignas`']
      : []),
    ...(conHueco.some(({ motivo }) => motivo === 'ancho-cero') ? ['el de un campo de cero bits'] : []),
    ...(redondeo && alineacion === 1 ? ['lo que falta para acabar el último byte'] : []),
    ...(rellenoDe(estado).heredado > 0 ? ['el que ya había dentro de sus miembros'] : []),
  ];
}

/** Vuelve a colocar la declaración con otro texto, si es una declaración que se puede compilar. */
function redeclarar(
  estado: EstadoDeStruct,
  agregado: Agregado,
  cambio: (nuevo: EstadoDeStruct) => Cambio,
): Paso {
  const [problema] = problemasDe(agregado, estado);
  if (problema !== undefined) return rechazar(estado, explicarProblema(problema));
  const nuevo = terminar({
    ...estado,
    agregado,
    elementosEnArray: cabeEnUnArray(agregado) ? estado.elementosEnArray : 1,
    parcial: empezar(agregado),
    optimo: mejorOrden(agregado, estado),
  });
  return {
    estado: nuevo,
    sucesos: [
      {
        tipo: 'cambiada',
        cambio: cambio(nuevo),
        nombre: agregado.nombre,
        antes: bytesDeTodo(estado),
        despues: bytesDeTodo(nuevo),
        piezas: cambiadas(estado, nuevo),
      },
    ],
  };
}

/**
 * A un campo de bits sin nombre la mesa le pone uno para poder señalarlo. Es siempre el mismo, y así sigue
 * siendo la misma pieza cuando cambia la declaración.
 */
function nombrarLosSinNombre(agregado: Agregado): Agregado {
  const ocupados = new Set(
    agregado.miembros.filter(({ anonimo }) => anonimo !== true).map(({ nombre }) => nombre),
  );
  let puestos = 0;
  const miembros = agregado.miembros.map((miembro) => {
    if (miembro.anonimo !== true) return miembro;
    do puestos += 1;
    while (ocupados.has(`sin_nombre_${puestos}`));
    return { ...miembro, nombre: `sin_nombre_${puestos}` };
  });
  return { ...agregado, miembros };
}

function colocarSiguiente(estado: EstadoDeStruct): Paso {
  if (estado.disposicion !== null) return rechazar(estado, 'Ya está todo colocado y el tamaño, redondeado.');
  const parcial = colocarUno(estado.parcial, estado);
  const colocacion = parcial?.colocados.at(-1);
  if (parcial === null || colocacion === undefined) {
    const cerrado = terminar(estado);
    return {
      estado: cerrado,
      sucesos: [
        {
          tipo: 'cerrada',
          nombre: estado.agregado.nombre,
          clase: estado.agregado.clase,
          bytes: cerrado.disposicion?.bytes ?? 0,
          alineacion: parcial?.alineacion ?? estado.parcial.alineacion,
          relleno: rellenoFinal(cerrado),
          piezas: cambiadas(estado, cerrado),
        },
      ],
    };
  }
  const siguiente = { ...estado, parcial };
  const id =
    colocacion.clase === 'base' ? idDeBase(colocacion.componente) : idDeMiembro(colocacion.componente);
  const miembro = estado.agregado.miembros.find(({ nombre }) => idDeMiembro(nombre) === id);
  const nuevas = idsDe(siguiente).filter(
    (una) =>
      una === id ||
      una.startsWith(`${id}/`) ||
      una === idDeRelleno(id) ||
      una.startsWith(`${idDeRelleno(id)}/`),
  );
  return {
    estado: siguiente,
    sucesos: [
      {
        tipo: 'colocado',
        colocacion,
        orden: estado.parcial.colocados.length,
        nombrado: miembro?.anonimo !== true,
        flexible: miembro?.flexible === true,
        tipoEscrito:
          miembro === undefined
            ? colocacion.componente
            : `${miembro.tipo}${miembro.cuantos === undefined ? '' : `[${miembro.cuantos}]`}`,
        piezas: ['regla', ...nuevas],
      },
    ],
  };
}

function moverMiembro(estado: EstadoDeStruct, desde: number, hacia: number): Paso {
  const { agregado } = estado;
  const movido = agregado.miembros[desde];
  if (movido === undefined || agregado.miembros[hacia] === undefined) {
    return rechazar(
      estado,
      `Hay ${cantidad(agregado.miembros.length, 'miembro', 'miembros')}, y se ha pedido mover el que ocupa el puesto ${numero(desde + 1)} al puesto ${numero(hacia + 1)}.`,
    );
  }
  if (desde === hacia) return rechazar(estado, 'Ya está en ese puesto.');
  const miembros = agregado.miembros.toSpliced(desde, 1).toSpliced(hacia, 0, movido);
  return redeclarar(estado, { ...agregado, miembros }, () => ({
    por: 'mover',
    miembro: movido.nombre,
    detrasDe: miembros[hacia - 1]?.nombre ?? null,
  }));
}

function ordenar(estado: EstadoDeStruct): Paso {
  const { agregado, optimo } = estado;
  if (bytesDeTodo(estado) <= optimo.bytes) {
    const ocupa = cantidad(optimo.bytes, 'byte', 'bytes');
    return rechazar(
      estado,
      optimo.demostrado
        ? `Ningún orden baja de ${ocupa}, y este ya los ocupa.`
        : `Ocupa ${ocupa} y no se ha encontrado un orden que ocupe menos, aunque quedan muchos sin probar.`,
    );
  }
  return redeclarar(estado, { ...agregado, miembros: optimo.miembros }, () => ({
    por: 'ordenar',
    demostrado: optimo.demostrado,
  }));
}

function alternarEmpaquetado(estado: EstadoDeStruct): Paso {
  const { empaquetado, ...resto } = estado.agregado;
  const activar = empaquetado !== true;
  return redeclarar(estado, activar ? { ...resto, empaquetado: true } : resto, (nuevo) => ({
    por: 'empaquetar',
    empaquetado: activar,
    desalineados: desalineados(nuevo),
    habia: todoElRelleno(terminar(estado)),
    quedan: todoElRelleno(nuevo),
    deDonde: rellenoQueNoSeQuita(nuevo),
  }));
}

function cambiarElementos(estado: EstadoDeStruct, cuantos: number): Paso {
  if (!Number.isInteger(cuantos) || cuantos < 1 || cuantos > MAXIMO_DE_ELEMENTOS_EN_ARRAY) {
    return rechazar(
      estado,
      `Un array de esta mesa tiene entre 1 y ${numero(MAXIMO_DE_ELEMENTOS_EN_ARRAY)} elementos.`,
    );
  }
  if (!cabeEnUnArray(estado.agregado)) {
    return rechazar(
      estado,
      'C no deja hacer un array con una struct que acaba en un miembro flexible: no se sabría dónde empieza la siguiente.',
    );
  }
  if (cuantos === estado.elementosEnArray) {
    return rechazar(estado, `El array ya tiene ${cantidad(cuantos, 'elemento', 'elementos')}.`);
  }
  const siguiente = { ...estado, elementosEnArray: cuantos };
  const bytes = bytesDeTodo(estado) * cuantos;
  return {
    estado: siguiente,
    sucesos: [
      {
        tipo: 'elementos',
        cuantos,
        bytes,
        lineas: Math.ceil(bytes / estado.bytesPorLinea),
        piezas: cambiadas(estado, siguiente),
      },
    ],
  };
}

function reducir(estado: EstadoDeStruct, accion: AccionDeStruct): Paso {
  switch (accion.tipo) {
    case 'colocar-siguiente':
      return colocarSiguiente(estado);
    case 'colocar-todo': {
      if (estado.disposicion !== null) return colocarSiguiente(estado);
      const cerrado = terminar(estado);
      return {
        estado: cerrado,
        sucesos: [
          {
            tipo: 'colocada-de-golpe',
            nombre: estado.agregado.nombre,
            bytes: bytesDeTodo(cerrado),
            piezas: cambiadas(estado, cerrado),
          },
        ],
      };
    }
    case 'mover-miembro':
      return moverMiembro(estado, accion.desde, accion.hacia);
    case 'ordenar-optimo':
      return ordenar(estado);
    case 'alternar-empaquetado':
      return alternarEmpaquetado(estado);
    case 'cambiar-declaracion':
      return redeclarar(estado, nombrarLosSinNombre(accion.agregado), () => ({ por: 'escribir' }));
    case 'cambiar-elementos':
      return cambiarElementos(estado, accion.cuantos);
    case 'volver-a-empezar': {
      if (estado.parcial.colocados.length === 0 && estado.disposicion === null) {
        return rechazar(estado, 'Todavía no hay nada colocado.');
      }
      const vacio: EstadoDeStruct = { ...estado, parcial: empezar(estado.agregado), disposicion: null };
      return {
        estado: vacio,
        sucesos: [{ tipo: 'vaciada', nombre: estado.agregado.nombre, piezas: cambiadas(estado, vacio) }],
      };
    }
  }
}

function describir(accion: AccionDeStruct, { agregado, parcial, disposicion }: EstadoDeStruct): string {
  switch (accion.tipo) {
    case 'colocar-siguiente': {
      const indice = parcial.colocados.length;
      const base = agregado.bases?.[indice];
      const miembro = agregado.miembros[indice - (agregado.bases?.length ?? 0)];
      if (disposicion !== null) return 'Seguir, aunque ya está todo colocado';
      if (base !== undefined) return `Colocar la clase base \`${base}\``;
      if (miembro === undefined) return 'Redondear el tamaño';
      return `Colocar ${miembro.anonimo === true ? llamarSinNombre(miembro.nombre) : `\`${miembro.nombre}\``}`;
    }
    case 'colocar-todo':
      return 'Colocar todo lo que falta';
    case 'mover-miembro': {
      const nombre = agregado.miembros[accion.desde]?.nombre;
      const cual = nombre === undefined ? `el miembro ${numero(accion.desde + 1)}` : `\`${nombre}\``;
      return `Mover ${cual} al puesto ${numero(accion.hacia + 1)}`;
    }
    case 'ordenar-optimo':
      return 'Poner los miembros en el orden que menos ocupa';
    case 'alternar-empaquetado':
      return agregado.empaquetado === true ? 'Quitar `packed`' : 'Empaquetar con `packed`';
    case 'cambiar-declaracion':
      return `Cambiar la declaración de \`${accion.agregado.nombre}\``;
    case 'cambiar-elementos':
      return `Hacer el array de ${cantidad(accion.cuantos, 'elemento', 'elementos')}`;
    case 'volver-a-empezar':
      return 'Vaciar la regla y colocar otra vez';
  }
}

function narrarColocado({
  colocacion,
  orden,
  nombrado,
  flexible,
  tipoEscrito,
  piezas,
}: SucesoDeStruct & { tipo: 'colocado' }): Narracion {
  const { componente, clase, desde, antes, bits, motivo, alineacion, natural, delTipo, unidad } = colocacion;
  const quien = nombrado ? `\`${componente}\`` : enMayuscula(llamarSinNombre(componente));
  const donde = sitio(desde, bits);
  const base = clase === 'base' ? 'La clase base ' : '';
  const hueco = desde - antes;
  const texto = ((): string => {
    if (flexible) {
      return `${quien} no cuenta en el tamaño, pero empezará en ${donde}: sus elementos piden un múltiplo de ${alineacion}.`;
    }
    if (motivo === 'alineado') {
      const pide = alineacion > delTipo ? `lleva \`alignas(${alineacion})\`` : `es \`${tipoEscrito}\``;
      return `${base}${quien} ${pide} y solo puede empezar en un múltiplo de ${alineacion}. Se ${esUno(hueco) ? 'salta' : 'saltan'} ${cuanto(hueco)} y ocupa ${donde}.`;
    }
    if (motivo === 'seguido' && orden === 0) return `${base}${quien} va lo primero, en ${donde}.`;
    if (motivo === 'seguido' && antes === 0) {
      return `${base}${quien} ocupa ${donde}, porque hasta ahora nadie ha gastado sitio.`;
    }
    if (motivo === 'seguido') {
      const torcido = unidad === 0 && desde % (8 * natural) !== 0;
      return `${base}${quien} va justo detrás, en ${donde}${torcido ? `, aunque su tipo pide un múltiplo de ${natural}` : ''}.`;
    }
    if (motivo === 'union') {
      return orden === 0
        ? `${quien} va en ${donde}.`
        : `${quien} empieza también en el byte 0 y ocupa ${donde}, encima de lo anterior.`;
    }
    return `${base}${quien} va ${donde.startsWith('el ') ? `al ${donde.slice(3)}` : `a ${donde}`}. ${porQue(colocacion)}`;
  })();
  return { texto, categoria: 'abi', piezas };
}

function narrarCambio({
  cambio,
  nombre,
  antes,
  despues,
  piezas,
}: SucesoDeStruct & { tipo: 'cambiada' }): Narracion {
  const ahora =
    antes === despues
      ? `\`${nombre}\` sigue ocupando ${cantidad(despues, 'byte', 'bytes')}`
      : `\`${nombre}\` pasa de ${numero(antes)} a ${cantidad(despues, 'byte', 'bytes')}`;
  const texto = ((): string => {
    switch (cambio.por) {
      case 'mover':
        return `Con \`${cambio.miembro}\` ${cambio.detrasDe === null ? 'el primero' : `detrás de \`${cambio.detrasDe}\``}, ${ahora}.`;
      case 'ordenar':
        return `En el ${cambio.demostrado ? 'orden que menos ocupa' : 'mejor orden que se ha encontrado'}, ${ahora}. En un array de un millón se ahorran ${tamano((antes - despues) * UN_MILLON)}.`;
      case 'empaquetar': {
        const cuantos = cambio.desalineados;
        const precio =
          cuantos === 0
            ? 'Ningún miembro queda desalineado'
            : `${cuantos === 1 ? 'Queda' : 'Quedan'} ${cantidad(cuantos, 'miembro desalineado', 'miembros desalineados')}`;
        const { quedan, habia, deDonde } = cambio;
        if (cambio.empaquetado && quedan > 0) {
          return `Con \`packed\` ${esUno(quedan) ? 'queda' : 'quedan'} ${cuanto(quedan)} de relleno (${enumerar(deDonde)}), y ${ahora}. ${precio}.`;
        }
        const relleno = cambio.empaquetado
          ? 'Con `packed` no hay relleno'
          : `Sin \`packed\` ${quedan > habia ? 'vuelve el' : 'no aparece más'} relleno`;
        return `${relleno}, y ${ahora}. ${precio}.`;
      }
      case 'escribir':
        return `Con la declaración nueva, ${ahora}.`;
    }
  })();
  return { texto, categoria: 'abi', piezas };
}

function narrar(suceso: SucesoDeStruct): Narracion {
  switch (suceso.tipo) {
    case 'colocado':
      return narrarColocado(suceso);
    case 'cambiada':
      return narrarCambio(suceso);
    case 'cerrada': {
      const { nombre, clase, bytes, alineacion, relleno, piezas } = suceso;
      const mide = `\`${nombre}\` mide ${cantidad(bytes, 'byte', 'bytes')}`;
      const hastaDonde =
        alineacion === 1 ? 'para acabar el último byte' : `para llegar a un múltiplo de ${alineacion}`;
      const texto = ((): string => {
        if (clase === 'union') {
          const mayor = cuanto(8 * bytes - relleno);
          return relleno === 0
            ? `${mide}, los que ocupa su miembro mayor.`
            : `${mide}: ${mayor} de su miembro mayor y ${cuanto(relleno)} de relleno ${hastaDonde}.`;
        }
        if (relleno > 0) {
          return `${mide}, con ${cuanto(relleno)} de relleno al final ${hastaDonde}.`;
        }
        if (alineacion === 1) return `${mide}. Se alinea a 1, así que no hay nada que redondear.`;
        return `${mide}, que ya es múltiplo de ${alineacion}: no hace falta relleno al final.`;
      })();
      return { texto, categoria: 'abi', piezas };
    }
    case 'colocada-de-golpe':
      return {
        texto: `Todo colocado de una vez: \`${suceso.nombre}\` mide ${cantidad(suceso.bytes, 'byte', 'bytes')}.`,
        categoria: 'abi',
        piezas: suceso.piezas,
      };
    case 'elementos':
      return {
        texto: `Un array de ${cantidad(suceso.cuantos, 'elemento', 'elementos')} ocupa ${tamano(suceso.bytes)}, repartidos en ${cantidad(suceso.lineas, 'línea', 'líneas')} de caché.`,
        categoria: 'abi',
        piezas: suceso.piezas,
      };
    case 'vaciada':
      return {
        texto: `La regla queda vacía y \`${suceso.nombre}\` se coloca otra vez desde el byte 0.`,
        piezas: suceso.piezas,
      };
    case 'rechazada':
      return { texto: suceso.motivo };
  }
}

export const motorDeStruct: MotorDeStruct = {
  id: 'lab04/struct',
  iniciar: (configuracion) => {
    const conTipos = { ...configuracion, ...declaraciones(configuracion.tipos, configuracion.lenguaje) };
    return {
      parcial: empezar(configuracion.agregado),
      disposicion: null,
      optimo: mejorOrden(configuracion.agregado, conTipos),
      ...conTipos,
    };
  },
  reducir,
  siguiente: ({ disposicion }) => (disposicion === null ? { tipo: 'colocar-siguiente' } : null),
  describir,
  narrar,
  piezas: piezasPrincipales,
  examinar: examinarPieza,
  invariantes: [
    {
      nombre: 'en una struct, dos miembros nunca comparten un bit',
      seCumple: ({ agregado, parcial }) => {
        const conDatos = parcial.colocados
          .filter(({ bits }) => bits > 0)
          .toSorted((uno, otro) => uno.desde - otro.desde);
        return (
          agregado.clase === 'union' ||
          conDatos.every(({ desde }, indice) => {
            const previo = conDatos[indice - 1];
            return previo === undefined || desde >= previo.desde + previo.bits;
          })
        );
      },
    },
    {
      nombre: 'cada componente empieza en un múltiplo de su alineación, y un campo de bits cabe en su unidad',
      seCumple: ({ agregado, parcial }) =>
        parcial.colocados.every(({ desde, bits, alineacion, unidad }) =>
          unidad === 0
            ? desde % (8 * alineacion) === 0
            : agregado.empaquetado === true ||
              bits === 0 ||
              Math.floor(desde / unidad) === Math.floor((desde + bits - 1) / unidad),
        ),
    },
    {
      nombre: 'el tamaño contiene a todos los componentes y es múltiplo de la alineación',
      seCumple: ({ agregado, parcial, disposicion }) =>
        parcial.colocados.length <= componentes(agregado) &&
        bytesDe(parcial.bits) <= parcial.bytes &&
        (disposicion === null ||
          (parcial.colocados.length === componentes(agregado) &&
            disposicion.bytes % disposicion.alineacion === 0 &&
            parcial.colocados.every(({ desde, bits }) => bytesDe(desde + bits) <= disposicion.bytes))),
    },
    {
      nombre: 'dos objetos vacíos del mismo tipo nunca tienen la misma dirección',
      seCumple: ({ parcial }) =>
        new Set(parcial.vacios.map(({ tipo, desde }) => `${tipo} ${desde}`)).size === parcial.vacios.length,
    },
  ],
};
