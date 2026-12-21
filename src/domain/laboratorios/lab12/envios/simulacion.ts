/**
 * La máquina de la mesa `envios`: un procesador que ejecuta su programa, dos motores de copia y los SM.
 *
 * Es una simulación por sucesos: el reloj salta de una cosa que ocurre a la siguiente. En cada momento se
 * calcula cuándo acabaría lo que está en marcha y cuándo podría empezar lo que espera, y ocurre lo que
 * venga antes. Todas las duraciones salen de `MedidasDeEnvios`.
 */
import { interpolar } from '../comun/serie.ts';
import type { MedidasDeEnvios } from './maquina.ts';
import { FASES, partir, programa } from './programa.ts';
import type { Fase, Instruccion, Plan } from './programa.ts';

/** Un rato en la línea de tiempo, en nanosegundos; `hasta` es `null` mientras dura. */
export interface Intervalo {
  readonly desde: number;
  readonly hasta: number | null;
}

/** Lo que cruza de una vez. Una copia fijada y un cálculo tienen un solo tramo. */
export interface Tramo {
  readonly bytes: number;
  /** Su paso por un búfer fijado del controlador, que hace el procesador. Solo con memoria paginable. */
  readonly bufer: Intervalo | null;
  /** Su paso por el motor. */
  readonly motor: Intervalo | null;
}

export interface Operacion {
  readonly trozo: number;
  readonly fase: Fase;
  readonly stream: number;
  readonly bytes: number;
  /** Cuándo volvió la llamada que la encoló; `null` si el programa todavía no ha llegado a ella. */
  readonly encolada: number | null;
  readonly tramos: readonly Tramo[];
}

/** Por qué está parado el procesador. */
export type Motivo =
  | { readonly tipo: 'stream'; readonly stream: number }
  | { readonly tipo: 'evento'; readonly trozo: number }
  | { readonly tipo: 'todo' }
  /** Los búferes del controlador están llenos. */
  | { readonly tipo: 'bufer'; readonly operacion: number; readonly tramo: number }
  /** El motor de vuelta todavía no ha dejado el tramo en su búfer. */
  | { readonly tipo: 'tramo'; readonly operacion: number; readonly tramo: number };

/** Lo que hace el procesador. */
export type Quehacer =
  | { readonly tipo: 'llama'; readonly desde: number; readonly hasta: number }
  | {
      readonly tipo: 'llena' | 'vacia';
      readonly operacion: number;
      readonly tramo: number;
      readonly desde: number;
      readonly hasta: number;
    }
  | {
      readonly tipo: 'usa';
      readonly trozo: number;
      readonly aTiempo: boolean;
      readonly desde: number;
      readonly hasta: number;
    }
  | { readonly tipo: 'espera'; readonly motivo: Motivo; readonly desde: number }
  | { readonly tipo: 'termina'; readonly desde: number };

/** Un rato del procesador que ya ha acabado. */
export interface Rato {
  readonly que: 'llama' | 'llena' | 'vacia' | 'usa' | 'espera';
  /** Posición de la orden del programa que lo causó. */
  readonly orden: number;
  readonly desde: number;
  readonly hasta: number;
}

export interface EstadoDelMotor {
  /** Lo que tiene entre manos, con lo que le falta si no lo frenara nadie. */
  readonly enMarcha: { readonly operacion: number; readonly tramo: number; readonly restante: number } | null;
  readonly libreDesde: number;
}

export interface EstadoDeEnvios {
  readonly plan: Plan;
  readonly programa: readonly Instruccion[];
  /** Posición de la orden que está ejecutando el procesador. */
  readonly turno: number;
  readonly ahora: number;
  readonly procesador: Quehacer;
  readonly ratos: readonly Rato[];
  readonly operaciones: readonly Operacion[];
  readonly motores: Readonly<Record<Fase, EstadoDelMotor>>;
  /** Los resultados que ya ha usado el procesador, y si habían llegado. */
  readonly usos: readonly { readonly trozo: number; readonly aTiempo: boolean }[];
}

