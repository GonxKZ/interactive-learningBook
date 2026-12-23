/**
 * Las piezas de la mesa tal como están en cada instante: la dirección y sus trozos, cada núcleo con su
 * registro y sus TLB, las tablas línea a línea y bit a bit, los marcos con datos y las cuentas.
 */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { Cita, IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { hex, tamano } from '../comun/direcciones.ts';
import { enumerar, unaOVarias } from '../comun/numeros.ts';
import { esCanonica, LINEAS_POR_TABLA, mirarLinea, tieneBit } from './arquitecturas.ts';
import type { IdDeArquitectura, Lectura, Permisos } from './arquitecturas.ts';
import {
  abiertaPor,
  arquitecturaDe,
  elCamino,
  escritasEn,
  identificadorDe,
  lineaEn,
  nivelesDeLasTablas,
  primeraTabla,
  procesoLlamado,
  reglasDe,
} from './consultas.ts';
import { leerTrozo, trozosDe, type Trozo } from './lector.ts';
import {
  accionDelAcceso,
  deLaTabla,
  idDeAcceso,
  idDeAvisos,
  idDeLinea,
  idDeMarco,
  idDeNiveles,
  idDeNucleo,
  idDeRegistro,
  idDeTabla,
  idDeTlb,
  laTabla,
} from './textos.ts';
import type { EntradaDeTlb, EstadoDeTraduccion, NivelRecordado, Nucleo, Tarea } from './tipos.ts';

const SDM = 'intel-2026-sdm-vol3a';
const PRIVILEGED = '03-especificacion-2021-riscv-priv';
const GUIA_DE_ARM = '03-especificacion-2019-arm-mmu-guide-2020';

const CITA_DEL_RECORRIDO: Readonly<Record<IdDeArquitectura, Cita>> = {
  'x86-64': { recurso: SDM, lugar: '§5.5.4' },
  'x86-64-5': { recurso: SDM, lugar: '§5.5.4' },
  sv39: { recurso: PRIVILEGED, lugar: '§4.3.2 y §4.4' },
  aarch64: { recurso: GUIA_DE_ARM, lugar: '§3 y §4' },
};

/** Las cifras de la mesa salen de simular un ejemplo, no de medir una máquina. */
const cifra = (nombre: string, valor: number): Cifra => ({
  nombre,
  valor: numeroEscrito(valor),
  categoria: 'ilustracion',
});

const pieza = (
  id: IdPieza,
  padre: IdPieza | null,
  nombre: string,
  valor: string,
  explicacion: string,
  extra: Partial<Pick<PiezaViva, 'partes' | 'relaciones' | 'cifras' | 'cita'>> = {},
): PiezaViva => ({ id, padre, nombre, valor, explicacion, partes: [], relaciones: [], ...extra });

// ── La dirección ──

const QUE_DICE: Readonly<Record<'altos' | 'indice' | 'desplazamiento', string>> = {
  altos: 'El procesador no los usa para buscar.',
  indice: 'Dice qué línea hay que leer en esa tabla. Son nueve bits, y por eso cada tabla tiene 512 líneas.',
  desplazamiento:
    'Dice qué byte de la página es. No se traduce: pasa tal cual a la dirección física. Son doce bits, y por eso la página mide 4096 bytes.',
};

function trozoDeLaDireccion(estado: EstadoDeTraduccion, trozo: Trozo): PiezaViva {
  const { id, nombre, bit, ancho } = trozo;
  const { leidas, final } = elCamino(estado);
  const nivel = arquitecturaDe(estado).niveles.findIndex(
    (uno) => id !== 'direccion/altos' && uno.bit === bit,
  );
  const leida = leidas[nivel];
  const bits = `Bits ${bit} a ${bit + ancho - 1}.`;
  if (nivel === -1) {
    const queDice = id === 'direccion/altos' ? QUE_DICE.altos : QUE_DICE.desplazamiento;
    const regla =
      arquitecturaDe(estado).id === 'aarch64'
        ? ' Tienen que ser todos ceros o todos unos, y según lo que sean se parte de una tabla o de otra.'
        : ' Tienen que ser todos iguales al bit que va justo detrás; si no, la dirección no es válida.';
    return pieza(
      id,
      'direccion',
      nombre,
      leerTrozo(trozo, estado.direccion),
      `${bits} ${queDice}${id === 'direccion/altos' ? regla : ''}`,
    );
  }
  const sobra = leida === undefined && final.clase === 'pagina';
  const relaciones: RelacionViva[] =
    leida === undefined || estado.tablas[leida.marco] === undefined
      ? []
      : [{ tipo: 'apunta', hacia: idDeLinea(leida), explicacion: 'Es la línea que se lee con este índice.' }];
  const comentario = sobra
    ? 'La página es tan grande que el recorrido acaba antes de llegar aquí: estos bits forman parte del desplazamiento.'
    : QUE_DICE.indice;
  return pieza(id, 'direccion', nombre, leerTrozo(trozo, estado.direccion), `${bits} ${comentario}`, {
    relaciones,
  });
}

function direccion(estado: EstadoDeTraduccion): PiezaViva {
  const arquitectura = arquitecturaDe(estado);
  const valida = esCanonica(arquitectura, estado.direccion);
  return pieza(
    'direccion',
    null,
    'Dirección virtual',
    `${hex(estado.direccion)}${valida ? '' : ' (no es válida)'}`,
    `La dirección que usa el programa. En ${arquitectura.nombre} se usan ${arquitectura.bitsVirtuales} de sus 64 bits, partidos en ${arquitectura.niveles.length} índices y un desplazamiento.`,
    { partes: trozosDe(arquitectura).map(({ id }) => id), cita: CITA_DEL_RECORRIDO[arquitectura.id] },
  );
}

// ── Los núcleos ──

const loQuePermiten = ({
  usuario,
  leer,
  escribir,
  ejecutarEnUsuario,
  ejecutarEnSupervisor,
}: Permisos): string => {
  const acciones = [
    ...(leer ? ['leer'] : []),
    ...(escribir ? ['escribir'] : []),
    ...((usuario ? ejecutarEnUsuario : ejecutarEnSupervisor) ? ['ejecutar'] : []),
  ];
  return `${acciones.length === 0 ? 'nada' : enumerar(acciones)}${usuario ? '' : ', solo el sistema operativo'}`;
};

const idDeEntrada = (padre: string, { pagina, bits, identificador }: EntradaDeTlb): string =>
  `${padre}/pagina-${(pagina << BigInt(bits)).toString(16)}-${bits}-${identificador}`;
const idDeRecordado = (padre: string, { nivel, prefijo, identificador }: NivelRecordado): string =>
  `${padre}/nivel-${nivel}-${prefijo.toString(16)}-${identificador}`;

const deQuien = (estado: EstadoDeTraduccion, identificador: number): string =>
  estado.configuracion.procesos.find(({ nombre }) => identificadorDe(estado, nombre) === identificador)
    ?.nombre ?? '';

/** « de A», si hay más de un proceso y las entradas llevan su número. */
const suDueno = (estado: EstadoDeTraduccion, identificador: number): string =>
  estado.configuracion.conIdentificador && estado.configuracion.procesos.length > 1
    ? ` de ${deQuien(estado, identificador)}`
    : '';

function entradaDeTlb(estado: EstadoDeTraduccion, padre: string, entrada: EntradaDeTlb): PiezaViva {
  const { pagina, bits, marco, permisos, global, modificada, identificador } = entrada;
  const { identificador: sigla } = arquitecturaDe(estado);
  const etiqueta = estado.configuracion.conIdentificador
    ? ` Lleva el ${sigla} ${identificador}, el del proceso ${deQuien(estado, identificador)}.`
    : '';
  const primera = BigInt.asUintN(64, pagina << BigInt(bits));
  return pieza(
    idDeEntrada(padre, entrada),
    padre,
    `Página ${hex(primera)}${global ? '' : suDueno(estado, identificador)}`,
    `Marco ${hex(marco)}`,
    `Una página de ${tamano(2 ** bits)}. Permite ${loQuePermiten(permisos)}.${global ? ' Es global: vale para todos los procesos.' : etiqueta}${modificada ? '' : ' Consta como limpia, así que la primera escritura volverá a las tablas.'}`,
    {
      relaciones:
        estado.marcos[marco] === undefined
          ? []
          : [
              {
                tipo: 'apunta',
                hacia: idDeMarco(marco),
                explicacion: 'Dice que la página está en este marco.',
              },
            ],
    },
  );
}

function tlb(estado: EstadoDeTraduccion, nucleo: Nucleo, indice: number, cual: 1 | 2): PiezaViva {
  const id = idDeTlb(indice, cual);
  const entradas = cual === 1 ? nucleo.tlb1 : nucleo.tlb2;
  const capacidad = cual === 1 ? estado.configuracion.tlb1 : estado.configuracion.tlb2;
  return pieza(
    id,
    idDeNucleo(indice),
    cual === 1 ? 'TLB pequeña' : 'TLB grande',
    `${entradas.length} de ${unaOVarias(capacidad, 'entrada', 'entradas')}`,
    cual === 1
      ? 'Guarda las últimas traducciones que ha usado este núcleo. Si la página está aquí, no hay que leer ninguna tabla, salvo para apuntar en ella la primera escritura.'
      : 'Se mira cuando la pequeña no sabe la respuesta. Le caben más traducciones y tarda algo más.',
    {
      partes: entradas.map((entrada) => idDeEntrada(id, entrada)),
      relaciones: [
        {
          tipo: 'traduce',
          hacia: idDeNucleo(indice),
          explicacion: 'Le dice en qué marco está cada página que recuerda.',
        },
      ],
      cita: { recurso: SDM, lugar: '§5.10.2' },
    },
  );
}

function nivelesRecordados(estado: EstadoDeTraduccion, nucleo: Nucleo, indice: number): PiezaViva {
  const id = idDeNiveles(indice);
  return pieza(
    id,
    idDeNucleo(indice),
    'Tablas recordadas',
    `${nucleo.niveles.length} de ${unaOVarias(estado.configuracion.cacheDeNiveles, 'línea', 'líneas')}`,
    'Guarda las últimas líneas intermedias que ha leído este núcleo. No da la traducción entera, pero permite empezar el recorrido más abajo.',
    {
      partes: nucleo.niveles.map((uno) => idDeRecordado(id, uno)),
      cita: { recurso: '03-paper-2010-barr-pwc-2010', lugar: '§3' },
    },
  );
}

function nivelRecordado(estado: EstadoDeTraduccion, padre: string, recordado: NivelRecordado): PiezaViva {
  const { niveles } = arquitecturaDe(estado);
  const { nivel, marco, prefijo, identificador } = recordado;
  const desde = BigInt.asUintN(64, prefijo << BigInt(niveles[nivel]?.bit ?? 0));
  return pieza(
    idDeRecordado(padre, recordado),
    padre,
    `Direcciones${suDueno(estado, identificador)} que empiezan en ${hex(desde)}`,
    `Marco ${hex(marco)}`,
    `Para esas direcciones, el recorrido puede empezar en ${laTabla(niveles[nivel + 1]?.nombre ?? '')}.`,
    {
      relaciones:
        estado.tablas[marco] === undefined
          ? []
          : [
              {
                tipo: 'apunta',
                hacia: idDeTabla(marco),
                explicacion: 'Es la tabla en la que se puede empezar.',
              },
            ],
    },
  );
}

const PASOS_DEL_ACCESO = {
  tlb1: 'va a mirar en la TLB pequeña',
  tlb2: 'va a mirar en la TLB grande',
  niveles: 'va a mirar si recuerda alguna tabla del camino',
  dato: 'ya sabe la dirección física',
} as const;

const PASOS_DE_LA_RETIRADA = {
  invalidar: 'falta borrarla de su propia TLB',
  avisar: 'falta avisar a los demás núcleos',
  esperar: 'espera a que contesten los demás núcleos',
  soltar: 'falta soltar el marco',
} as const;

function tareaDelNucleo(estado: EstadoDeTraduccion, indice: number, tarea: Tarea): PiezaViva {
  const id = idDeAcceso(indice);
  const padre = idDeNucleo(indice);
  if (tarea.tipo === 'quitar') {
    return pieza(
      id,
      padre,
      'Lo que está haciendo',
      `Quitar la página de ${hex(tarea.orden.direccion)}: ${PASOS_DE_LA_RETIRADA[tarea.fase]}`,
      `El sistema operativo le quita una página al proceso ${tarea.proceso}. El marco no se puede dar a otro hasta que nadie recuerde la traducción.`,
      { cita: { recurso: SDM, lugar: '§5.10.5' } },
    );
  }
  const { orden, fase, nivel, marco, leidas, traduccion } = tarea;
  const nombre = arquitecturaDe(estado).niveles[nivel]?.nombre ?? '';
  const paso = fase === 'tabla' ? `va a leer una línea ${deLaTabla(nombre)}` : PASOS_DEL_ACCESO[fase];
  const relaciones: RelacionViva[] = [];
  if (fase === 'tabla' && estado.tablas[marco] !== undefined) {
    relaciones.push({
      tipo: 'necesita',
      hacia: idDeTabla(marco),
      explicacion: 'Es la próxima tabla que tiene que leer.',
    });
  }
  if (traduccion !== null && estado.marcos[traduccion.marco] !== undefined) {
    relaciones.push({
      tipo: 'necesita',
      hacia: idDeMarco(traduccion.marco),
      explicacion: 'Ahí está lo que busca.',
    });
  }
  return pieza(
    id,
    padre,
    'Lo que está haciendo',
    `${accionDelAcceso(orden.clase, orden.direccion, orden.variable).replace(/^./u, (letra) => letra.toUpperCase())}: ${paso}`,
    traduccion === null
      ? `Está buscando en qué marco cae esa dirección. De momento ha leído ${unaOVarias(leidas.length, 'línea', 'líneas')} de las tablas.`
      : `La dirección física es ${hex(traduccion.fisica)}: el marco y, detrás, el mismo desplazamiento.`,
    { relaciones },
  );
}

function registro(estado: EstadoDeTraduccion, { proceso }: Nucleo, indice: number): PiezaViva {
  const { registro: nombre, identificador: sigla, id } = arquitecturaDe(estado);
  const suyo = procesoLlamado(estado, proceso);
  const marco = primeraTabla(estado, proceso, estado.direccion);
  const numero = estado.configuracion.conIdentificador ? `, ${sigla} ${suyo?.identificador ?? 0}` : '';
  const mitades =
    id === 'aarch64'
      ? ' Hay dos: uno para las direcciones que empiezan por ceros y otro para las que empiezan por unos.'
      : '';
  return pieza(
    idDeRegistro(indice),
    idDeNucleo(indice),
    id === 'aarch64' ? 'Registros TTBR0 y TTBR1' : `Registro ${nombre}`,
    `Marco ${hex(marco)}${numero}`,
    `Dice en qué marco está la primera tabla del proceso que corre. Cambiar de proceso es, para la traducción, cambiar este registro.${mitades}`,
    {
      relaciones: [
        { tipo: 'apunta', hacia: idDeTabla(marco), explicacion: 'Aquí empiezan todos los recorridos.' },
      ],
      cita: CITA_DEL_RECORRIDO[id],
    },
  );
}

function avisos(nucleo: Nucleo, indice: number): PiezaViva {
  const { length } = nucleo.avisos;
  return pieza(
    idDeAvisos(indice),
    idDeNucleo(indice),
    'Avisos de otros núcleos',
    length === 0
      ? 'Ninguno'
      : enumerar(nucleo.avisos.map(({ de, direccion: cual }) => `el núcleo ${de}: ${hex(cual)} ya no vale`)),
    'Cada núcleo tiene su propia TLB. En x86-64 y en RISC-V solo la borra él, así que cuando otro quita una página le manda una interrupción para que lo haga.',
    { cita: { recurso: '03-paper-2013-clements-radixvm-2013', lugar: '§3.3' } },
  );
}

function nucleoEntero(estado: EstadoDeTraduccion, nucleo: Nucleo, indice: number): PiezaViva {
  const { tlb1, tlb2, cacheDeNiveles } = estado.configuracion;
  return pieza(
    idDeNucleo(indice),
    null,
    `Núcleo ${indice}`,
    `Corre el proceso ${nucleo.proceso}`,
    'Cada vez que una instrucción usa una dirección, el núcleo tiene que averiguar a qué sitio de la RAM corresponde.',
    {
      partes: [
        idDeRegistro(indice),
        ...(tlb1 > 0 ? [idDeTlb(indice, 1)] : []),
        ...(tlb2 > 0 ? [idDeTlb(indice, 2)] : []),
        ...(cacheDeNiveles > 0 ? [idDeNiveles(indice)] : []),
        ...(nucleo.tarea === null ? [] : [idDeAcceso(indice)]),
        ...(estado.nucleos.length > 1 ? [idDeAvisos(indice)] : []),
      ],
    },
  );
}

function piezasDelNucleo(estado: EstadoDeTraduccion, nucleo: Nucleo, indice: number): readonly PiezaViva[] {
  const { tlb1, tlb2, cacheDeNiveles } = estado.configuracion;
  return [
    nucleoEntero(estado, nucleo, indice),
    registro(estado, nucleo, indice),
    ...(tlb1 > 0
      ? [
          tlb(estado, nucleo, indice, 1),
          ...nucleo.tlb1.map((uno) => entradaDeTlb(estado, idDeTlb(indice, 1), uno)),
        ]
      : []),
    ...(tlb2 > 0
      ? [
          tlb(estado, nucleo, indice, 2),
          ...nucleo.tlb2.map((uno) => entradaDeTlb(estado, idDeTlb(indice, 2), uno)),
        ]
      : []),
    ...(cacheDeNiveles > 0
      ? [
          nivelesRecordados(estado, nucleo, indice),
          ...nucleo.niveles.map((uno) => nivelRecordado(estado, idDeNiveles(indice), uno)),
        ]
      : []),
    ...(nucleo.tarea === null ? [] : [tareaDelNucleo(estado, indice, nucleo.tarea)]),
    ...(estado.nucleos.length > 1 ? [avisos(nucleo, indice)] : []),
  ];
}

// ── Las tablas ──

interface BitDeLinea {
  readonly bit: number;
  readonly id: string;
  readonly nombre: string;
  readonly encendido: string;
  readonly apagado: string;
}

const bitDeLinea = (
  bit: number,
  id: string,
  nombre: string,
  encendido: string,
  apagado: string,
): BitDeLinea => ({
  bit,
  id,
  nombre,
  encendido,
  apagado,
});

/** El bit es de la línea y no del marco, así que apagado no quiere decir que nadie haya escrito (SDM §5.10.4.3). */
const SIN_ENCENDER_D =
  'El procesador no lo ha encendido desde que se apagó. No se entera de lo que se escribe por otra línea que lleve al mismo marco, ni de lo que escribe una TLB que ya lo daba por encendido.';

const BITS_DE_X86: readonly BitDeLinea[] = [
  bitDeLinea(
    0,
    'p',
    'Bit P, de presente',
    'La línea vale.',
    'La línea no lleva a ningún sitio y usarla es un fallo de página.',
  ),
  bitDeLinea(
    1,
    'rw',
    'Bit R/W, de escritura',
    'Se puede escribir, si lo permiten también las demás tablas del camino.',
    'Por aquí solo se puede leer.',
  ),
  bitDeLinea(
    2,
    'us',
    'Bit U/S, de usuario',
    'Los programas pueden pasar.',
    'Solo puede pasar el sistema operativo.',
  ),
  bitDeLinea(
    5,
    'a',
    'Bit A, de acceso',
    'El procesador ha pasado por esta línea.',
    'Nadie ha pasado por aquí desde que se apagó.',
  ),
  bitDeLinea(
    6,
    'd',
    'Bit D, de modificada',
    'Se ha escrito en la página pasando por esta línea.',
    SIN_ENCENDER_D,
  ),
  bitDeLinea(
    7,
    'ps',
    'Bit PS, de página grande',
    'El recorrido acaba aquí: la línea lleva a una página grande.',
    'La línea lleva a la tabla siguiente.',
  ),
  bitDeLinea(
    8,
    'g',
    'Bit G, de global',
    'La traducción vale para todos los procesos y no se borra al cambiar de uno a otro.',
    'La traducción es de un solo proceso.',
  ),
  bitDeLinea(
    63,
    'xd',
    'Bit XD, de no ejecutar',
    'Lo que haya ahí no se puede ejecutar.',
    'Se puede ejecutar, si lo permiten también las demás tablas del camino.',
  ),
];

const BITS_DE_SV39: readonly BitDeLinea[] = [
  bitDeLinea(
    0,
    'v',
    'Bit V, de válida',
    'La línea vale.',
    'La línea no lleva a ningún sitio y usarla es un fallo de página.',
  ),
  bitDeLinea(
    1,
    'r',
    'Bit R, de lectura',
    'Se puede leer.',
    'No se puede leer. Si W y X también están a cero, la línea lleva a otra tabla.',
  ),
  bitDeLinea(2, 'w', 'Bit W, de escritura', 'Se puede escribir.', 'No se puede escribir.'),
  bitDeLinea(3, 'x', 'Bit X, de ejecución', 'Se puede ejecutar.', 'No se puede ejecutar.'),
  bitDeLinea(
    4,
    'u',
    'Bit U, de usuario',
    'Es una página de los programas.',
    'Es una página del sistema operativo.',
  ),
  bitDeLinea(
    5,
    'g',
    'Bit G, de global',
    'La traducción vale para todos los procesos.',
    'La traducción es de un solo proceso.',
  ),
  bitDeLinea(
    6,
    'a',
    'Bit A, de acceso',
    'Se ha usado la página pasando por esta línea.',
    'El procesador no lo ha encendido desde que se apagó.',
  ),
  bitDeLinea(
    7,
    'd',
    'Bit D, de modificada',
    'Se ha escrito en la página pasando por esta línea.',
    SIN_ENCENDER_D,
  ),
];

const BITS_DE_AARCH64: readonly BitDeLinea[] = [
  bitDeLinea(
    0,
    'valida',
    'Bit de válida',
    'La línea vale.',
    'La línea no lleva a ningún sitio y usarla es un fallo de traducción.',
  ),
  bitDeLinea(
    1,
    'tipo',
    'Bit de tipo',
    'Lleva a la tabla siguiente o, en el último nivel, a una página de 4 KiB.',
    'Lleva a una página grande.',
  ),
  bitDeLinea(
    6,
    'ap-1',
    'Bit `AP[1]`, de usuario',
    'Los programas pueden entrar.',
    'Solo puede entrar el sistema operativo.',
  ),
  bitDeLinea(7, 'ap-2', 'Bit `AP[2]`, de solo lectura', 'No se puede escribir.', 'Se puede escribir.'),
  bitDeLinea(
    10,
    'af',
    'Bit AF, de acceso',
    'La página se puede usar.',
    'La página está, pero el primer uso avisará al sistema operativo.',
  ),
  bitDeLinea(
    11,
    'ng',
    'Bit nG, de no global',
    'La traducción es de un solo proceso.',
    'La traducción vale para todos los procesos.',
  ),
  bitDeLinea(
    53,
    'pxn',
    'Bit PXN',
    'El sistema operativo no puede ejecutarla.',
    'El sistema operativo puede ejecutarla.',
  ),
  bitDeLinea(54, 'uxn', 'Bit UXN', 'Los programas no pueden ejecutarla.', 'Los programas pueden ejecutarla.'),
];

const BITS_DE: Readonly<Record<IdDeArquitectura, readonly BitDeLinea[]>> = {
  'x86-64': BITS_DE_X86,
  'x86-64-5': BITS_DE_X86,
  sv39: BITS_DE_SV39,
  aarch64: BITS_DE_AARCH64,
};

/** Qué bit de los 64 es el que se llama así: el 1, si es el `rw` de x86-64. */
export const bitLlamado = (arquitectura: IdDeArquitectura, nombre: string): number =>
  BITS_DE[arquitectura].find(({ id }) => id === nombre)?.bit ?? 0;

/** Los que casi siempre están apagados y solo cuentan algo encendidos: la línea los enseña si lo están. */
const SOLO_ENCENDIDOS: readonly string[] = ['ps', 'g'];

/** Los bits que significan algo en esta línea. Una línea que no vale solo tiene uno: el que lo dice. */
function bitsDe(
  {
    id,
    niveles,
  }: { readonly id: IdDeArquitectura; readonly niveles: readonly { readonly pagina: number | null }[] },
  nivel: number,
  { valor, lectura }: { readonly valor: bigint; readonly lectura: Lectura },
): readonly BitDeLinea[] {
  const todos = BITS_DE[id].filter(
    ({ id: cual, bit }) => !SOLO_ENCENDIDOS.includes(cual) || tieneBit(valor, bit),
  );
  if (lectura.clase === 'ausente') return todos.slice(0, id === 'aarch64' ? 2 : 1);
  if (lectura.clase === 'pagina') {
    const esLaUltima = niveles[nivel]?.pagina === 12;
    return esLaUltima ? todos.filter(({ id: cual }) => cual !== 'ps') : todos;
  }
  if (lectura.clase === 'reservada') return todos;
  const deTabla: Readonly<Record<IdDeArquitectura, readonly string[]>> = {
    'x86-64': ['p', 'rw', 'us', 'a', 'xd'],
    'x86-64-5': ['p', 'rw', 'us', 'a', 'xd'],
    sv39: ['v', 'r', 'w', 'x'],
    aarch64: ['valida', 'tipo'],
  };
  return todos.filter(({ id: cual }) => deTabla[id].includes(cual));
}

function valorDeLinea(lectura: Lectura): string {
  switch (lectura.clase) {
    case 'ausente':
      return 'No lleva a ningún sitio';
    case 'reservada':
      return 'Tiene encendido un bit que tiene que estar a cero';
    case 'tabla':
      return `Tabla en el marco ${hex(lectura.marco)}`;
    case 'pagina':
      return `Página en el marco ${hex(lectura.marco)}, para ${loQuePermiten(lectura.permisos)}`;
  }
}

interface Fila {
  readonly marco: number;
  readonly nivel: number;
  readonly linea: number;
  /** Es la que mira la dirección que se está usando: se enseña bit a bit. */
  readonly mirada: boolean;
}

const loQueCubre = (estado: EstadoDeTraduccion, nivel: number): string =>
  tamano(2 ** (arquitecturaDe(estado).niveles[nivel]?.bit ?? 0));

/** Los bits que se enseñan de una línea: los de la que se lee, si las tablas se ven por dentro. */
function bitsALaVista(
  estado: EstadoDeTraduccion,
  { marco, nivel, linea, mirada }: Fila,
): readonly BitDeLinea[] {
  if (!mirada || !estado.configuracion.tablasPorDentro) return [];
  const arquitectura = arquitecturaDe(estado);
  const valor = lineaEn(estado.tablas, marco, linea);
  return bitsDe(arquitectura, nivel, {
    valor,
    lectura: mirarLinea(arquitectura, valor, nivel, reglasDe(estado)),
  });
}

function lineaDeLaTabla(estado: EstadoDeTraduccion, fila: Fila): PiezaViva {
  const { marco, nivel, linea } = fila;
  const arquitectura = arquitecturaDe(estado);
  const valor = lineaEn(estado.tablas, marco, linea);
  const lectura = mirarLinea(arquitectura, valor, nivel, reglasDe(estado));
  const id = idDeLinea({ marco, linea });
  const relaciones: RelacionViva[] = [];
  if (lectura.clase === 'tabla' && estado.tablas[lectura.marco] !== undefined) {
    relaciones.push({
      tipo: 'apunta',
      hacia: idDeTabla(lectura.marco),
      explicacion: 'Es la tabla en la que sigue el recorrido.',
    });
  }
  if (lectura.clase === 'pagina' && estado.marcos[lectura.marco] !== undefined) {
    relaciones.push({
      tipo: 'apunta',
      hacia: idDeMarco(lectura.marco),
      explicacion: 'Es la página que se buscaba.',
    });
  }
  return pieza(
    id,
    idDeTabla(marco),
    `Línea ${linea} del marco ${hex(marco)}`,
    `${valorDeLinea(lectura)} (${hex(valor)})`,
    `Son 64 bits en la dirección física ${hex(marco * 4096 + linea * 8)}, y valen para ${loQueCubre(estado, nivel)} de direcciones.`,
    { partes: bitsALaVista(estado, fila).map((bit) => `${id}/bit-${bit.id}`), relaciones },
  );
}

function bitsDeLaLinea(estado: EstadoDeTraduccion, fila: Fila): readonly PiezaViva[] {
  const { marco, linea } = fila;
  const valor = lineaEn(estado.tablas, marco, linea);
  const padre = idDeLinea({ marco, linea });
  return bitsALaVista(estado, fila).map(({ bit, id, nombre, encendido, apagado }) =>
    pieza(
      `${padre}/bit-${id}`,
      padre,
      `${nombre}, en la línea ${linea} del marco ${hex(marco)}`,
      tieneBit(valor, bit) ? '1' : '0',
      `Bit ${bit}. ${tieneBit(valor, bit) ? encendido : apagado}`,
    ),
  );
}

function filasDe(estado: EstadoDeTraduccion, marco: number, nivel: number): readonly Fila[] {
  const abierta = abiertaPor(estado, marco);
  if (abierta === null) return [];
  const { laSuya, vecinas } = abierta;
  return [laSuya, ...vecinas]
    .toSorted((a, b) => a - b)
    .map((linea) => ({ marco, nivel, linea, mirada: linea === laSuya }));
}

function tabla(estado: EstadoDeTraduccion, marco: number, nivel: number, filas: readonly Fila[]): PiezaViva {
  const { niveles, id } = arquitecturaDe(estado);
  const nombre = niveles[nivel]?.nombre ?? '';
  const duenos = estado.configuracion.procesos.filter(
    ({ raiz, raizAlta }) => raiz === marco || raizAlta === marco,
  );
  const deQuienEs = duenos.length === 0 ? '' : ` de ${enumerar(duenos.map((uno) => uno.nombre))}`;
  const llenas = escritasEn(estado, marco).length;
  const loQueSeVe =
    filas.length === 0
      ? 'Está cerrada porque la dirección que se está mirando no pasa por ella.'
      : estado.configuracion.tablasPorDentro
        ? 'Solo se ven las líneas escritas y la que se está buscando.'
        : 'Aquí solo se ve la línea que se está buscando.';
  return pieza(
    idDeTabla(marco),
    null,
    `${nombre.startsWith('Nivel') ? `Tabla de ${nombre.toLowerCase()}` : nombre}${deQuienEs}`,
    `En el marco ${hex(marco)}, con ${unaOVarias(llenas, 'línea escrita', 'líneas escritas')} de ${LINEAS_POR_TABLA}`,
    `Una tabla ocupa una página de 4 KiB: 512 líneas de ocho bytes. Cada línea de esta cubre ${loQueCubre(estado, nivel)} de direcciones. ${loQueSeVe}`,
    { partes: filas.map(idDeLinea), cita: CITA_DEL_RECORRIDO[id] },
  );
}

const piezasDeLasTablas = (estado: EstadoDeTraduccion): readonly PiezaViva[] =>
  [...nivelesDeLasTablas(estado)].flatMap(([marco, nivel]) => {
    const filas = filasDe(estado, marco, nivel);
    return [
      tabla(estado, marco, nivel, filas),
      ...filas.flatMap((fila) => [lineaDeLaTabla(estado, fila), ...bitsDeLaLinea(estado, fila)]),
    ];
  });

// ── La memoria y las cuentas ──

function piezasDeLaRam(estado: EstadoDeTraduccion): readonly PiezaViva[] {
  const marcos = Object.entries(estado.marcos).map(([marco, contenido]) => ({
    marco: Number(marco),
    ...contenido,
  }));
  const libres = marcos.filter(({ de }) => de.length === 0).length;
  return [
    pieza(
      'ram',
      null,
      'Marcos con datos',
      `${unaOVarias(marcos.length, 'marco', 'marcos')}, ${unaOVarias(libres, 'libre', 'libres')}`,
      'La parte de la RAM donde están las páginas de los procesos. Las tablas también están en la RAM, en otros marcos.',
      { partes: marcos.map(({ marco }) => idDeMarco(marco)) },
    ),
    ...marcos.map(({ marco, de, contenido }) =>
      pieza(
        idDeMarco(marco),
        'ram',
        `Marco ${hex(marco)}`,
        `«${contenido}», ${de.length === 0 ? 'libre' : `de ${enumerar(de)}`}`,
        de.length > 1
          ? 'El sistema operativo se lo ha dado a varios procesos.'
          : de.length === 0
            ? 'No es de nadie. Conserva lo último que se escribió en él hasta que el sistema operativo se lo dé a otro proceso.'
            : 'El sistema operativo se lo ha dado a un solo proceso.',
      ),
    ),
  ];
}

function cuentas(estado: EstadoDeTraduccion): PiezaViva {
  const { cuentas: hechas } = estado;
  const alDato = hechas.datos === 0 ? 'ningún dato' : unaOVarias(hechas.datos, 'dato', 'datos');
  const ahorradas = estado.hechos.reduce(
    (suma, { sinAtajos, lecturas }) => suma + Math.max(0, sinAtajos - lecturas),
    0,
  );
  return pieza(
    'cuentas',
    null,
    'Cuentas',
    `${unaOVarias(hechas.lecturasDeTablas, 'línea de tablas leída', 'líneas de tablas leídas')} para llegar a ${alDato}`,
    'Las tablas están en la RAM: leer una línea cuesta lo mismo que leer un dato, salvo que esté en una caché.',
    {
      cifras: [
        cifra('Accesos pedidos', hechas.accesos),
        cifra('Líneas de tablas leídas', hechas.lecturasDeTablas),
        cifra('Líneas que no ha hecho falta leer', ahorradas),
        cifra('Datos leídos o escritos', hechas.datos),
        cifra('Aciertos en la TLB pequeña', hechas.aciertosEnTlb1),
        cifra('Aciertos en la TLB grande', hechas.aciertosEnTlb2),
        cifra('Recorridos por las tablas', hechas.recorridos),
        cifra('Recorridos que empezaron más abajo', hechas.aciertosDeNiveles),
        cifra('Excepciones', hechas.excepciones),
        cifra('Avisos a otros núcleos', hechas.avisos),
      ],
    },
  );
}

const todas = (estado: EstadoDeTraduccion): readonly PiezaViva[] => [
  direccion(estado),
  ...trozosDe(arquitecturaDe(estado)).map((trozo) => trozoDeLaDireccion(estado, trozo)),
  ...estado.nucleos.flatMap((nucleo, indice) => piezasDelNucleo(estado, nucleo, indice)),
  ...piezasDeLasTablas(estado),
  ...piezasDeLaRam(estado),
  cuentas(estado),
];

/** Cada estado se examina muchas veces, una por pieza, y siempre da las mismas. */
const guardadas = new WeakMap<EstadoDeTraduccion, ReadonlyMap<IdPieza, PiezaViva>>();

function porId(estado: EstadoDeTraduccion): ReadonlyMap<IdPieza, PiezaViva> {
  const antes = guardadas.get(estado);
  if (antes !== undefined) return antes;
  const mapa = new Map(todas(estado).map((una) => [una.id, una]));
  guardadas.set(estado, mapa);
  return mapa;
}

export const piezas = (estado: EstadoDeTraduccion): readonly IdPieza[] =>
  [...porId(estado).values()].filter(({ padre }) => padre === null).map(({ id }) => id);

export const examinar = (estado: EstadoDeTraduccion, id: IdPieza): PiezaViva | null =>
  porId(estado).get(id) ?? null;
