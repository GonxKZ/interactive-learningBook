/** Lo que viaja en cada paso, lo que se puede añadir al programa y lo que se elige antes de empezar. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Hecho } from '#dominio/laboratorios/lab04/errores/hechos.ts';
import type {
  AccionDeErrores,
  ConfiguracionDeErrores,
  EstadoDeErrores,
  SucesoDeErrores,
} from '#dominio/laboratorios/lab04/errores/motor.ts';
import { NOMBRES } from '#dominio/laboratorios/lab04/errores/narrar.ts';
import type { Clase } from '#dominio/laboratorios/lab04/errores/narrar.ts';
import { examinarPieza, idDeLinea } from '#dominio/laboratorios/lab04/errores/piezas.ts';
import { escribirEnC } from '#dominio/laboratorios/lab04/errores/programa.ts';
import type { Instruccion } from '#dominio/laboratorios/lab04/errores/programa.ts';
import type { EleccionDeProteccion } from '#dominio/laboratorios/lab04/errores/protecciones.ts';
import type { Ajuste, Viaje } from '#ui/laboratorio/vista.ts';
import { dibujar } from './geometria.ts';
import { leerPrograma } from './leer.ts';

/* — Lo que viaja ——————————————————————————————————————————————————————————— */

interface Paso {
  readonly sucesos: readonly SucesoDeErrores[];
  readonly anterior: EstadoDeErrores;
  readonly estado: EstadoDeErrores;
}

/** La primera fila que ha tocado la última línea en la memoria de una protección. */
function filaTocada(estado: EstadoDeErrores, clase: Clase): IdPieza | null {
  const puesto = estado.puestos.find(({ memoria }) => memoria.clase === clase);
  if (puesto === undefined) return null;
  const filas = dibujar(estado, puesto).trozos.flatMap((trozo) => trozo.filas);
  return filas.find(({ bytes }) => bytes.some(({ tocado }) => tocado !== null))?.id ?? null;
}

const loQueEscribe = (linea: Instruccion): string => {
  if (linea.tipo === 'texto') return linea.texto;
  if (linea.tipo === 'enlazar') return linea.variable;
  return linea.tipo === 'escribir' ? String(linea.valor) : 'cuenta';
};

function viajeDe(
  hecho: Hecho,
  clase: Clase,
  linea: IdPieza,
  que: string,
  estado: EstadoDeErrores,
): Viaje | null {
  const variable = (nombre: string): IdPieza => `${clase}/variable/${nombre}`;
  switch (hecho.tipo) {
    case 'escribe':
    case 'cuenta': {
      const fila = filaTocada(estado, clase);
      return fila === null ? null : { desde: linea, hacia: fila, que };
    }
    case 'lee': {
      const fila = filaTocada(estado, clase);
      return fila === null ? null : { desde: fila, hacia: linea, que: String(hecho.valor) };
    }
    case 'copia':
      return { desde: variable(hecho.de), hacia: variable(hecho.a), que: 'dirección' };
    case 'entrega':
      return { desde: linea, hacia: variable(hecho.variable), que: `bloque ${hecho.bloque}` };
    case 'sin-sitio':
    case 'libera':
    case 'libera-de-otro':
    case 'cabecera-pisada':
    case 'libera-nulo':
    case 'cuarentena':
    case 'olvida':
    case 'enlaza':
    case 'cambia-de-generacion':
    case 'retira-el-hueco':
    case 'barrido':
    case 'acaba':
      return null;
  }
}

export function viajesDe({ sucesos, anterior, estado }: Paso): readonly Viaje[] {
  const suya = sucesos.find((suceso) => suceso.tipo === 'linea')?.linea;
  if (suya === undefined) return [];
  const linea = idDeLinea(suya.numero);
  return sucesos
    .flatMap((suceso) =>
      suceso.tipo === 'puesto'
        ? suceso.hechos.flatMap(
            (hecho) => viajeDe(hecho, suceso.clase, linea, loQueEscribe(suya), estado) ?? [],
          )
        : [],
    )
    .filter(
      ({ desde, hacia }) => examinarPieza(anterior, desde) !== null && examinarPieza(estado, hacia) !== null,
    );
}