/** Lo que ha ocurrido, con todo lo que hace falta para contarlo. */
export type SucesoDeEnvios =
  | {
      readonly tipo: 'encola';
      readonly trozo: number;
      readonly fase: Fase;
      readonly stream: number;
      readonly orden: number;
      readonly ns: number;
      /** La memoria es paginable, y la llamada sigue sin volver mientras el procesador copia. */
      readonly sinVolver: boolean;
    }
  | { readonly tipo: 'anota'; readonly trozo: number; readonly stream: number; readonly orden: number }
  | { readonly tipo: 'no-espera'; readonly orden: number }
  | { readonly tipo: 'espera'; readonly motivo: MotivoContado; readonly orden: number }
  | {
      readonly tipo: 'despierta';
      readonly motivo: MotivoContado;
      readonly orden: number;
      readonly ns: number;
    }
  | {
      readonly tipo: 'llena' | 'vacia';
      readonly trozo: number;
      readonly tramo: number;
      readonly tramos: number;
      readonly bytes: number;
      readonly ns: number;
    }
  | {
      readonly tipo: 'usa';
      readonly trozo: number;
      readonly aTiempo: boolean;
      readonly orden: number;
      readonly ns: number;
    }
  | {
      readonly tipo: 'empieza' | 'acaba';
      readonly trozo: number;
      readonly fase: Fase;
      readonly stream: number;
      readonly tramo: number;
      readonly tramos: number;
      readonly bytes: number;
      readonly ns: number;
      /** Si en el otro sentido va otra copia a la vez. */
      readonly aMedias: boolean;
    }
  | { readonly tipo: 'termina'; readonly ns: number };

/** El motivo de una espera, dicho con el trozo y no con la posición interna de la operación. */
export type MotivoContado =
  | Extract<Motivo, { tipo: 'stream' | 'evento' | 'todo' }>
  | { readonly tipo: 'bufer' | 'tramo'; readonly trozo: number; readonly tramo: number };

/** El puesto de cada fase dentro de su trozo. */
const PUESTO: Readonly<Record<Fase, number>> = { ida: 0, calculo: 1, vuelta: 2 };

/** Posición de una operación en `operaciones`. */
export const posicion = (trozo: number, fase: Fase): number => (trozo - 1) * FASES.length + PUESTO[fase];

/** Cuándo empezó en su motor, o `null`. */
export const empezo = ({ tramos }: Operacion): number | null => tramos[0]?.motor?.desde ?? null;

/** Cuándo acabó en su motor, o `null`. */
export const acabo = ({ tramos }: Operacion): number | null => tramos.at(-1)?.motor?.hasta ?? null;

/** Cuándo quedaron los datos en la memoria del programa, o `null` si aún no han llegado. */
export const llego = (operacion: Operacion): number | null => {
  const ultimo = operacion.tramos.at(-1);
  if (ultimo === undefined) return null;
  return ultimo.bufer === null ? acabo(operacion) : ultimo.bufer.hasta;
};

function tramosDe(bytes: number, escondida: boolean, medidas: MedidasDeEnvios): readonly Tramo[] {
  const { tramo } = medidas.escondida;
  if (!escondida || bytes <= tramo) return [{ bytes, bufer: null, motor: null }];
  const enteros = Math.ceil(bytes / tramo) - 1;
  return Array.from({ length: enteros + 1 }, (_, i) => ({
    bytes: i === enteros ? bytes - enteros * tramo : tramo,
    bufer: null,
    motor: null,
  }));
}

/** ¿Pasa esta operación por los búferes del controlador? */
export const esEscondida = ({ memoria }: Plan, fase: Fase): boolean =>
  memoria === 'paginable' && fase !== 'calculo';

export function empezar(plan: Plan, medidas: MedidasDeEnvios): EstadoDeEnvios {
  const tamanos = partir(plan.bytes, plan.trozos);
  const operaciones = tamanos.flatMap((bytes, i) =>
    FASES.map((fase) => ({
      trozo: i + 1,
      fase,
      stream: plan.streams[i] ?? 1,
      bytes,
      encolada: null,
      tramos: tramosDe(bytes, esEscondida(plan, fase), medidas),
    })),
  );
  const parado: EstadoDelMotor = { enMarcha: null, libreDesde: 0 };
  return emprender(
    {
      plan,
      programa: programa(plan),
      turno: 0,
      ahora: 0,
      procesador: { tipo: 'termina', desde: 0 },
      ratos: [],
      operaciones,
      motores: { ida: parado, calculo: parado, vuelta: parado },
      usos: [],
    },
    medidas,
  );
}

