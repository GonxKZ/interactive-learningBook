/**
 * El motor del capítulo en pequeño: tres páginas en el disco, dos sitios en la memoria y un registro. Cada orden hace lo mismo
 * que en `motor.py` y en `recuperar.py`, y en el mismo orden, así que lo que se escribe es lo que imprime el programa.
 *
 * Los LSN van de uno en uno. El registro está en el disco hasta `seguro`, y lo que hay detrás solo está en la memoria.
 */
export const CUENTAS = ['ana', 'bea', 'caro', 'dani', 'eva', 'fran'] as const;
export const PAGINAS = [0, 1, 2] as const;
export const POR_PAGINA = 2;
/** Las páginas que caben en la memoria. */
const CABEN = 2;
const INICIAL = 100;

export type Clase = 'cambio' | 'compensa' | 'confirma' | 'fin' | 'punto' | 'activa' | 'sucia' | 'fin-punto';
export interface Apunte {
  readonly lsn: number;
  readonly clase: Clase;
  /** Cero si no es de ninguna. */
  readonly tx: number;
  /** El anterior de la misma transacción. */
  readonly anterior: number;
  readonly pagina: number;
  readonly hueco: number;
  readonly viejo: number;
  readonly nuevo: number;
  /** En una compensación, el que toca deshacer después. En una página sucia, desde cuál lo está. */
  readonly sigue: number;
}
export interface Pagina {
  readonly numero: number;
  readonly lsn: number;
  readonly saldos: readonly number[];
}
/** Una fila de una de las dos tablas: una transacción con su último apunte, o una página con el primero que le falta. */
export interface Fila {
  readonly cual: number;
  readonly lsn: number;
}

export interface Motor {
  readonly registro: readonly Apunte[];
  /** Hasta qué LSN ha llegado al disco. */
  readonly seguro: number;
  /** Dónde empieza el último punto de control, o cero. */
  readonly punto: number;
  readonly disco: readonly Pagina[];
  /** La que hace más que no se usa va delante. */
  readonly memoria: readonly Pagina[];
  readonly activas: readonly Fila[];
  readonly sucias: readonly Fila[];
}
export const motorNuevo: Motor = {
  registro: [],
  seguro: 0,
  punto: 0,
  disco: PAGINAS.map((numero) => ({ numero, lsn: 0, saldos: [INICIAL, INICIAL] })),
  memoria: [],
  activas: [],
  sucias: [],
};

const NADA = { tx: 0, anterior: 0, pagina: -1, hueco: 0, viejo: 0, nuevo: 0, sigue: 0 } as const;
const filaDe = (tabla: readonly Fila[], cual: number): Fila | undefined =>
  tabla.find((una) => una.cual === cual);
/** Cambia una fila sin moverla de sitio, o la pone al final. */
const ponerFila = (tabla: readonly Fila[], cual: number, lsn: number): readonly Fila[] =>
  filaDe(tabla, cual) === undefined
    ? [...tabla, { cual, lsn }]
    : tabla.map((una) => (una.cual === cual ? { cual, lsn } : una));
const quitarFila = (tabla: readonly Fila[], cual: number): readonly Fila[] =>
  tabla.filter((una) => una.cual !== cual);

export const apunteDe = (motor: Motor, lsn: number): Apunte | undefined => motor.registro[lsn - 1];
/** El LSN del último apunte, esté donde esté. */
export const elFinal = ({ registro }: Motor): number => registro.length;

/* — Apuntar y cambiar ————————————————————————————————————————————————————————— */

function apunta(motor: Motor, clase: Clase, campos: Partial<Omit<Apunte, 'lsn' | 'clase'>> = {}): Motor {
  const tx = campos.tx ?? 0;
  const apunte: Apunte = {
    ...NADA,
    anterior: filaDe(motor.activas, tx)?.lsn ?? 0,
    ...campos,
    lsn: elFinal(motor) + 1,
    clase,
  };
  return { ...motor, registro: [...motor.registro, apunte] };
}
/** El registro llega al disco, en orden, por lo menos hasta ese. */
const asegura = (motor: Motor, lsn: number): Motor =>
  lsn <= motor.seguro ? motor : { ...motor, seguro: elFinal(motor) };

