/**
 * Un procesador que atiende los paquetes de un aparato y, con el tiempo que sobra, ejecuta programas.
 *
 * El tiempo va en cuartos de microsegundo. Lo que cuesta cada cosa es fijo, y lo único que cambia de una
 * estrategia a otra es a quién le toca después. De ahí sale todo lo demás, el atasco incluido.
 */

export const CUARTOS_POR_MICROSEGUNDO = 4;
/** Lo que dura una partida: cuarenta microsegundos. */
export const DURACION = 40 * CUARTOS_POR_MICROSEGUNDO;

/** Entrar por una interrupción, averiguar quién ha sido y volver, sin contar el trabajo útil. */
export const COSTE_DE_ENTRAR = 4;
export const COSTE_DE_PREGUNTAR = 1;
export const COSTE_DE_TRATAR = 2;

/** Los paquetes que caben en el aparato, y los que caben en la cola del núcleo. */
export const CAPACIDAD = 8;

/** Al agrupar, el aparato avisa cuando junta estos paquetes o cuando el primero lleva esperando demasiado. */
export const GRUPO = 4;
export const ESPERA_MAXIMA = 40;

/** Al mezclar, los paquetes que trata el núcleo antes de ceder un rato a los programas. */
export const CUPO = 4;
export const CESION = 4;

/** Lo más que los programas pasan seguido sin correr al mezclar: un aviso y un cupo, preguntando entre medias. */
export const MAYOR_AYUNO = COSTE_DE_ENTRAR + CUPO * COSTE_DE_TRATAR + (CUPO - 1) * COSTE_DE_PREGUNTAR;

export type Estrategia = 'interrupcion' | 'sondeo' | 'agrupar' | 'mezcla';

export interface Configuracion {
  readonly estrategia: Estrategia;
  /** Cuartos de microsegundo entre un paquete y el siguiente. */
  readonly cada: number;
}

export type Tarea = 'entrar' | 'preguntar' | 'tratar' | 'calcular';

export interface Estado {
  readonly configuracion: Configuracion;
  readonly ahora: number;
  /** Cuándo llegó cada paquete que sigue en el aparato, del más viejo al más nuevo. */
  readonly enElAparato: readonly number[];
  /** Lo mismo, para los que el núcleo ya ha recogido y no ha tratado. */
  readonly enElNucleo: readonly number[];
  readonly llegados: number;
  readonly perdidos: number;
  readonly tratados: number;
  /** Lo más que ha esperado un paquete desde que llegó hasta que se trató. */
  readonly mayorEspera: number;
  /** Al mezclar: el núcleo ha apagado los avisos del aparato y le pregunta él. */
  readonly preguntando: boolean;
  /** Paquetes tratados desde la última vez que corrió un programa. */
  readonly seguidos: number;
  /** Lo que llevan los programas sin correr. */
  readonly ayuno: number;
  /** En qué se ha ido el tiempo. */
  readonly tiempo: Readonly<Record<Tarea, number>>;
}

export interface Hecho {
  readonly tarea: Tarea;
  readonly cuanto: number;
  /** Paquetes que ha recogido o tratado. */
  readonly paquetes: number;
  readonly llegadas: number;
  readonly perdidas: number;
  /** El núcleo ha dejado de trabajar aunque quedaban paquetes, para que corran los programas. */
  readonly cede: boolean;
}

export interface Paso {
  readonly estado: Estado;
  readonly hecho: Hecho;
}

export const iniciar = (configuracion: Configuracion): Estado => ({
  configuracion,
  ahora: 0,
  enElAparato: [],
  enElNucleo: [],
  llegados: 0,
  perdidos: 0,
  tratados: 0,
  mayorEspera: 0,
  preguntando: false,
  seguidos: 0,
  ayuno: 0,
  tiempo: { entrar: 0, preguntar: 0, tratar: 0, calcular: 0 },
});

export const haTerminado = ({ ahora }: Estado): boolean => ahora >= DURACION;

/** ¿Queda siempre un rato para los programas, por muchos paquetes que lleguen a ese ritmo? */
export function dejaCorrer({ estrategia, cada }: Configuracion): boolean {
  switch (estrategia) {
    case 'interrupcion':
      return cada > COSTE_DE_ENTRAR + COSTE_DE_TRATAR;
    case 'sondeo':
      return false;
    case 'agrupar':
      return GRUPO * cada > COSTE_DE_ENTRAR + GRUPO * COSTE_DE_TRATAR;
    case 'mezcla':
      return true;
  }
}

/** ¿Está el aparato pidiendo que le hagan caso? */
export function avisa({ configuracion, enElAparato, ahora, preguntando }: Estado): boolean {
  const [primero] = enElAparato;
  if (primero === undefined) return false;
  switch (configuracion.estrategia) {
    case 'interrupcion':
      return true;
    case 'sondeo':
      return false;
    case 'agrupar':
      return enElAparato.length >= GRUPO || ahora - primero >= ESPERA_MAXIMA;
    case 'mezcla':
      return !preguntando;
  }
}

