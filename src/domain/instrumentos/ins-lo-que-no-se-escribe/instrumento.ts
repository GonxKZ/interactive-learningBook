/**
 * El mismo cálculo en siete lenguajes, paso a paso y por el mismo punto en todos. El lector avanza, cambia de
 * lenguaje y enciende lo que ese lenguaje hace sin que nadie lo haya escrito.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor, Narracion, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { avanzar, iniciar } from './maquina.ts';
import type { EstadoDelCalculo } from './maquina.ts';
import { OPERACIONES, PROGRAMAS } from './programas.ts';
import type { Callada, Lenguaje, Operacion } from './programas.ts';
import { calladasDe } from './texto.ts';

export interface Configuracion {
  readonly lenguaje: Lenguaje;
  /** Si el programa de C se ve al lado, para compararlos. */
  readonly alLadoDeC: boolean;
  /** Si se enseña lo que ocurre sin estar escrito. */
  readonly calladas: boolean;
}

export interface Estado extends Configuracion {
  readonly calculo: EstadoDelCalculo;
}

export type Accion =
  | { readonly tipo: 'avanzar' }
  | { readonly tipo: 'cambiar-de-lenguaje'; readonly a: Lenguaje }
  | { readonly tipo: 'ensenar-lo-callado'; readonly si: boolean };

export type Suceso =
  | {
      readonly tipo: 'operacion';
      readonly operacion: Operacion;
      readonly antes: number | null;
      readonly calculo: EstadoDelCalculo;
    }
  | { readonly tipo: 'callada'; readonly operacion: Operacion; readonly id: string; readonly queHace: string }
  | { readonly tipo: 'ya-ha-terminado' }
  | { readonly tipo: 'otro-lenguaje'; readonly lenguaje: Lenguaje }
  | { readonly tipo: 'mismo-lenguaje'; readonly lenguaje: Lenguaje }
  | { readonly tipo: 'se-ensena'; readonly lenguaje: Lenguaje; readonly cuantas: number }
  | { readonly tipo: 'se-esconde' }
  | { readonly tipo: 'ya-estaba' };

const VUELTAS = 3;

const NOMBRES: Readonly<Record<Operacion, string>> = {
  arrancar: 'Arrancar',
  crear: 'Crear la partícula',
  preguntar: 'Preguntar si hay otra vuelta',
  llamar: 'Llamar a `mover`',
  sumar: 'Sumar la velocidad',
  volver: 'Volver de `mover`',
  imprimir: 'Imprimir',
  terminar: 'Terminar',
};

const QUE_HACE: Readonly<Record<Operacion, string>> = {
  arrancar: 'Es por donde empieza a ejecutarse el programa.',
  crear: 'Da sitio a la partícula y le pone su posición y su velocidad.',
  preguntar: 'Decide si el bucle da otra vuelta o si ha terminado.',
  llamar: 'Lleva la ejecución a `mover` y le dice con qué partícula trabaja.',
  sumar: 'Es la única cuenta del programa. La posición nueva es la vieja más la velocidad.',
  volver: 'La ejecución regresa al lugar desde el que se había llamado.',
  imprimir: 'Escribe una línea con el número de la vuelta y la posición.',
  terminar: 'No queda nada por hacer, y el programa acaba.',
};

function reducirAvanzar(estado: Estado): {
  readonly estado: Estado;
  readonly sucesos: readonly [Suceso, ...Suceso[]];
} {
  const calculo = avanzar(estado.calculo);
  const { operacion } = calculo;
  if (calculo === estado.calculo || operacion === null) {
    return { estado, sucesos: [{ tipo: 'ya-ha-terminado' }] };
  }
  const calladas = estado.calladas ? calladasDe(PROGRAMAS[estado.lenguaje], operacion) : [];
  return {
    estado: { ...estado, calculo },
    sucesos: [
      { tipo: 'operacion', operacion, antes: estado.calculo.x, calculo },
      ...calladas.map(({ id, queHace }): Suceso => ({ tipo: 'callada', operacion, id, queHace })),
    ],
  };
}

function narrarOperacion({ operacion, antes, calculo }: Extract<Suceso, { tipo: 'operacion' }>): string {
  const { vuelta, x, v, salida } = calculo;
  switch (operacion) {
    case 'arrancar':
      return 'Empieza el programa.';
    case 'crear':
      return `Nace la partícula, con \`x\` a ${String(x)} y \`v\` a ${String(v)}.`;
    case 'preguntar':
      return salida.length === VUELTAS
        ? 'No quedan vueltas por dar.'
        : `Queda una vuelta por dar, la ${String(vuelta)}.`;
    case 'llamar':
      return 'Se llama a `mover`.';
    case 'sumar':
      return `\`x\` pasa de ${String(antes)} a ${String(x)}.`;
    case 'volver':
      return '`mover` ha terminado y se vuelve al bucle.';
    case 'imprimir':
      return `Se escribe \`${salida.at(-1) ?? ''}\`.`;
    case 'terminar':
      return 'El programa termina.';
  }
}

