/** Un ejecutable con sus traducciones, una tarjeta y un controlador, y lo que pasa al lanzar el primer kernel. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor, Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { examinar, piezas } from './piezas.ts';
import { conPunto, mirarCubin, mirarPtx, versionDePtx } from './reglas.ts';
import type { Motivo, Tarjeta, Virtual } from './reglas.ts';

export interface Configuracion {
  /** Los cubins que lleva el ejecutable, de menor a mayor. */
  readonly cubins: readonly Tarjeta[];
  readonly ptx: Virtual | null;
  /** El CUDA con el que se compiló. El 4 es la 13.4. */
  readonly compilador: number;
  readonly tarjeta: Tarjeta;
  readonly controlador: number;
}

export type Final =
  | { readonly tipo: 'con-cubin'; readonly cubin: Tarjeta }
  | { readonly tipo: 'traducido' }
  | { readonly tipo: 'sin-nada-que-valga' }
  | { readonly tipo: 'ptx-demasiado-nuevo' }
  | { readonly tipo: 'vacio' };

export interface Estado {
  readonly con: Configuracion;
  /** Cuántas traducciones se han mirado. El PTX es la última. */
  readonly miradas: number;
  readonly final: Final | null;
}

export interface Accion {
  readonly tipo: 'mirar' | 'traducir' | 'lanzar';
}

export type Suceso =
  | { readonly tipo: 'cubin'; readonly cubin: Tarjeta; readonly tarjeta: Tarjeta; readonly motivo: Motivo }
  | { readonly tipo: 'ptx'; readonly virtual: Virtual; readonly tarjeta: Tarjeta; readonly motivo: Motivo }
  | {
      readonly tipo: 'acaba';
      readonly final: Final;
      readonly tarjeta: Tarjeta;
      readonly compilador: number;
      readonly controlador: number;
      readonly llevaPtx: boolean;
    }
  | { readonly tipo: 'no-toca' };

/** De los que valen, el de número más alto, que es el que ha cogido el controlador en todas las pruebas. */
export const mejorCubin = ({ cubins, tarjeta }: Configuracion): Tarjeta | null =>
  cubins.findLast((cubin) => mirarCubin(cubin, tarjeta) === 'vale') ?? null;

const siguiente = ({ con, miradas, final }: Estado): Accion | null => {
  if (final !== null) return null;
  if (miradas < con.cubins.length) return { tipo: 'mirar' };
  if (mejorCubin(con) !== null || con.ptx === null) return { tipo: 'lanzar' };
  if (miradas === con.cubins.length) return { tipo: 'mirar' };
  return { tipo: mirarPtx(con.ptx, con.tarjeta) === 'vale' ? 'traducir' : 'lanzar' };
};

function mirar(estado: Estado): readonly [Estado, Suceso] {
  const { con, miradas } = estado;
  const { tarjeta } = con;
  const nuevo = { ...estado, miradas: miradas + 1 };
  const cubin = con.cubins[miradas];
  if (cubin !== undefined)
    return [nuevo, { tipo: 'cubin', cubin, tarjeta, motivo: mirarCubin(cubin, tarjeta) }];
  if (con.ptx === null) return [estado, { tipo: 'no-toca' }];
  return [nuevo, { tipo: 'ptx', virtual: con.ptx, tarjeta, motivo: mirarPtx(con.ptx, tarjeta) }];
}

function acabar(estado: Estado, final: Final): readonly [Estado, Suceso] {
  const { tarjeta, compilador, controlador, ptx } = estado.con;
  return [
    { ...estado, final },
    { tipo: 'acaba', final, tarjeta, compilador, controlador, llevaPtx: ptx !== null },
  ];
}

const traducir = (estado: Estado): readonly [Estado, Suceso] =>
  acabar(estado, {
    tipo: estado.con.compilador > estado.con.controlador ? 'ptx-demasiado-nuevo' : 'traducido',
  });

function lanzar(estado: Estado): readonly [Estado, Suceso] {
  const cubin = mejorCubin(estado.con);
  if (cubin !== null) return acabar(estado, { tipo: 'con-cubin', cubin });
  const vacio = estado.con.cubins.length === 0 && estado.con.ptx === null;
  return acabar(estado, { tipo: vacio ? 'vacio' : 'sin-nada-que-valga' });
}

const HACER = { mirar, traducir, lanzar };

function porQue(motivo: Motivo, suya: string, tarjeta: Tarjeta): string {
  const esta = conPunto(tarjeta);
  switch (motivo) {
    case 'vale':
      return `vale para una ${esta}`;
    case 'otra-generacion':
      return `no vale, porque una ${esta} es de otra generación`;
    case 'mas-nueva':
      return `no vale, porque pide una ${suya} y esta es una ${esta}`;
    case 'solo-esa':
      return `no vale, porque es solo para la ${suya}`;
  }
}

function contarElFinal({
  final,
  tarjeta,
  compilador,
  controlador,
  llevaPtx,
}: Extract<Suceso, { tipo: 'acaba' }>): string {
  switch (final.tipo) {
    case 'con-cubin':
      return `Arranca con el cubin \`sm_${final.cubin}\`.${llevaPtx ? ' El PTX no se usa.' : ''}`;
    case 'traducido':
      return `El controlador lee PTX ${versionDePtx(controlador)} y este es ${versionDePtx(compilador)}. Lo traduce para la ${conPunto(tarjeta)}, y el kernel arranca.`;
    case 'ptx-demasiado-nuevo':
      return `El PTX es ${versionDePtx(compilador)} y este controlador solo llega a ${versionDePtx(controlador)}. No lo traduce, y sale el error 222.`;
    case 'sin-nada-que-valga':
      return `No hay nada que una ${conPunto(tarjeta)} pueda ejecutar, y sale el error 209.`;
    case 'vacio':
      return 'El ejecutable no lleva ninguna traducción. Elige al menos una.';
  }
}