const laOperacion = (estado: EstadoDeEnvios, indice: number): Operacion => {
  const operacion = estado.operaciones[indice];
  if (operacion === undefined) throw new RangeError(`No hay ninguna operación ${String(indice)}`);
  return operacion;
};

/** La operación que va justo delante en el mismo stream, o `null`. */
export function anteriorDe(estado: EstadoDeEnvios, indice: number): Operacion | null {
  const { stream } = laOperacion(estado, indice);
  for (let i = indice - 1; i >= 0; i -= 1) {
    const candidata = laOperacion(estado, i);
    if (candidata.stream === stream) return candidata;
  }
  return null;
}

/** El primer instante en que se cumple lo que espera el procesador, o `null` si todavía no se cumple. */
function cumplido(estado: EstadoDeEnvios, motivo: Motivo): number | null {
  const ultimoFin = (quienes: readonly Operacion[]): number | null => {
    let ultimo = 0;
    for (const operacion of quienes) {
      if (operacion.encolada === null) continue;
      const fin = acabo(operacion);
      if (fin === null) return null;
      ultimo = Math.max(ultimo, fin);
    }
    return ultimo;
  };
  switch (motivo.tipo) {
    case 'stream':
      return ultimoFin(estado.operaciones.filter(({ stream }) => stream === motivo.stream));
    case 'evento':
      return ultimoFin([laOperacion(estado, posicion(motivo.trozo, 'vuelta'))]);
    case 'todo':
      return ultimoFin(estado.operaciones);
    case 'bufer':
    case 'tramo':
      return laOperacion(estado, motivo.operacion).tramos[motivo.tramo]?.motor?.hasta ?? null;
  }
}

function avisoDe(motivo: Motivo, { aviso }: MedidasDeEnvios): number {
  switch (motivo.tipo) {
    case 'todo':
      return aviso.todo;
    case 'evento':
      return aviso.evento;
    case 'stream':
    case 'tramo':
      return aviso.stream;
    case 'bufer':
      return 0;
  }
}

const cambiarOperacion = (
  estado: EstadoDeEnvios,
  indice: number,
  cambios: Partial<Operacion>,
): EstadoDeEnvios => ({
  ...estado,
  operaciones: estado.operaciones.map((operacion, i) =>
    i === indice ? { ...operacion, ...cambios } : operacion,
  ),
});

const cambiarTramo = (
  estado: EstadoDeEnvios,
  indice: number,
  tramo: number,
  cambios: Partial<Tramo>,
): EstadoDeEnvios =>
  cambiarOperacion(estado, indice, {
    tramos: laOperacion(estado, indice).tramos.map((suyo, i) =>
      i === tramo ? { ...suyo, ...cambios } : suyo,
    ),
  });

/** El procesador queda libre: empieza la orden de su turno, o se para a esperar si no puede seguir. */
function emprender(estado: EstadoDeEnvios, medidas: MedidasDeEnvios): EstadoDeEnvios {
  const { ahora, turno } = estado;
  const orden = estado.programa[turno];
  if (orden === undefined) return { ...estado, procesador: { tipo: 'termina', desde: ahora } };
  const llamar = (ns: number): EstadoDeEnvios => ({
    ...estado,
    procesador: { tipo: 'llama', desde: ahora, hasta: ahora + ns },
  });
  const esperar = (motivo: Motivo): EstadoDeEnvios => {
    const desdeCuando = cumplido(estado, motivo);
    return desdeCuando === null
      ? { ...estado, procesador: { tipo: 'espera', motivo, desde: ahora } }
      : llamar(medidas.llamadas.sincronizar);
  };
  switch (orden.tipo) {
    case 'encolar':
      return llamar(orden.fase === 'calculo' ? medidas.llamadas.lanzamiento : medidas.llamadas.copia);
    case 'anotar-evento':
      return llamar(medidas.llamadas.evento);
    case 'esperar-stream':
      return esperar({ tipo: 'stream', stream: orden.stream });
    case 'esperar-evento':
      return esperar({ tipo: 'evento', trozo: orden.trozo });
    case 'esperar-todo':
      return esperar({ tipo: 'todo' });
    case 'usar': {
      const vuelta = laOperacion(estado, posicion(orden.trozo, 'vuelta'));
      return {
        ...estado,
        procesador: {
          tipo: 'usa',
          trozo: orden.trozo,
          aTiempo: llego(vuelta) !== null,
          desde: ahora,
          hasta: ahora + interpolar(medidas.usar, vuelta.bytes),
        },
      };
    }
  }
}