/** Lo que cambia con cada operación. Las que no cambian ningún valor solo mueven el lugar por donde se va. */
const CAMBIA: Readonly<Partial<Record<Operacion, readonly string[]>>> = {
  crear: ['x', 'v'],
  sumar: ['x'],
  imprimir: ['salida'],
};

function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'operacion':
      return { texto: narrarOperacion(suceso), piezas: ['programa', ...(CAMBIA[suceso.operacion] ?? [])] };
    case 'callada':
      return { texto: `Sin estar escrito: ${suceso.queHace}`, piezas: [`${suceso.operacion}/${suceso.id}`] };
    case 'ya-ha-terminado':
      return { texto: 'El programa ya ha terminado.' };
    case 'otro-lenguaje':
      return {
        texto: `El mismo cálculo, escrito en ${PROGRAMAS[suceso.lenguaje].nombre}. Va por el mismo punto.`,
        piezas: ['programa'],
      };
    case 'mismo-lenguaje':
      return { texto: `Ya estás leyendo el de ${PROGRAMAS[suceso.lenguaje].nombre}.` };
    case 'se-ensena': {
      const { nombre } = PROGRAMAS[suceso.lenguaje];
      return suceso.cuantas === 0
        ? { texto: `En ${nombre} no hay nada que enseñar. Todo está escrito.` }
        : {
            texto: `Aparece lo que ${nombre} hace sin que esté escrito. Son ${String(suceso.cuantas)} cosas.`,
          };
    }
    case 'se-esconde':
      return { texto: 'Queda solo lo que está escrito.' };
    case 'ya-estaba':
      return { texto: 'Ya estaba así.' };
  }
}

const valorDe = (numero: number | null): string => (numero === null ? 'sin crear' : String(numero));

function examinarPrograma({ lenguaje, calculo }: Estado): PiezaViva {
  const { nombre, archivo } = PROGRAMAS[lenguaje];
  const { operacion } = calculo;
  return {
    id: 'programa',
    padre: null,
    nombre: `El programa en ${nombre}`,
    valor: archivo,
    explicacion: 'Mueve una partícula tres veces y escribe dónde está después de cada una.',
    partes: OPERACIONES,
    relaciones:
      operacion === null
        ? []
        : [{ tipo: 'apunta', hacia: operacion, explicacion: 'Es lo último que ha hecho.' }],
  };
}

function examinarOperacion({ lenguaje, calladas }: Estado, operacion: Operacion): PiezaViva {
  const programa = PROGRAMAS[lenguaje];
  const lugares = programa.donde[operacion]
    .flatMap(({ en, marca = en }) => marca.split('\n'))
    .map((linea) => `\`${linea}\``);
  return {
    id: operacion,
    padre: 'programa',
    nombre: NOMBRES[operacion],
    valor: lugares.join(' … '),
    explicacion: QUE_HACE[operacion],
    partes: calladas ? calladasDe(programa, operacion).map(({ id }) => `${operacion}/${id}`) : [],
    relaciones: [],
  };
}

const examinarCallada = ({ id, nombre, operacion, queHace, seComprueba }: Callada): PiezaViva => ({
  id: `${operacion}/${id}`,
  padre: operacion,
  nombre,
  valor: 'no está escrito',
  explicacion: `${queHace} ${seComprueba}`,
  partes: [],
  relaciones: [],
});

const suelta = (id: string, nombre: string, valor: string, explicacion: string): PiezaViva => ({
  id,
  padre: null,
  nombre,
  valor,
  explicacion,
  partes: [],
  relaciones: [],
});