/* — Lo que se puede añadir ————————————————————————————————————————————————— */

const LETRAS = 'abcdefghijklmnopqrstuvwxyz';
/** Con las dos últimas variables basta para cometer cualquier error, y caben los botones. */
const VARIABLES = 2;
const PEDIDO = 16;

/**
 * Las líneas que se pueden escribir debajo de la última, cuando ya se ha ejecutado: las que hacen falta para equivocarse
 * de todas las maneras. Para cambiar lo de en medio está el ajuste con el programa entero.
 */
export function lineasPosibles({
  verdad,
  programa,
  hechas,
  puestos,
}: EstadoDeErrores): readonly AccionDeErrores[] {
  if (hechas < programa.length || programa[hechas - 1]?.tipo === 'terminar') return [];
  if (puestos.every(({ parado }) => parado)) return [];
  const usadas = new Set(Object.keys(verdad.variables));
  const nueva = Array.from(LETRAS).find((letra) => !usadas.has(letra));
  const deUna = (variable: string): readonly Instruccion[] => {
    const suyo = verdad.bloques.find(({ nombre }) => nombre === verdad.variables[variable]);
    if (suyo === undefined) return [];
    return [
      { tipo: 'liberar', variable },
      { tipo: 'escribir', variable, desde: 0, ancho: 1, valor: 88 },
      { tipo: 'escribir', variable, desde: suyo.bytes, ancho: 1, valor: 88 },
      { tipo: 'leer', variable, desde: 0, ancho: 1 },
    ];
  };
  const instrucciones: readonly Instruccion[] = [
    ...(nueva === undefined ? [] : [{ tipo: 'pedir', variable: nueva, bytes: PEDIDO } as const]),
    ...[...usadas].slice(-VARIABLES).flatMap(deUna),
    { tipo: 'terminar' },
  ];
  return instrucciones.map((instruccion) => ({ tipo: 'ejecutar', instruccion }));
}

/* — Lo que se elige antes ——————————————————————————————————————————————————— */

/** Cómo se pone cada protección cuando alguien la añade. */
const AL_PONERLA: readonly EleccionDeProteccion[] = [
  { clase: 'nada' },
  { clase: 'sombra', cuarentena: true },
  { clase: 'valores' },
  { clase: 'generaciones', bits: 16, retira: true },
  { clase: 'capacidades', barrerCon: 16 },
];

const tiene = ({ protecciones }: ConfiguracionDeErrores, clase: Clase): boolean =>
  protecciones.some((una) => una.clase === clase);

/** Pone o quita una, en su orden de siempre. La última no se puede quitar: sin ninguna no se ejecuta nada. */
function conProteccion(
  configuracion: ConfiguracionDeErrores,
  elegida: EleccionDeProteccion,
  puesta: boolean,
): ConfiguracionDeErrores {
  const [primera, ...demas] = AL_PONERLA.flatMap((una) => {
    const suya = configuracion.protecciones.find(({ clase }) => clase === una.clase);
    if (una.clase === elegida.clase) return puesta ? [suya ?? elegida] : [];
    return suya ?? [];
  });
  return primera === undefined ? configuracion : { ...configuracion, protecciones: [primera, ...demas] };
}

export const ajustesDeErrores: readonly Ajuste<ConfiguracionDeErrores>[] = [
  {
    clase: 'texto',
    id: 'programa',
    rotulo: 'El programa',
    ayuda: 'Una línea de C en cada renglón. Se ejecutan de arriba abajo.',
    renglones: 8,
    leer: ({ programa }) => programa.map(escribirEnC).join('\n'),
    poner: (configuracion, texto) => {
      const programa = leerPrograma(texto);
      return 'error' in programa ? programa : { protecciones: configuracion.protecciones, programa };
    },
  },
  ...AL_PONERLA.map((una): Ajuste<ConfiguracionDeErrores> => ({
    clase: 'activar',
    id: una.clase,
    rotulo: NOMBRES[una.clase],
    leer: (configuracion) => tiene(configuracion, una.clase),
    poner: (configuracion, puesta) => conProteccion(configuracion, una, puesta),
  })),
];
