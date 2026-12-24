/**
 * Llevar bytes a una tarjeta gráfica por un enlace PCIe, en lotes, y calcular con ellos. Son cuentas con el ritmo de
 * cada generación y un coste fijo por envío, sin reloj ni azar.
 */
import type { Transicion } from '../../laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Copia, Enlace, Estado, Motivo, Suceso, Tarea } from './tipos.ts';

/** Lo que da NVIDIA para un enlace de 16 carriles: gigabytes por segundo en cada sentido. */
const CON_DIECISEIS = { 3: 15.75, 4: 31.5 } as const;

type Paso = Transicion<Estado, Suceso>;

/** Gigabytes por segundo en un sentido, que son los bytes que pasan en un nanosegundo. */
export const anchoDe = ({ generacion, carriles }: Enlace): number =>
  (CON_DIECISEIS[generacion] * carriles) / 16;

export const lotesDe = ({ total, lote }: Configuracion): number => Math.ceil(total / lote);

export const bytesDe = ({ total, lote }: Configuracion, numero: number): number =>
  Math.min(lote, total - (numero - 1) * lote);

export const buferesDe = ({ solapar }: Configuracion): number => (solapar ? 2 : 1);

/** Los búferes se usan por turnos, así que el que toca es el que lleva más tiempo libre. */
export const buferDe = (configuracion: Configuracion, lote: number): number =>
  ((lote - 1) % buferesDe(configuracion)) + 1;

export const iniciar = (configuracion: Configuracion): Estado => ({
  configuracion,
  momento: 0,
  copiando: null,
  calculando: null,
  copiados: 0,
  calculados: 0,
  envios: [],
  calculos: [],
  ocupado: { arranque: 0, viaje: 0, calculo: 0 },
});

const noProcede = (estado: Estado, motivo: Motivo): Paso => ({
  estado,
  sucesos: [{ tipo: 'no-procede', motivo }],
});

/** Lo que impide mandar otro lote ahora, o `null` si se puede. */
export function porQueNoCopiar({ configuracion, copiando, copiados, calculados }: Estado): Motivo | null {
  if (copiando !== null) return 'cable-ocupado';
  if (copiados >= lotesDe(configuracion)) return 'no-quedan-lotes';
  const sinVaciar = configuracion.calculo === null ? 0 : copiados - calculados;
  return sinVaciar >= buferesDe(configuracion) ? 'sin-bufer' : null;
}

function copiar(estado: Estado): Paso {
  const motivo = porQueNoCopiar(estado);
  if (motivo !== null) return noProcede(estado, motivo);
  const { configuracion, momento } = estado;
  const { arranque, enlace } = configuracion;
  const lote = estado.copiados + 1;
  const bytes = bytesDe(configuracion, lote);
  const viaje = Math.ceil(bytes / anchoDe(enlace));
  const viaja = momento + arranque;
  const copiando: Copia = { lote, empezo: momento, viaja, acaba: viaja + viaje };
  return {
    estado: { ...estado, copiando, envios: [...estado.envios, copiando] },
    sucesos: [{ tipo: 'sale', lote, bytes, arranque, viaje }],
  };
}

function porQueNoCalcular({ configuracion, calculando, copiados, calculados }: Estado): Motivo | null {
  if (configuracion.calculo === null) return 'solo-llevar';
  if (calculando !== null) return 'tarjeta-ocupada';
  return calculados >= copiados ? 'no-ha-llegado' : null;
}

function calcular(estado: Estado): Paso {
  const { configuracion, momento } = estado;
  const motivo = porQueNoCalcular(estado);
  if (motivo !== null || configuracion.calculo === null) return noProcede(estado, motivo ?? 'solo-llevar');
  const lote = estado.calculados + 1;
  const dura = Math.ceil(bytesDe(configuracion, lote) / configuracion.calculo);
  const calculando: Tarea = { lote, empezo: momento, acaba: momento + dura };
  return {
    estado: { ...estado, calculando, calculos: [...estado.calculos, calculando] },
    sucesos: [{ tipo: 'empieza-el-calculo', lote, dura }],
  };
}

/** Lo que lleva el cable con un envío: cuánto en prepararlo y cuánto en pasar los bytes. */
export const gastadoEn = (
  { empezo, viaja }: Copia,
  momento: number,
): { readonly arranque: number; readonly viaje: number } => ({
  arranque: Math.min(momento, viaja) - empezo,
  viaje: Math.max(0, momento - viaja),
});

function acabaLaCopia(estado: Estado, tarea: Copia): Paso {
  const { configuracion, momento, ocupado } = estado;
  const { arranque, viaje } = gastadoEn(tarea, momento);
  return {
    estado: {
      ...estado,
      copiando: null,
      copiados: tarea.lote,
      ocupado: { ...ocupado, arranque: ocupado.arranque + arranque, viaje: ocupado.viaje + viaje },
    },
    sucesos: [{ tipo: 'llega', lote: tarea.lote, quedan: lotesDe(configuracion) - tarea.lote }],
  };
}

function acabaElCalculo(estado: Estado, tarea: Tarea): Paso {
  const { configuracion, ocupado } = estado;
  return {
    estado: {
      ...estado,
      calculando: null,
      calculados: tarea.lote,
      ocupado: { ...ocupado, calculo: ocupado.calculo + tarea.acaba - tarea.empezo },
    },
    sucesos: [{ tipo: 'calculado', lote: tarea.lote, bufer: buferDe(configuracion, tarea.lote) }],
  };
}

/** Pasa el tiempo hasta que acaba lo primero que esté en marcha. */
function esperar(estado: Estado): Paso {
  const { copiando, calculando } = estado;
  const momento = Math.min(copiando?.acaba ?? Infinity, calculando?.acaba ?? Infinity);
  if (momento === Infinity) return noProcede(estado, 'nada-en-marcha');
  let actual: Estado = { ...estado, momento };
  const sucesos: Suceso[] = [];
  if (copiando?.acaba === momento) {
    const paso = acabaLaCopia(actual, copiando);
    actual = paso.estado;
    sucesos.push(...paso.sucesos);
  }
  if (calculando?.acaba === momento) {
    const paso = acabaElCalculo(actual, calculando);
    actual = paso.estado;
    sucesos.push(...paso.sucesos);
  }
  return { estado: actual, sucesos };
}

export function reducir(estado: Estado, accion: Accion): Paso {
  switch (accion.tipo) {
    case 'copiar':
      return copiar(estado);
    case 'calcular':
      return calcular(estado);
    case 'esperar':
      return esperar(estado);
  }
}

/** Todo lo que puede empezar empieza cuanto antes. Si no puede empezar nada, se espera. */
export function siguiente(estado: Estado): Accion | null {
  if (porQueNoCopiar(estado) === null) return { tipo: 'copiar' };
  if (porQueNoCalcular(estado) === null) return { tipo: 'calcular' };
  return estado.copiando === null && estado.calculando === null ? null : { tipo: 'esperar' };
}

/** Cuándo se acaba con todo si cada cosa empieza en cuanto puede. */
export function acabaEn(configuracion: Configuracion): number {
  let estado = iniciar(configuracion);
  for (let turno = siguiente(estado); turno !== null; turno = siguiente(estado))
    estado = reducir(estado, turno).estado;
  return estado.momento;
}