function examinar(estado: Estado, id: string): PiezaViva | null {
  const { calculo } = estado;
  switch (id) {
    case 'programa':
      return examinarPrograma(estado);
    case 'programa-de-c':
      return estado.alLadoDeC
        ? suelta(
            id,
            'El programa en C',
            PROGRAMAS.c.archivo,
            'Hace las mismas operaciones y va por el mismo punto.',
          )
        : null;
    case 'x':
      return suelta(
        id,
        'La posición',
        valorDe(calculo.x),
        'Crece lo que diga la velocidad cada vez que se llama a `mover`.',
      );
    case 'v':
      return suelta(id, 'La velocidad', valorDe(calculo.v), 'Nadie la cambia en todo el programa.');
    case 'salida':
      return suelta(
        id,
        'Lo último que se ha escrito',
        calculo.salida.at(-1) ?? 'nada',
        'Los siete programas escriben las mismas tres líneas.',
      );
    default: {
      const operacion = OPERACIONES.find((una) => una === id);
      if (operacion !== undefined) return examinarOperacion(estado, operacion);
      const callada = estado.calladas
        ? PROGRAMAS[estado.lenguaje].calladas.find((una) => `${una.operacion}/${una.id}` === id)
        : undefined;
      return callada === undefined ? null : examinarCallada(callada);
    }
  }
}

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-lo-que-no-se-escribe',
  iniciar: ({ lenguaje, alLadoDeC, calladas }) => ({ lenguaje, alLadoDeC, calladas, calculo: iniciar() }),
  reducir: (estado, accion) => {
    if (accion.tipo === 'avanzar') return reducirAvanzar(estado);
    if (accion.tipo === 'cambiar-de-lenguaje') {
      const lenguaje = accion.a;
      if (lenguaje === estado.lenguaje) return { estado, sucesos: [{ tipo: 'mismo-lenguaje', lenguaje }] };
      return { estado: { ...estado, lenguaje }, sucesos: [{ tipo: 'otro-lenguaje', lenguaje }] };
    }
    if (accion.si === estado.calladas) return { estado, sucesos: [{ tipo: 'ya-estaba' }] };
    const { lenguaje } = estado;
    return {
      estado: { ...estado, calladas: accion.si },
      sucesos: [
        accion.si
          ? { tipo: 'se-ensena', lenguaje, cuantas: PROGRAMAS[lenguaje].calladas.length }
          : { tipo: 'se-esconde' },
      ],
    };
  },
  siguiente: ({ calculo }) => (calculo.operacion === 'terminar' ? null : { tipo: 'avanzar' }),
  describir: (accion, { calculo }) => {
    if (accion.tipo === 'cambiar-de-lenguaje') return `Leer el de ${PROGRAMAS[accion.a].nombre}`;
    if (accion.tipo === 'ensenar-lo-callado')
      return accion.si ? 'Enseñar lo que no está escrito' : 'Dejar solo lo escrito';
    return NOMBRES[avanzar(calculo).operacion ?? 'arrancar'];
  },
  narrar,
  piezas: ({ alLadoDeC }) => ['programa', ...(alLadoDeC ? ['programa-de-c'] : []), 'x', 'v', 'salida'],
  examinar,
  invariantes: [
    {
      nombre: 'la posición es la velocidad por las veces que se ha sumado',
      seCumple: ({ calculo: { x, v, salida, operacion } }) =>
        x === null ||
        x === Number(v) * (salida.length + (operacion === 'sumar' || operacion === 'volver' ? 1 : 0)),
    },
    {
      nombre: 'hay una línea escrita por cada vuelta terminada',
      seCumple: ({ calculo: { salida, vuelta } }) => salida.length === vuelta || salida.length === vuelta - 1,
    },
  ],
};

export const mesaDeLoQueNoSeEscribe: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-lo-que-no-se-escribe',
    titulo: 'El mismo cálculo en siete lenguajes',
    resumen: 'Una partícula avanza tres veces en C, C++, Java, Python, Rust, TypeScript y Bash.',
    representa: [
      'Dónde está en cada programa la orden que se ejecuta, y qué valen las variables después.',
      'Lo que cada lenguaje hace sin que nadie lo haya escrito, con la manera de comprobarlo.',
    ],
    omite: [
      'Lo que hacen el compilador y la máquina por debajo. Un paso de estos puede ser una instrucción o varios miles.',
      'Lo que tarda cada lenguaje.',
      'Lo que ocurre antes de la primera línea y después de la última, como cargar la máquina virtual de Java.',
    ],
    fuentes: [
      { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.5.2' },
      { recurso: '09-2026-jls27', lugar: '§15.18.1' },
      { recurso: '10-2026-the-rust-programming-language-print', lugar: '§5.3' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'al-lado-de-c',
      titulo: 'Al lado del de C',
      invitacion:
        'Elige un lenguaje que no hayas visto nunca y hazlo avanzar. Los dos van por el mismo punto.',
      configuracion: { lenguaje: 'rust', alLadoDeC: true, calladas: false },
      horizonte: 19,
      fotogramas: [2, 5, 7],
    },
    {
      id: 'lo-que-falta',
      titulo: 'Lo que no está escrito',
      invitacion: 'Avanza y mira lo que aparece en el lugar en que ocurre. Después cambia de lenguaje.',
      configuracion: { lenguaje: 'cpp', alLadoDeC: false, calladas: true },
      horizonte: 19,
      fotogramas: [4, 5, 19],
    },
  ],
};

export default registrar(mesaDeLoQueNoSeEscribe);