function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'cubin':
      return {
        texto: `El cubin \`sm_${suceso.cubin}\` ${porQue(suceso.motivo, conPunto(suceso.cubin), suceso.tarjeta)}.`,
      };
    case 'ptx': {
      const suya = suceso.virtual.replace(/^(\d)/u, '$1.');
      return {
        texto: `No hay ningún cubin que valga y se mira el PTX. El de \`compute_${suceso.virtual}\` ${porQue(suceso.motivo, suya.replace('a', ''), suceso.tarjeta)}.`,
      };
    }
    case 'acaba':
      return { texto: contarElFinal(suceso) };
    case 'no-toca':
      return { texto: 'Eso no se puede hacer ahora.' };
  }
}

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-que-arranca-donde',
  iniciar: (con) => ({ con, miradas: 0, final: null }),
  reducir: (estado, accion) => {
    if (siguiente(estado)?.tipo !== accion.tipo) return { estado, sucesos: [{ tipo: 'no-toca' }] };
    const [nuevo, suceso] = HACER[accion.tipo](estado);
    return { estado: nuevo, sucesos: [suceso] };
  },
  siguiente,
  describir: ({ tipo }, { con, miradas }) => {
    if (tipo === 'traducir') return 'Traducir el PTX';
    if (tipo === 'lanzar') return 'Lanzar el kernel';
    const cubin = con.cubins[miradas];
    return cubin === undefined ? 'Mirar el PTX' : `Mirar el cubin sm_${cubin}`;
  },
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'solo arranca con un cubin que lleva dentro y que vale para la tarjeta',
      seCumple: ({ con, final }) =>
        final?.tipo !== 'con-cubin' ||
        (con.cubins.includes(final.cubin) && mirarCubin(final.cubin, con.tarjeta) === 'vale'),
    },
    {
      nombre: 'solo se traduce un PTX que vale para la tarjeta y que el controlador sabe leer',
      seCumple: ({ con, final }) =>
        final?.tipo !== 'traducido' ||
        (con.ptx !== null && mirarPtx(con.ptx, con.tarjeta) === 'vale' && con.compilador <= con.controlador),
    },
    {
      nombre: 'no se miran más traducciones de las que hay',
      seCumple: ({ con, miradas }) => miradas <= con.cubins.length + (con.ptx === null ? 0 : 1),
    },
  ],
};

/** El ejecutable de la salida que va justo delante en el capítulo. */
const PARA_DOS_TARJETAS: Configuracion = {
  cubins: [75, 89],
  ptx: '75',
  compilador: 4,
  tarjeta: 89,
  controlador: 2,
};

/** Lo que guarda `nvcc` 13.4 cuando no se le dice ninguna arquitectura. */
const SIN_DECIR_NADA: Configuracion = { ...PARA_DOS_TARJETAS, cubins: [75] };

const guia = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar });

export const mesaDeQueArrancaDonde: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-que-arranca-donde',
    titulo: 'Qué arranca en cada tarjeta',
    resumen:
      'Un ejecutable con los cubins y el PTX que se elijan, lanzado en una tarjeta y con un controlador.',
    representa: [
      'Un cubin vale para las tarjetas de su generación que tengan su segundo número o uno mayor.',
      'Un PTX vale para su tarjeta y las siguientes, y además el controlador tiene que saber leer su versión.',
    ],
    omite: [
      'Con qué criterio elige entre varios cubins que valen. La guía dice que coge el que más conviene. En nueve pruebas con una 8.9 ha sido el de número más alto, y es lo que se hace aquí.',
      'El orden en el que mira las cosas el controlador. Se sabe con qué se queda, y aquí se va de una en una para poder contarlo.',
      'Las tarjetas de la 10 en adelante, que rehacen un cubin de su familia antes de ejecutarlo.',
      'La caché de cómputo. Si el PTX ya se había traducido, no se traduce otra vez.',
      'Los controladores de otra versión mayor de CUDA.',
    ],
    fuentes: [
      guia('§1.3.4.1 y §1.3.4.2, págs. 17 y 18'),
      { recurso: '17-2026-nvidia-ptx-isa-9-5', lugar: 'Tabla de versiones, pág. 978' },
      { recurso: '17-2026-nvidia-cuda-compatibility', lugar: '§1 y §2.2, págs. 5 y 9' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'cuatro-casos',
      titulo: 'Un ejecutable para dos tarjetas',
      invitacion:
        'Lleva dos cubins y un PTX. Cambia lo que lleva, la tarjeta o el controlador, y mira si arranca.',
      configuracion: PARA_DOS_TARJETAS,
      horizonte: 7,
      fotogramas: [0, 1, 2, 3],
    },
    {
      id: 'dos-controladores',
      titulo: 'El mismo programa con dos controladores',
      invitacion: 'Se ha compilado con CUDA 13.4 sin decir para qué tarjeta, y se lanza en una 8.9.',
      configuracion: SIN_DECIR_NADA,
      comparar: {
        rotulos: ['Controlador de la 13.2', 'Controlador de la 13.4'],
        configuracion: { ...SIN_DECIR_NADA, controlador: 4 },
      },
      horizonte: 7,
      fotogramas: [0, 1, 2, 3],
    },
  ],
};

export default registrar(mesaDeQueArrancaDonde);
