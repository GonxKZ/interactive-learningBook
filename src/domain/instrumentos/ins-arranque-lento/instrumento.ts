/**
 * Un archivo que llega por una conexión nueva, ráfaga a ráfaga. El lector elige desde dónde, cuánto y con cuántos segmentos se
 * empieza, y ve qué parte del archivo trae cada viaje y cuánto del tiempo se lleva.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Escenario, Mesa, Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { IDA_Y_VUELTA, rafagasDe, segmentosDe, SERVIDOR, tardaEn, tramosDe } from './rafagas.ts';
import type { Archivo, Inicial, Lugar, Peticion, Rafaga, Tramo } from './rafagas.ts';

export type Configuracion = Peticion;
export interface Estado extends Peticion {
  /** Los tramos que ya han pasado. */
  readonly pasados: number;
}

export type Accion = { readonly tipo: 'sigue' } | { readonly tipo: 'inicial'; readonly inicial: Inicial };

export type Suceso =
  | { readonly tipo: 'pasa'; readonly tramo: Tramo; readonly queda: Estado }
  | { readonly tipo: 'inicial'; readonly inicial: Inicial }
  | { readonly tipo: 'llego' };

/* — Cómo se dice cada cosa —————————————————————————————————————————————————————— */

export const NOMBRE_DE_LUGAR: Readonly<Record<Lugar, string>> = {
  'san-francisco': 'San Francisco',
  londres: 'Londres',
  sidney: 'Sídney',
};
export const NOMBRE_DE_ARCHIVO: Readonly<Record<Archivo, string>> = {
  'cinco-kb': '5 KB',
  'sesenta-y-cuatro-kb': '64 KB',
  'cinco-mb': '5 MB',
};
export const enSegmentos = (cuantos: number): string =>
  `${cuantos} ${cuantos === 1 ? 'segmento' : 'segmentos'}`;
export const enMs = (n: number): string => `${n}\u00A0ms`;
const enRafagas = (cuantas: number): string => (cuantas === 1 ? 'una ráfaga' : `${cuantas} ráfagas`);

/* — Lo que se sabe de un estado —————————————————————————————————————————————————— */

export const haLlegado = (estado: Estado): boolean => estado.pasados === tramosDe(estado).length;
export const elUltimo = (estado: Estado): Tramo | null => tramosDe(estado)[estado.pasados - 1] ?? null;
export const elReloj = (estado: Estado): number => elUltimo(estado)?.hasta ?? 0;
/** Lo que mide la tira del tiempo: lo que se tarda empezando con un solo segmento. */
export const loMasLargo = (estado: Estado): number => tardaEn({ ...estado, inicial: 1 });
/** Las ráfagas que han llegado. */
export const lasLlegadas = (estado: Estado): readonly Rafaga[] =>
  tramosDe(estado)
    .slice(0, estado.pasados)
    .filter((tramo) => tramo.que === 'rafaga');
export const yaTiene = (estado: Estado): number =>
  lasLlegadas(estado).reduce((suma, { lleva }) => suma + lleva, 0);
/** Lo que deja mandar de una vez ahora mismo. Sube uno por cada segmento confirmado. */
export const laVentana = (estado: Estado): number => {
  const ultima = lasLlegadas(estado).at(-1);
  return ultima === undefined ? estado.inicial : ultima.cabian + ultima.lleva;
};

/* — Lo que puede pasar —————————————————————————————————————————————————————— */

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  if (accion.tipo === 'inicial')
    return {
      estado: { ...estado, inicial: accion.inicial, pasados: 0 },
      sucesos: [{ tipo: 'inicial', inicial: accion.inicial }],
    };
  const tramo = tramosDe(estado)[estado.pasados];
  if (tramo === undefined) return { estado, sucesos: [{ tipo: 'llego' }] };
  const queda: Estado = { ...estado, pasados: estado.pasados + 1 };
  return { estado: queda, sucesos: [{ tipo: 'pasa', tramo, queda }] };
}

function narrarTramo(tramo: Tramo, queda: Estado): string {
  switch (tramo.que) {
    case 'abre':
      return `A los ${enMs(tramo.hasta)} TCP está abierto. Se ha ido y se ha vuelto una vez, y del archivo no ha llegado nada.`;
    case 'responde':
      return `La petición ha hecho su ida y el servidor ha tardado ${enMs(SERVIDOR)}. A los ${enMs(tramo.hasta)} la respuesta está lista.`;
    case 'rafaga': {
      const { lleva, faltan, cabian, hasta } = tramo;
      const llegan = lleva === 1 ? 'llega un segmento' : `llegan ${lleva} segmentos`;
      return faltan === 0
        ? `A los ${enMs(hasta)} ${llegan}, y el archivo está entero. En la ventana cabían ${cabian}.`
        : `A los ${enMs(hasta)} ${llegan} y faltan ${faltan}. Al volver las confirmaciones, la ventana pasa a ${laVentana(queda)}.`;
    }
  }
}