/** Lo que hará el procesador ahora. Un aviso pasa siempre por delante del trabajo a medias. */
export function tareaDe(estado: Estado): Tarea {
  if (avisa(estado)) return 'entrar';
  const { configuracion, preguntando, seguidos, enElNucleo } = estado;
  if (preguntando && seguidos >= CUPO) return 'calcular';
  if (enElNucleo.length > 0) return 'tratar';
  return configuracion.estrategia === 'sondeo' || preguntando ? 'preguntar' : 'calcular';
}

/** Deja correr el tiempo, y con él las llegadas. Los paquetes que no caben en el aparato se pierden. */
function pasar(estado: Estado, tarea: Tarea, duracion: number): Estado {
  const hasta = Math.min(DURACION, estado.ahora + duracion);
  const { cada } = estado.configuracion;
  const enElAparato = [...estado.enElAparato];
  let { llegados, perdidos } = estado;
  while ((llegados + 1) * cada <= hasta) {
    llegados += 1;
    if (enElAparato.length < CAPACIDAD) enElAparato.push(llegados * cada);
    else perdidos += 1;
  }
  const cuanto = hasta - estado.ahora;
  return {
    ...estado,
    ahora: hasta,
    enElAparato,
    llegados,
    perdidos,
    ayuno: tarea === 'calcular' ? 0 : estado.ayuno + cuanto,
    tiempo: { ...estado.tiempo, [tarea]: estado.tiempo[tarea] + cuanto },
  };
}

/** Pasa paquetes del aparato a la cola del núcleo, hasta donde quepan. */
function recoger(estado: Estado, cuantos: number): Estado {
  const caben = Math.min(cuantos, CAPACIDAD - estado.enElNucleo.length);
  return {
    ...estado,
    enElAparato: estado.enElAparato.slice(caben),
    enElNucleo: [...estado.enElNucleo, ...estado.enElAparato.slice(0, caben)],
  };
}

const hastaLaSiguienteLlegada = ({ ahora, llegados, configuracion }: Estado): number =>
  (llegados + 1) * configuracion.cada - ahora;

/** Lo que tarda en llegar algo que pueda cambiar los planes: otro paquete o el final de la espera. */
function hastaElSiguienteCambio(estado: Estado): number {
  const [primero] = estado.enElAparato;
  const llegada = hastaLaSiguienteLlegada(estado);
  return primero === undefined ? llegada : Math.min(llegada, primero + ESPERA_MAXIMA - estado.ahora);
}

function hacer(estado: Estado, tarea: Tarea): Estado {
  switch (tarea) {
    case 'entrar': {
      // Solo recoge lo que había al entrar. Lo que llega mientras tanto provoca otro aviso.
      const despues = recoger(pasar(estado, tarea, COSTE_DE_ENTRAR), estado.enElAparato.length);
      return { ...despues, preguntando: estado.configuracion.estrategia === 'mezcla' };
    }
    case 'preguntar': {
      // Quien solo sabe preguntar repite la pregunta hasta que hay algo. Al mezclar basta con un no.
      const vacio = estado.enElAparato.length === 0 && !estado.preguntando;
      const cuanto = vacio ? hastaLaSiguienteLlegada(estado) : COSTE_DE_PREGUNTAR;
      const despues = pasar(estado, tarea, Math.max(COSTE_DE_PREGUNTAR, cuanto));
      const hay = despues.enElAparato.length;
      return { ...recoger(despues, hay), preguntando: estado.preguntando && hay > 0 };
    }
    case 'tratar': {
      const despues = pasar(estado, tarea, COSTE_DE_TRATAR);
      const [llegada = despues.ahora, ...resto] = despues.enElNucleo;
      return {
        ...despues,
        enElNucleo: resto,
        tratados: despues.tratados + 1,
        seguidos: despues.seguidos + 1,
        mayorEspera: Math.max(despues.mayorEspera, despues.ahora - llegada),
      };
    }
    case 'calcular': {
      const cuanto = estado.preguntando ? CESION : hastaElSiguienteCambio(estado);
      return { ...pasar(estado, tarea, cuanto), seguidos: 0 };
    }
  }
}

/** El siguiente paso, que dura lo que dure la tarea. Pasado el final ya no cambia nada. */
export function dar(estado: Estado): Paso {
  const tarea = tareaDe(estado);
  const despues = haTerminado(estado) ? estado : hacer(estado, tarea);
  const recogidos = despues.enElNucleo.length - estado.enElNucleo.length;
  return {
    estado: despues,
    hecho: {
      tarea,
      cuanto: despues.ahora - estado.ahora,
      paquetes: tarea === 'tratar' ? despues.tratados - estado.tratados : recogidos,
      llegadas: despues.llegados - estado.llegados,
      perdidas: despues.perdidos - estado.perdidos,
      cede: tarea === 'calcular' && estado.preguntando,
    },
  };
}