/** Con memoria paginable, la llamada no vuelve hasta que el procesador ha pasado todos los tramos por los búferes. */
function seguirCopia(estado: EstadoDeEnvios, indice: number, medidas: MedidasDeEnvios): EstadoDeEnvios {
  const { ahora } = estado;
  const operacion = laOperacion(estado, indice);
  const tramo = operacion.tramos.findIndex(({ bufer }) => bufer === null);
  if (tramo === -1) return emprender({ ...estado, turno: estado.turno + 1 }, medidas);
  const motivo: Motivo | null = (() => {
    if (operacion.fase === 'vuelta') return { tipo: 'tramo', operacion: indice, tramo };
    const hueco = tramo - medidas.escondida.buferes;
    return hueco < 0 ? null : { tipo: 'bufer', operacion: indice, tramo: hueco };
  })();
  if (motivo !== null && cumplido(estado, motivo) === null) {
    return { ...estado, procesador: { tipo: 'espera', motivo, desde: ahora } };
  }
  const { bytes } = operacion.tramos[tramo] ?? { bytes: 0 };
  const llena = operacion.fase === 'ida';
  const ns = interpolar(llena ? medidas.escondida.llenar : medidas.escondida.vaciar, bytes);
  return {
    ...cambiarTramo(estado, indice, tramo, { bufer: { desde: ahora, hasta: null } }),
    procesador: {
      tipo: llena ? 'llena' : 'vacia',
      operacion: indice,
      tramo,
      desde: ahora,
      hasta: ahora + ns,
    },
  };
}

/** A qué fracción de su ritmo va un motor: las copias se frenan si a la vez va otra en sentido contrario. */
function ritmo({ motores }: EstadoDeEnvios, fase: Fase, { aLaVez }: MedidasDeEnvios): number {
  if (fase === 'ida') return motores.vuelta.enMarcha === null ? 1 : aLaVez.ida;
  if (fase === 'vuelta') return motores.ida.enMarcha === null ? 1 : aLaVez.vuelta;
  return 1;
}

/** Cuándo podría empezar el tramo que le toca a esta operación si su motor estuviera libre, o `null`. */
function lista(
  estado: EstadoDeEnvios,
  indice: number,
  medidas: MedidasDeEnvios,
): { readonly tramo: number; readonly en: number } | null {
  const operacion = laOperacion(estado, indice);
  const { encolada, fase, tramos } = operacion;
  if (encolada === null) return null;
  const tramo = tramos.findIndex(({ motor }) => motor === null);
  if (tramo === -1) return null;
  let en = encolada + medidas.arranque[fase];
  const previa = anteriorDe(estado, indice);
  if (previa !== null) {
    const fin = acabo(previa);
    if (fin === null) return null;
    const traspaso = {
      ida: medidas.traspaso['vuelta-ida'],
      calculo: medidas.traspaso['ida-calculo'],
      vuelta: medidas.traspaso['calculo-vuelta'],
    }[fase];
    // Medido con `parametros.cu`: si la anterior ya había acabado no se pierde nada, y si no, el motor
    // arranca tanto más tarde cuanto más llevara esperando, hasta un máximo. NVIDIA no documenta por qué.
    if (fin > en) en = fin + Math.min(traspaso, fin - en);
  }
  if (!esEscondida(estado.plan, fase)) return { tramo, en };
  const { buferes, hueco } = medidas.escondida;
  if (tramo > 0) {
    const fin = tramos[tramo - 1]?.motor?.hasta;
    if (fin === undefined || fin === null) return null;
    en = Math.max(en, fin + (fase === 'ida' ? hueco.ida : hueco.vuelta));
  }
  if (fase === 'ida') {
    const lleno = tramos[tramo]?.bufer?.hasta;
    return lleno === undefined || lleno === null
      ? null
      : { tramo, en: Math.max(en, lleno + (tramo === 0 ? medidas.arranque.ida : 0)) };
  }
  if (tramo < buferes) return { tramo, en };
  const vaciado = tramos[tramo - buferes]?.bufer?.hasta;
  return vaciado === undefined || vaciado === null ? null : { tramo, en: Math.max(en, vaciado) };
}