/** Una página vuelve a su sitio, y antes que ella sus apuntes. */
function echa(motor: Motor, pagina: Pagina): Motor {
  const seguro = asegura(motor, pagina.lsn);
  return {
    ...seguro,
    disco: seguro.disco.map((una) => (una.numero === pagina.numero ? pagina : una)),
    sucias: quitarFila(seguro.sucias, pagina.numero),
  };
}
/** Trae una página a la memoria. Si no hay sitio, echa a la que hace más que no se usa. */
function trae(motor: Motor, numero: number): { readonly motor: Motor; readonly pagina: Pagina } {
  const esta = motor.memoria.find((una) => una.numero === numero);
  if (esta !== undefined) {
    const otras = motor.memoria.filter((una) => una.numero !== numero);
    return { motor: { ...motor, memoria: [...otras, esta] }, pagina: esta };
  }
  const [vieja, ...quedan] = motor.memoria;
  let nuevo = motor;
  if (vieja !== undefined && motor.memoria.length === CABEN) {
    if (filaDe(motor.sucias, vieja.numero) !== undefined) nuevo = echa(motor, vieja);
    nuevo = { ...nuevo, memoria: quedan };
  }
  const pagina = nuevo.disco[numero] ?? { numero, lsn: 0, saldos: [] };
  return { motor: { ...nuevo, memoria: [...nuevo.memoria, pagina] }, pagina };
}
/** Cambia un saldo en la memoria. La página pasa a tener todo lo que hay hasta ese apunte. */
function aplica(motor: Motor, { lsn, pagina, hueco, viejo, nuevo }: Apunte): Motor {
  const { motor: con, pagina: suya } = trae(motor, pagina);
  const cambiada: Pagina = {
    ...suya,
    lsn,
    saldos: suya.saldos.map((saldo, i) => (i === hueco ? saldo + nuevo - viejo : saldo)),
  };
  return {
    ...con,
    memoria: con.memoria.map((una) => (una.numero === pagina ? cambiada : una)),
    sucias: filaDe(con.sucias, pagina) === undefined ? [...con.sucias, { cual: pagina, lsn }] : con.sucias,
  };
}
/** Un apunte de una transacción y su cambio. */
function cambia(
  motor: Motor,
  clase: 'cambio' | 'compensa',
  campos: Omit<Apunte, 'lsn' | 'clase' | 'anterior'>,
): Motor {
  const con = apunta(motor, clase, campos);
  const apunte = apunteDe(con, elFinal(con));
  if (apunte === undefined) return motor;
  return aplica({ ...con, activas: ponerFila(con.activas, apunte.tx, apunte.lsn) }, apunte);
}

/* — Lo que se le pide —————————————————————————————————————————————————————————— */

export type Orden =
  | { readonly que: 'suma'; readonly tx: number; readonly cuenta: number; readonly cuanto: number }
  | { readonly que: 'confirma'; readonly tx: number }
  | { readonly que: 'punto' };

/** Apunta las dos tablas. No escribe ninguna página. */
function puntoDeControl(motor: Motor): Motor {
  const inicio = elFinal(motor) + 1;
  let con = apunta(motor, 'punto');
  for (const { cual } of motor.activas) con = apunta(con, 'activa', { tx: cual });
  for (const { cual, lsn } of motor.sucias) con = apunta(con, 'sucia', { pagina: cual, sigue: lsn });
  con = apunta(con, 'fin-punto');
  return { ...asegura(con, elFinal(con)), punto: inicio };
}
export function hacer(motor: Motor, orden: Orden): Motor {
  switch (orden.que) {
    case 'suma': {
      const { tx, cuenta, cuanto } = orden;
      const [pagina, hueco] = [Math.floor(cuenta / POR_PAGINA), cuenta % POR_PAGINA];
      const { motor: con, pagina: suya } = trae(motor, pagina);
      const viejo = suya.saldos[hueco] ?? 0;
      return cambia(con, 'cambio', { tx, pagina, hueco, viejo, nuevo: viejo + cuanto, sigue: 0 });
    }
    case 'confirma': {
      const con = apunta(motor, 'confirma', { tx: orden.tx });
      return { ...asegura(con, elFinal(con)), activas: quitarFila(con.activas, orden.tx) };
    }
    case 'punto':
      return puntoDeControl(motor);
  }
}

/** Se va la luz: solo queda lo que hay en el disco. */
export const cortar = (motor: Motor): Motor => ({
  ...motor,
  registro: motor.registro.slice(0, motor.seguro),
  memoria: [],
  activas: [],
  sucias: [],
});

/* — Las tres pasadas ————————————————————————————————————————————————————————————— */

/** Por dónde empieza el análisis. */
export const empiezaElAnalisis = ({ punto }: Motor): number => Math.max(1, punto);
/** Lee un apunte y corrige las dos tablas. */
export function analizar(motor: Motor, lsn: number): Motor {
  const r = apunteDe(motor, lsn);
  if (r === undefined) return motor;
  switch (r.clase) {
    case 'cambio':
    case 'compensa':
      return {
        ...motor,
        activas: ponerFila(motor.activas, r.tx, lsn),
        sucias:
          filaDe(motor.sucias, r.pagina) === undefined
            ? ponerFila(motor.sucias, r.pagina, lsn)
            : motor.sucias,
      };
    case 'confirma':
    case 'fin':
      return { ...motor, activas: quitarFila(motor.activas, r.tx) };
    case 'activa':
      return { ...motor, activas: ponerFila(motor.activas, r.tx, r.anterior) };
    case 'sucia':
      return {
        ...motor,
        sucias: ponerFila(
          motor.sucias,
          r.pagina,
          Math.min(r.sigue, filaDe(motor.sucias, r.pagina)?.lsn ?? lsn),
        ),
      };
    case 'punto':
    case 'fin-punto':
      return motor;
  }
}

