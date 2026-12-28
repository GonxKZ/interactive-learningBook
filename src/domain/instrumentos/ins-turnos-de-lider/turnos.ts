/**
 * Los tres servidores del club con varios hilos: `mitades.cpp`, `lider.cpp` y `todos.cpp`. Cada paso es un hilo que hace lo
 * suyo hasta que se para, y se apuntan las llamadas al sistema que hace, las veces que se duerme y la memoria que pide.
 */

export const REPARTOS = ['mitades', 'lider', 'todos'] as const;
export type Reparto = (typeof REPARTOS)[number];
/** Los que contestan. Con la cola hay uno más, que solo lee de la red. */
export const HILOS = 4;
/** Las jugadas que caben a la vez en el club. */
export const JUGADORES = ['Ana', 'Blas', 'Carla', 'Dani', 'Eva', 'Fermín'] as const;

export interface Configuracion {
  readonly reparto: Reparto;
  /** Cuántas jugadas llegan cada vez que llega algo. */
  readonly tandas: readonly number[];
}

export interface Jugada {
  /** De quién es, contando desde 0. */
  readonly de: number;
  /** Los hilos que ha habido que despertar mientras esperaba. */
  readonly despertares: number;
}

export interface Hilo {
  readonly id: number;
  /** Si solo lee de la red, o si también contesta. */
  readonly soloLee: boolean;
  /**
   * - `fila`: dormido hasta que le avisen, porque hay jugadas en la cola o porque el puesto está vacante.
   * - `avisado`: ya le han avisado, y se está despertando.
   * - `puesto`: en `epoll_wait`. Si no hay nada que leer, dormido.
   * - `contesta`: con una jugada.
   */
  readonly donde: 'fila' | 'avisado' | 'puesto' | 'contesta';
  readonly dormido: boolean;
  readonly con: Jugada | null;
}

export interface Cuentas {
  readonly entra: number;
  readonly duerme: number;
  readonly pide: number;
}

export interface Estado {
  readonly reparto: Reparto;
  readonly tandas: readonly number[];
  readonly hilos: readonly Hilo[];
  /** Los de la fila, por orden de llegada. */
  readonly fila: readonly number[];
  /** Lo que ha llegado y nadie ha leído. */
  readonly nucleo: readonly Jugada[];
  readonly cola: readonly Jugada[];
  /** Los avisos que le quedan al que lee por atender del último `epoll_wait`, que le da varios. */
  readonly avisos: number;
  readonly contestadas: readonly Jugada[];
  readonly cuentas: Cuentas;
}

export type Accion = { readonly tipo: 'llega' } | { readonly tipo: 'hilo'; readonly id: number };

export type Suceso =
  | { readonly tipo: 'llegan'; readonly jugadas: readonly number[]; readonly hayQuienLea: boolean }
  | {
      readonly tipo: 'coge';
      readonly hilo: number;
      readonly de: number;
      readonly dormia: boolean;
      /** A quién avisa para que ocupe el puesto. */
      readonly avisa: number | null;
      readonly reparto: Reparto;
    }
  | { readonly tipo: 'encola'; readonly hilo: number; readonly de: number; readonly avisa: number | null }
  | { readonly tipo: 'saca'; readonly hilo: number; readonly de: number }
  | { readonly tipo: 'asciende'; readonly hilo: number; readonly quedan: number }
  /** Le avisaron y cuando ha ido ya no había nada. */
  | { readonly tipo: 'tarde'; readonly hilo: number; readonly reparto: Reparto }
  | {
      readonly tipo: 'contesta';
      readonly hilo: number;
      readonly de: number;
      readonly despues: 'fila' | 'puesto' | 'sigue';
      readonly reparto: Reparto;
    }
  | { readonly tipo: 'nada' };