/** Lo próximo que va a ocurrir y cuándo. */
export type Proximo =
  | { readonly tipo: 'acaba'; readonly en: number; readonly fase: Fase }
  | { readonly tipo: 'procesador'; readonly en: number }
  | {
      readonly tipo: 'empieza';
      readonly en: number;
      readonly fase: Fase;
      readonly operacion: number;
      readonly tramo: number;
    };

/** Lo que le toca a un motor: acabar lo que tiene o empezar lo que lleva más tiempo listo. */
function proximoDelMotor(estado: EstadoDeEnvios, fase: Fase, medidas: MedidasDeEnvios): Proximo | null {
  const { enMarcha, libreDesde } = estado.motores[fase];
  if (enMarcha !== null) {
    return { tipo: 'acaba', fase, en: estado.ahora + enMarcha.restante / ritmo(estado, fase, medidas) };
  }
  let mejor: { readonly operacion: number; readonly tramo: number; readonly en: number } | null = null;
  for (let i = PUESTO[fase]; i < estado.operaciones.length; i += FASES.length) {
    const suya = lista(estado, i, medidas);
    if (suya !== null && suya.en < (mejor?.en ?? Number.POSITIVE_INFINITY)) mejor = { operacion: i, ...suya };
  }
  return mejor === null
    ? null
    : { tipo: 'empieza', fase, ...mejor, en: Math.max(mejor.en, libreDesde, estado.ahora) };
}

function proximoDelProcesador(estado: EstadoDeEnvios, medidas: MedidasDeEnvios): Proximo | null {
  const { procesador } = estado;
  if (procesador.tipo === 'termina') return null;
  if (procesador.tipo !== 'espera') return { tipo: 'procesador', en: procesador.hasta };
  const desdeCuando = cumplido(estado, procesador.motivo);
  if (desdeCuando === null) return null;
  return {
    tipo: 'procesador',
    en: Math.max(procesador.desde, desdeCuando) + avisoDe(procesador.motivo, medidas),
  };
}

/** Lo próximo que ocurre en toda la máquina; `null` cuando el programa ha terminado y nada queda en marcha. */
export function proximo(estado: EstadoDeEnvios, medidas: MedidasDeEnvios): Proximo | null {
  const candidatos = [
    ...FASES.map((fase) => proximoDelMotor(estado, fase, medidas)),
    proximoDelProcesador(estado, medidas),
  ];
  let primero: Proximo | null = null;
  for (const candidato of candidatos) {
    if (candidato !== null && candidato.en < (primero?.en ?? Number.POSITIVE_INFINITY)) primero = candidato;
  }
  return primero;
}

/** Deja pasar el tiempo: a lo que está en marcha le falta menos. */
function pasarHasta(estado: EstadoDeEnvios, en: number, medidas: MedidasDeEnvios): EstadoDeEnvios {
  const pasado = en - estado.ahora;
  if (pasado <= 0) return estado;
  const correr = (fase: Fase): EstadoDelMotor => {
    const motor = estado.motores[fase];
    if (motor.enMarcha === null) return motor;
    const restante = Math.max(0, motor.enMarcha.restante - pasado * ritmo(estado, fase, medidas));
    return { ...motor, enMarcha: { ...motor.enMarcha, restante } };
  };
  return {
    ...estado,
    ahora: en,
    motores: { ida: correr('ida'), calculo: correr('calculo'), vuelta: correr('vuelta') },
  };
}