/* — Las piezas ——————————————————————————————————————————————————————————————— */

function examinar(estado: Estado, id: string): PiezaViva | null {
  const suelta = { id, padre: null, partes: [], relaciones: [] };
  const todos = segmentosDe(estado.archivo);
  const vuelta = IDA_Y_VUELTA[estado.lugar];
  switch (id) {
    case 'ventana':
      return {
        ...suelta,
        nombre: 'La ventana de congestión',
        valor: enSegmentos(laVentana(estado)),
        explicacion:
          'Los segmentos que el servidor puede tener por el camino. Sube uno por cada uno que le confirman, así que en cada vuelta se dobla.',
      };
    case 'archivo':
      return {
        ...suelta,
        nombre: `El archivo de ${NOMBRE_DE_ARCHIVO[estado.archivo]}`,
        valor: `${yaTiene(estado)} de ${enSegmentos(todos)}`,
        explicacion: 'Cada trozo es lo que ha traído una ráfaga, con su ancho a escala.',
      };
    case 'tiempo':
      return {
        ...suelta,
        partes: estado.pasados === 0 ? [] : ['antes'],
        nombre: 'El reloj',
        valor: enMs(elReloj(estado)),
        explicacion: `Entre una ráfaga y la siguiente pasa una ida y vuelta, ${enMs(vuelta)}, traiga mucho o poco. La tira llega a ${enMs(loMasLargo(estado))}, que es lo que se tarda empezando con un segmento.`,
      };
    case 'antes':
      // Hasta que no pasa no está en la tira, que si no se vería de antemano cuánto ocupa.
      if (estado.pasados === 0) return null;
      return {
        ...suelta,
        padre: 'tiempo',
        nombre: 'Lo de antes del archivo',
        valor: enMs(Math.min(elReloj(estado), vuelta + vuelta / 2 + SERVIDOR)),
        explicacion: `Una ida y vuelta para abrir TCP, la ida de la petición y los ${enMs(SERVIDOR)} del servidor.`,
      };
    case 'viajes':
      return {
        ...suelta,
        nombre: 'Las ráfagas',
        valor: `han llegado ${lasLlegadas(estado).length}`,
        explicacion: `Empezando con ${enSegmentos(estado.inicial)} hacen falta ${enRafagas(rafagasDe(estado).length)}.`,
      };
    default:
      return null;
  }
}

/* — El motor ————————————————————————————————————————————————————————————————— */

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-arranque-lento',
  iniciar: ({ lugar, inicial, archivo }) => ({ lugar, inicial, archivo, pasados: 0 }),
  reducir,
  siguiente: (estado) => (haLlegado(estado) ? null : { tipo: 'sigue' }),
  describir: (accion, estado) => {
    if (accion.tipo === 'inicial') return `Empieza con ${enSegmentos(accion.inicial)}`;
    const tramo = tramosDe(estado)[estado.pasados];
    if (tramo === undefined) return 'El archivo ya ha llegado';
    return tramo.que === 'abre'
      ? 'Abre la conexión'
      : tramo.que === 'responde'
        ? 'Manda la petición'
        : `Manda ${enSegmentos(tramo.lleva)}`;
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'pasa':
        return { texto: narrarTramo(suceso.tramo, suceso.queda), categoria: 'ilustracion' };
      case 'inicial':
        return { texto: `Una conexión nueva que empieza con ${enSegmentos(suceso.inicial)}.` };
      case 'llego':
        return { texto: 'El archivo ya ha llegado entero.' };
    }
  },
  piezas: () => ['ventana', 'archivo', 'tiempo', 'viajes'],
  examinar,
  invariantes: [
    {
      nombre: 'una ráfaga nunca lleva más de lo que deja la ventana',
      seCumple: (estado) => rafagasDe(estado).every(({ lleva, cabian }) => lleva > 0 && lleva <= cabian),
    },
    {
      nombre: 'lo que ha llegado y lo que falta suman el archivo',
      seCumple: (estado) => {
        const ultima = lasLlegadas(estado).at(-1);
        const faltan = ultima?.faltan ?? segmentosDe(estado.archivo);
        return estado.pasados >= 0 && yaTiene(estado) + faltan === segmentosDe(estado.archivo);
      },
    },
    {
      nombre: 'el reloj no pasa de lo que tarda en llegar entero',
      seCumple: (estado) => estado.pasados <= tramosDe(estado).length && elReloj(estado) <= tardaEn(estado),
    },
  ],
};

