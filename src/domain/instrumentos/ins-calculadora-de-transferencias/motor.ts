/**
 * Llevar bytes a una tarjeta gráfica por un enlace PCIe, en lotes, y calcular con ellos. Son cuentas con el ritmo de
 * cada generación y un coste fijo por envío, sin reloj ni azar.
 */
import type { Transicion } from '../../laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Enlace, Estado, Motivo, Suceso, Tarea } from './tipos.ts';

export const LOTES_MAXIMOS = 64;

/** Miles de millones de bits por segundo en cada carril y en cada sentido. */
const RITMO = { 3: 8, 4: 16 } as const;
/** De cada 130 bits que pasan, 128 son datos. */
const APROVECHADO = 128 / 130;

type Paso = Transicion<Estado, Suceso>;

/** Gigabytes por segundo en un sentido, que son los bytes que pasan en un nanosegundo. */
export const anchoDe = ({ generacion, carriles }: Enlace): number =>
  (RITMO[generacion] * carriles * APROVECHADO) / 8;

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
  ocupado: { cable: 0, calculo: 0 },
});

const noProcede = (estado: Estado, motivo: Motivo): Paso => ({
  estado,
  sucesos: [{ tipo: 'no-procede', motivo }],
});

const haEmpezado = ({ copiando, copiados }: Estado): boolean => copiando !== null || copiados > 0;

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
  return {
    estado: { ...estado, copiando: { lote, empezo: momento, acaba: momento + arranque + viaje } },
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
  return {
    estado: { ...estado, calculando: { lote, empezo: momento, acaba: momento + dura } },
    sucesos: [{ tipo: 'empieza-el-calculo', lote, dura }],
  };
}

const dura = ({ empezo, acaba }: Tarea): number => acaba - empezo;

function acabaLaCopia(estado: Estado, tarea: Tarea): Paso {
  const { configuracion, ocupado } = estado;
  return {
    estado: {
      ...estado,
      copiando: null,
      copiados: tarea.lote,
      ocupado: { ...ocupado, cable: ocupado.cable + dura(tarea) },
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
      ocupado: { ...ocupado, calculo: ocupado.calculo + dura(tarea) },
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

/** Cambia algo del plan, si todavía no ha salido ningún lote. */
const cambiar = (estado: Estado, cambio: Partial<Configuracion>, suceso: Suceso): Paso =>
  haEmpezado(estado)
    ? noProcede(estado, 'ya-ha-empezado')
    : { estado: { ...estado, configuracion: { ...estado.configuracion, ...cambio } }, sucesos: [suceso] };

function repartir(estado: Estado, lote: number): Paso {
  const { configuracion } = estado;
  if (!Number.isInteger(lote) || lote < 1 || lote > configuracion.total)
    return noProcede(estado, 'lote-imposible');
  if (lote === configuracion.lote) return noProcede(estado, 'ya-estaba-asi');
  const lotes = lotesDe({ ...configuracion, lote });
  if (lotes > LOTES_MAXIMOS) return noProcede(estado, 'demasiados-lotes');
  return cambiar(estado, { lote }, { tipo: 'repartido', lotes, bytes: lote });
}

function cambiarEnlace(estado: Estado, enlace: Enlace): Paso {
  const { generacion, carriles } = estado.configuracion.enlace;
  if (enlace.generacion === generacion && enlace.carriles === carriles)
    return noProcede(estado, 'ya-estaba-asi');
  return cambiar(estado, { enlace }, { tipo: 'otro-enlace', enlace });
}

export function reducir(estado: Estado, accion: Accion): Paso {
  switch (accion.tipo) {
    case 'copiar':
      return copiar(estado);
    case 'calcular':
      return calcular(estado);
    case 'esperar':
      return esperar(estado);
    case 'repartir':
      return repartir(estado, accion.lote);
    case 'cambiar-enlace':
      return cambiarEnlace(estado, accion.enlace);
    case 'cambiar-solape':
      if (accion.solapar === estado.configuracion.solapar) return noProcede(estado, 'ya-estaba-asi');
      return cambiar(estado, { solapar: accion.solapar }, { tipo: 'otro-solape', solapar: accion.solapar });
  }
}

/** Todo lo que puede empezar empieza cuanto antes. Si no puede empezar nada, se espera. */
export function siguiente(estado: Estado): Accion | null {
  if (porQueNoCopiar(estado) === null) return { tipo: 'copiar' };
  if (porQueNoCalcular(estado) === null) return { tipo: 'calcular' };
  return estado.copiando === null && estado.calculando === null ? null : { tipo: 'esperar' };
}