/** Lo que tarda un tramo en su motor si nada lo frena. */
function duracion({ plan }: EstadoDeEnvios, fase: Fase, bytes: number, medidas: MedidasDeEnvios): number {
  if (fase === 'calculo') return interpolar(medidas.calculo[plan.calculo], bytes);
  return interpolar(fase === 'ida' ? medidas.ida : medidas.vuelta, bytes);
}

export interface Paso {
  readonly estado: EstadoDeEnvios;
  readonly sucesos: readonly SucesoDeEnvios[];
}

const otraCopia = ({ motores }: EstadoDeEnvios, fase: Fase): boolean => {
  if (fase === 'calculo') return false;
  return motores[fase === 'ida' ? 'vuelta' : 'ida'].enMarcha !== null;
};

function empieza(
  estado: EstadoDeEnvios,
  { fase, operacion: indice, tramo, en }: Extract<Proximo, { tipo: 'empieza' }>,
  medidas: MedidasDeEnvios,
): Paso {
  const { trozo, stream, tramos } = laOperacion(estado, indice);
  const bytes = tramos[tramo]?.bytes ?? 0;
  const ns = duracion(estado, fase, bytes, medidas);
  const siguiente = cambiarTramo(estado, indice, tramo, { motor: { desde: en, hasta: null } });
  return {
    estado: {
      ...siguiente,
      motores: {
        ...siguiente.motores,
        [fase]: { enMarcha: { operacion: indice, tramo, restante: ns }, libreDesde: en },
      },
    },
    sucesos: [
      {
        tipo: 'empieza',
        trozo,
        fase,
        stream,
        tramo: tramo + 1,
        tramos: tramos.length,
        bytes,
        ns,
        aMedias: otraCopia(estado, fase),
      },
    ],
  };
}

function acaba(estado: EstadoDeEnvios, fase: Fase): Paso {
  const { enMarcha } = estado.motores[fase];
  if (enMarcha === null) return { estado, sucesos: [] };
  const { trozo, stream, tramos } = laOperacion(estado, enMarcha.operacion);
  const suyo = tramos[enMarcha.tramo];
  const desde = suyo?.motor?.desde ?? estado.ahora;
  const siguiente = cambiarTramo(estado, enMarcha.operacion, enMarcha.tramo, {
    motor: { desde, hasta: estado.ahora },
  });
  return {
    estado: {
      ...siguiente,
      motores: { ...siguiente.motores, [fase]: { enMarcha: null, libreDesde: estado.ahora } },
    },
    sucesos: [
      {
        tipo: 'acaba',
        trozo,
        fase,
        stream,
        tramo: enMarcha.tramo + 1,
        tramos: tramos.length,
        bytes: suyo?.bytes ?? 0,
        ns: estado.ahora - desde,
        aMedias: otraCopia(estado, fase),
      },
    ],
  };
}

function contar(estado: EstadoDeEnvios, motivo: Motivo): MotivoContado {
  switch (motivo.tipo) {
    case 'stream':
    case 'evento':
    case 'todo':
      return motivo;
    case 'bufer':
    case 'tramo':
      return {
        tipo: motivo.tipo,
        trozo: laOperacion(estado, motivo.operacion).trozo,
        tramo: motivo.tramo + 1,
      };
  }
}

/** Si después del paso el procesador se ha parado o ha terminado, eso también se cuenta. */
function rematar(paso: Paso): Paso {
  const { procesador, turno, ahora } = paso.estado;
  if (procesador.tipo === 'espera') {
    const motivo = contar(paso.estado, procesador.motivo);
    return { ...paso, sucesos: [...paso.sucesos, { tipo: 'espera', motivo, orden: turno }] };
  }
  if (procesador.tipo === 'termina') {
    return { ...paso, sucesos: [...paso.sucesos, { tipo: 'termina', ns: ahora }] };
  }
  return paso;
}

const conRato = (estado: EstadoDeEnvios, que: Rato['que'], desde: number): EstadoDeEnvios => ({
  ...estado,
  ratos: [...estado.ratos, { que, orden: estado.turno, desde, hasta: estado.ahora }],
});