/** Por dónde empieza a rehacer: el primer cambio que le falta a la página que más atrasada va. */
export const empiezaARehacer = (sucias: readonly Fila[], final: number): number =>
  sucias.reduce((menor, { lsn }) => Math.min(menor, lsn), final + 1);
/** Por qué un apunte no se rehace. */
export type NoSeRehace = 'no-cambia-nada' | 'no-esta-sucia' | 'es-de-antes' | 'ya-lo-tiene';
/** Mira un apunte con las tablas del análisis, y si a la página le falta, lo repite. */
export function rehacer(
  motor: Motor,
  sucias: readonly Fila[],
  lsn: number,
): { readonly motor: Motor; readonly no: NoSeRehace | null } {
  const r = apunteDe(motor, lsn);
  if (r === undefined || (r.clase !== 'cambio' && r.clase !== 'compensa'))
    return { motor, no: 'no-cambia-nada' };
  const desde = filaDe(sucias, r.pagina);
  if (desde === undefined) return { motor, no: 'no-esta-sucia' };
  if (lsn < desde.lsn) return { motor, no: 'es-de-antes' };
  const { motor: con, pagina } = trae(motor, r.pagina);
  return pagina.lsn >= lsn ? { motor: con, no: 'ya-lo-tiene' } : { motor: aplica(con, r), no: null };
}

/** La que tiene el cambio más reciente de las que quedan por deshacer. */
export const laSiguiente = (quedan: readonly Fila[]): Fila | undefined =>
  quedan.reduce<Fila | undefined>(
    (mayor, una) => (mayor === undefined || una.lsn > mayor.lsn ? una : mayor),
    undefined,
  );
/**
 * Deshace el cambio más reciente y lo apunta. Si es una compensación, no la deshace: sigue por donde dice. Al acabar con una
 * transacción, apunta su fin.
 */
export function deshacer(
  motor: Motor,
  quedan: readonly Fila[],
): { readonly motor: Motor; readonly quedan: readonly Fila[]; readonly deshecho: Apunte | null } {
  const toca = laSiguiente(quedan);
  const r = toca === undefined ? undefined : apunteDe(motor, toca.lsn);
  if (toca === undefined || r === undefined) return { motor, quedan, deshecho: null };
  const esCompensacion = r.clase === 'compensa';
  const sigue = esCompensacion ? r.sigue : r.anterior;
  // Aquí cada compensación llega al disco en cuanto se escribe.
  const con = esCompensacion
    ? motor
    : cambia(motor, 'compensa', {
        tx: r.tx,
        pagina: r.pagina,
        hueco: r.hueco,
        viejo: r.nuevo,
        nuevo: r.viejo,
        sigue,
      });
  const seguro = asegura(con, elFinal(con));
  if (sigue > 0)
    return {
      motor: seguro,
      quedan: ponerFila(quedan, toca.cual, sigue),
      deshecho: esCompensacion ? null : r,
    };
  const conFin = apunta(seguro, 'fin', { tx: toca.cual });
  return {
    motor: { ...asegura(conFin, elFinal(conFin)), activas: quitarFila(conFin.activas, toca.cual) },
    quedan: quitarFila(quedan, toca.cual),
    deshecho: esCompensacion ? null : r,
  };
}

/** Los saldos de las seis cuentas, con lo que haya en la memoria. */
export const saldosDe = ({ disco, memoria }: Motor): readonly number[] =>
  disco.flatMap((pagina) => (memoria.find((una) => una.numero === pagina.numero) ?? pagina).saldos);

/* — Las historias ————————————————————————————————————————————————————————————————— */

const suma = (tx: number, cuenta: (typeof CUENTAS)[number], cuanto: number): Orden => ({
  que: 'suma',
  tx,
  cuenta: CUENTAS.indexOf(cuenta),
  cuanto,
});
const confirma = (tx: number): Orden => ({ que: 'confirma', tx });

export const HISTORIAS = {
  /** La de `ver.py`. */
  capitulo: [
    suma(1, 'ana', -30),
    suma(2, 'eva', -50),
    suma(1, 'caro', 30),
    confirma(1),
    { que: 'punto' },
    suma(3, 'dani', -10),
    suma(2, 'bea', 20),
    suma(3, 'fran', 10),
    confirma(3),
    suma(2, 'caro', 30),
    suma(4, 'dani', 5),
    confirma(4),
    suma(5, 'ana', -1),
  ],
  /** Una transacción hace cuatro cambios y no confirma. La otra confirma, y con ella llega todo al registro. */
  'cuatro-cambios': [
    suma(1, 'ana', -10),
    suma(1, 'caro', 10),
    suma(1, 'eva', -20),
    suma(1, 'bea', 20),
    suma(2, 'dani', 5),
    confirma(2),
  ],
} as const satisfies Readonly<Record<string, readonly Orden[]>>;
export type Historia = keyof typeof HISTORIAS;