/* — Las escenas ——————————————————————————————————————————————————————————————— */

const escena = (
  datos: Omit<Escenario<Configuracion, Estado, Accion>, 'horizonte' | 'fotogramas'>,
): Escenario<Configuracion, Estado, Accion> => {
  const cuantos = tramosDe(datos.configuracion).length;
  return { ...datos, horizonte: cuantos, fotogramas: [2, Math.ceil((cuantos + 2) / 2), cuantos] };
};
/** De lo que se pregunta, qué parte es, de cien. */
const parte = (algo: number, entero: number): number => Math.round((100 * algo) / entero);

const escenarios: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  escena({
    id: 'sesenta-y-cuatro-kb',
    titulo: '64 KB desde Londres',
    invitacion:
      'Arriba está el archivo y abajo, el tiempo. Mira qué trozo trae cada viaje y cuánto ocupa. Después cambia con cuántos segmentos se empieza, la distancia y el archivo.',
    configuracion: { lugar: 'londres', inicial: 10, archivo: 'sesenta-y-cuatro-kb' },
    prediccion: {
      pregunta: '¿Qué parte del tiempo pasa antes de que llegue el primer segmento del archivo?',
      opciones: ['Casi nada', 'La cuarta parte', 'Más de la mitad'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => {
        const antes = parte(rafagasDe(estado)[0]?.hasta ?? 0, tardaEn(estado));
        return antes < 10 ? 0 : antes < 40 ? 1 : 2;
      },
      explicacion: ([{ estado }]) =>
        `El primero llega a los ${enMs(rafagasDe(estado)[0]?.hasta ?? 0)} y el último, a los ${enMs(tardaEn(estado))}. Hay que abrir TCP, hacer la petición y esperar al servidor, y todo eso no depende de lo que pese el archivo.`,
    },
  }),
  escena({
    id: 'cinco-megas',
    titulo: '5 MB desde Londres',
    invitacion: 'Los primeros viajes casi no se ven en el archivo, y tardan lo mismo que los últimos.',
    configuracion: { lugar: 'londres', inicial: 10, archivo: 'cinco-mb' },
    prediccion: {
      pregunta: '¿Cuánto del archivo llega en las dos últimas ráfagas?',
      opciones: ['Una quinta parte', 'Un tercio', 'Más de la mitad'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => {
        const ultimas = rafagasDe(estado).slice(-2);
        const traen = parte(
          ultimas.reduce((suma, { lleva }) => suma + lleva, 0),
          segmentosDe(estado.archivo),
        );
        return traen < 27 ? 0 : traen < 45 ? 1 : 2;
      },
      explicacion: ([{ estado }]) => {
        const rafagas = rafagasDe(estado);
        const traen = rafagas.slice(-2).map(({ lleva }) => lleva);
        return `Traen ${traen.join(' y ')} segmentos de ${segmentosDe(estado.archivo)}. Las cuatro primeras juntas suman ${rafagas.slice(0, 4).reduce((suma, { lleva }) => suma + lleva, 0)}.`;
      },
    },
  }),
  escena({
    id: 'lejos',
    titulo: 'Los mismos 64 KB desde Sídney',
    invitacion: 'Las ráfagas son las mismas. Compara el reloj con el de Londres.',
    configuracion: { lugar: 'sidney', inicial: 10, archivo: 'sesenta-y-cuatro-kb' },
  }),
];

export const mesaDelArranque: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-arranque-lento',
    titulo: 'El primer viaje trae poco',
    resumen:
      'Un archivo que llega en ráfagas que se doblan, y lo que ocupa cada una en el archivo y en el tiempo.',
    representa: [
      'Una conexión TCP nueva, sin TLS, con la misma cuenta que hace el programa del capítulo.',
      'La ventana de congestión, que en cada ida y vuelta se dobla.',
      'Las distancias de la tabla del capítulo, por una fibra en línea recta.',
    ],
    omite: [
      'El ancho de banda. Aquí una ráfaga sale en un instante, y con 5 MB en una línea lenta no sería así.',
      'Los paquetes que se pierden. Con el primero que falta, la ventana deja de doblarse.',
      'La ventana de quien recibe, que también pone un límite.',
    ],
    fuentes: [
      { recurso: 'allman-2009-rfc5681-tcp-congestion-control', lugar: '§3.1' },
      { recurso: 'chu-2013-rfc6928-initial-window-10', lugar: '§2' },
    ],
  },
  motor,
  escenarios,
};

export default registrar(mesaDelArranque);