/** El procesador acaba lo que hacía, o se entera de que ha ocurrido lo que esperaba, y sigue con lo siguiente. */
function sigueElProcesador(estado: EstadoDeEnvios, medidas: MedidasDeEnvios): Paso {
  const { procesador, turno, ahora } = estado;
  if (procesador.tipo === 'termina') return { estado, sucesos: [] };
  const orden = estado.programa[turno];
  const hecho = conRato(estado, procesador.tipo, procesador.desde);
  const siguienteOrden = (desde: EstadoDeEnvios): EstadoDeEnvios =>
    emprender({ ...desde, turno: turno + 1 }, medidas);
  const ns = ahora - procesador.desde;
  switch (procesador.tipo) {
    case 'llama': {
      if (orden?.tipo === 'encolar') {
        const indice = posicion(orden.trozo, orden.fase);
        const { stream } = laOperacion(estado, indice);
        const encolada = cambiarOperacion(hecho, indice, { encolada: ahora });
        const sinVolver = esEscondida(estado.plan, orden.fase);
        return rematar({
          estado: sinVolver ? seguirCopia(encolada, indice, medidas) : siguienteOrden(encolada),
          sucesos: [
            { tipo: 'encola', trozo: orden.trozo, fase: orden.fase, stream, orden: turno, ns, sinVolver },
          ],
        });
      }
      const suceso: SucesoDeEnvios =
        orden?.tipo === 'anotar-evento'
          ? {
              tipo: 'anota',
              trozo: orden.trozo,
              stream: laOperacion(estado, posicion(orden.trozo, 'vuelta')).stream,
              orden: turno,
            }
          : { tipo: 'no-espera', orden: turno };
      return rematar({ estado: siguienteOrden(hecho), sucesos: [suceso] });
    }
    case 'llena':
    case 'vacia': {
      const { trozo, tramos } = laOperacion(estado, procesador.operacion);
      const pasado = cambiarTramo(hecho, procesador.operacion, procesador.tramo, {
        bufer: { desde: procesador.desde, hasta: ahora },
      });
      return rematar({
        estado: seguirCopia(pasado, procesador.operacion, medidas),
        sucesos: [
          {
            tipo: procesador.tipo,
            trozo,
            tramo: procesador.tramo + 1,
            tramos: tramos.length,
            bytes: tramos[procesador.tramo]?.bytes ?? 0,
            ns,
          },
        ],
      });
    }
    case 'usa':
      return rematar({
        estado: siguienteOrden({
          ...hecho,
          usos: [...estado.usos, { trozo: procesador.trozo, aTiempo: procesador.aTiempo }],
        }),
        sucesos: [{ tipo: 'usa', trozo: procesador.trozo, aTiempo: procesador.aTiempo, orden: turno, ns }],
      });
    case 'espera': {
      const { motivo } = procesador;
      const suceso: SucesoDeEnvios = {
        tipo: 'despierta',
        motivo: contar(estado, motivo),
        orden: turno,
        ns,
      };
      const seguido =
        motivo.tipo === 'bufer' || motivo.tipo === 'tramo'
          ? seguirCopia(hecho, motivo.operacion, medidas)
          : siguienteOrden(hecho);
      return rematar({ estado: seguido, sucesos: [suceso] });
    }
  }
}

/** Hace que ocurra lo próximo. */
export function avanzar(estado: EstadoDeEnvios, cual: Proximo, medidas: MedidasDeEnvios): Paso {
  const llegado = pasarHasta(estado, cual.en, medidas);
  switch (cual.tipo) {
    case 'acaba':
      return acaba(llegado, cual.fase);
    case 'empieza':
      return empieza(llegado, cual, medidas);
    case 'procesador':
      return sigueElProcesador(llegado, medidas);
  }
}

/** Deja correr el programa hasta el final. */
export function ejecutar(estado: EstadoDeEnvios, medidas: MedidasDeEnvios): EstadoDeEnvios {
  let actual = estado;
  for (let cual = proximo(actual, medidas); cual !== null; cual = proximo(actual, medidas)) {
    actual = avanzar(actual, cual, medidas).estado;
  }
  return actual;
}

/** Lo que tarda un plan entero, en nanosegundos: hasta que el procesador ha terminado su programa. */
export const cuantoTarda = (plan: Plan, medidas: MedidasDeEnvios): number =>
  ejecutar(empezar(plan, medidas), medidas).ahora;