export interface Paso {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

export function iniciar({ reparto, tandas }: Configuracion): Estado {
  const conCola = reparto === 'mitades';
  const hilos = Array.from({ length: conCola ? HILOS + 1 : HILOS }, (_, id): Hilo => {
    const alPuesto = reparto === 'todos' || id === 0;
    return {
      id,
      soloLee: conCola && id === 0,
      donde: alPuesto ? 'puesto' : 'fila',
      dormido: true,
      con: null,
    };
  });
  return {
    reparto,
    tandas,
    hilos,
    fila: hilos.filter(({ donde }) => donde === 'fila').map(({ id }) => id),
    nucleo: [],
    cola: [],
    avisos: 0,
    contestadas: [],
    cuentas: { entra: 0, duerme: 0, pide: 0 },
  };
}

/* — Trozos de un paso ——————————————————————————————————————————————————————————————— */

const contar = (estado: Estado, { entra = 0, duerme = 0, pide = 0 }: Partial<Cuentas>): Estado => ({
  ...estado,
  cuentas: {
    entra: estado.cuentas.entra + entra,
    duerme: estado.cuentas.duerme + duerme,
    pide: estado.cuentas.pide + pide,
  },
});
const mover = (estado: Estado, id: number, cambios: Partial<Hilo>): Estado => ({
  ...estado,
  hilos: estado.hilos.map((hilo) => (hilo.id === id ? { ...hilo, ...cambios } : hilo)),
});
const unDespertarMas = (jugada: Jugada): Jugada => ({ ...jugada, despertares: jugada.despertares + 1 });

/** Se llama a `epoll_wait`. Si hay algo que leer vuelve en el acto, y si no, se duerme. */
function esperarALaRed(estado: Estado, id: number): Estado {
  const dormido = estado.nucleo.length === 0;
  return contar(mover(estado, id, { donde: 'puesto', dormido, con: null }), {
    entra: 1,
    duerme: dormido ? 1 : 0,
  });
}
/** Se espera en la condición, que suelta el cerrojo y duerme. */
const alaFila = (estado: Estado, id: number): Estado =>
  contar(
    { ...mover(estado, id, { donde: 'fila', dormido: true, con: null }), fila: [...estado.fila, id] },
    { entra: 1, duerme: 1 },
  );
/** `notify_one`. Si en la fila no hay nadie, ni siquiera entra en el núcleo. */
function avisar(estado: Estado): { readonly estado: Estado; readonly avisa: number | null } {
  const [primero, ...fila] = estado.fila;
  if (primero === undefined) return { estado, avisa: null };
  return {
    estado: contar({ ...mover(estado, primero, { donde: 'avisado', dormido: false }), fila }, { entra: 1 }),
    avisa: primero,
  };
}
export const hayLider = ({ hilos }: Pick<Estado, 'hilos'>): boolean =>
  hilos.some(({ donde }) => donde === 'puesto');

/* — Lo que hace cada hilo ———————————————————————————————————————————————————————————— */

/** Está en `epoll_wait` y hay una jugada. */
function leer(estado: Estado, { id, dormido, soloLee }: Hilo): Paso | null {
  const { reparto } = estado;
  // Si espera uno solo, mientras se despierta están paradas todas. Si esperan los cuatro, cada una despierta al suyo.
  const [jugada, ...nucleo] = estado.nucleo.map((una, i) =>
    dormido && (i === 0 || reparto !== 'todos') ? unDespertarMas(una) : una,
  );
  if (jugada === undefined) return null;
  const leida = contar({ ...estado, nucleo }, { entra: 1 });
  if (!soloLee) {
    // Deja el puesto antes de ponerse con la jugada.
    const atiende = mover(leida, id, { donde: 'contesta', dormido: false, con: jugada });
    const { estado: ahora, avisa } = reparto === 'lider' ? avisar(atiende) : { estado: atiende, avisa: null };
    return {
      estado: ahora,
      sucesos: [{ tipo: 'coge', hilo: id, de: jugada.de, dormia: dormido, avisa, reparto }],
    };
  }
  const { estado: ahora, avisa } = avisar(contar({ ...leida, cola: [...estado.cola, jugada] }, { pide: 1 }));
  const avisos = (estado.avisos === 0 ? estado.nucleo.length : estado.avisos) - 1;
  const despierto = mover({ ...ahora, avisos }, id, { dormido: false });
  return {
    estado: avisos === 0 ? esperarALaRed(despierto, id) : despierto,
    sucesos: [{ tipo: 'encola', hilo: id, de: jugada.de, avisa }],
  };
}

/** Se ha despertado porque le han avisado. Al soltar el cerrojo entra en el núcleo, por si alguien más lo quería. */
function acudir(estado: Estado, { id }: Hilo): Paso {
  const { reparto } = estado;
  if (reparto === 'mitades') {
    const [jugada, ...cola] = estado.cola;
    if (jugada !== undefined)
      return {
        estado: contar(mover({ ...estado, cola }, id, { donde: 'contesta', con: unDespertarMas(jugada) }), {
          entra: 1,
        }),
        sucesos: [{ tipo: 'saca', hilo: id, de: jugada.de }],
      };
  } else if (!hayLider(estado)) {
    const conMas = contar({ ...estado, nucleo: estado.nucleo.map(unDespertarMas) }, { entra: 1 });
    return {
      estado: esperarALaRed(conMas, id),
      sucesos: [{ tipo: 'asciende', hilo: id, quedan: estado.nucleo.length }],
    };
  }
  return { estado: alaFila(estado, id), sucesos: [{ tipo: 'tarde', hilo: id, reparto }] };
}

/** Escribe la respuesta, pide que se siga vigilando esa conexión y vuelve al principio de su bucle. */
function contestar(estado: Estado, { id }: Hilo, jugada: Jugada): Paso {
  const { reparto, cola } = estado;
  const escrita = contar({ ...estado, contestadas: [...estado.contestadas, jugada] }, { entra: 2 });
  const con = (ahora: Estado, despues: 'fila' | 'puesto' | 'sigue'): Paso => ({
    estado: ahora,
    sucesos: [{ tipo: 'contesta', hilo: id, de: jugada.de, despues, reparto }],
  });
  const [otra, ...resto] = cola;
  if (otra !== undefined) return con(mover({ ...escrita, cola: resto }, id, { con: otra }), 'sigue');
  const alPuesto = reparto === 'todos' || (reparto === 'lider' && !hayLider(estado));
  return alPuesto ? con(esperarALaRed(escrita, id), 'puesto') : con(alaFila(escrita, id), 'fila');
}

function llegar(estado: Estado): Paso | null {
  const [cuantas, ...tandas] = estado.tandas;
  if (cuantas === undefined) return null;
  const { nucleo, cola, hilos, contestadas } = estado;
  const van =
    nucleo.length + cola.length + contestadas.length + hilos.filter(({ con }) => con !== null).length;
  const nuevas = Array.from({ length: cuantas }, (_, i): Jugada => ({ de: van + i, despertares: 0 }));
  return {
    estado: { ...estado, tandas, nucleo: [...nucleo, ...nuevas] },
    sucesos: [{ tipo: 'llegan', jugadas: nuevas.map(({ de }) => de), hayQuienLea: hayLider(estado) }],
  };
}

function avanzar(estado: Estado, hilo: Hilo): Paso | null {
  switch (hilo.donde) {
    case 'fila':
      return null;
    case 'avisado':
      return acudir(estado, hilo);
    case 'puesto':
      return leer(estado, hilo);
    case 'contesta':
      return hilo.con === null ? null : contestar(estado, hilo, hilo.con);
  }
}

/** Acepta cualquier acción en cualquier estado. */
export function reducir(estado: Estado, accion: Accion): Paso {
  const hilo = accion.tipo === 'hilo' ? estado.hilos.find(({ id }) => id === accion.id) : undefined;
  const paso = accion.tipo === 'llega' ? llegar(estado) : hilo === undefined ? null : avanzar(estado, hilo);
  return paso ?? { estado, sucesos: [{ tipo: 'nada' }] };
}

/** Lo que puede pasar ahora: lo primero, lo que haría la máquina. Se lee cuanto antes, y se contesta mientras tanto. */
export function alternativas(estado: Estado): readonly Accion[] {
  const { hilos, nucleo, tandas } = estado;
  const de = (donde: Hilo['donde']): readonly Accion[] =>
    hilos.filter((hilo) => hilo.donde === donde).map(({ id }) => ({ tipo: 'hilo', id }));
  return [
    ...(nucleo.length > 0 ? de('puesto') : []),
    ...de('avisado'),
    ...de('contesta'),
    ...(tandas.length > 0 ? [{ tipo: 'llega' } as const] : []),
  ];
}
export const siguiente = (estado: Estado): Accion | null => alternativas(estado)[0] ?? null;
