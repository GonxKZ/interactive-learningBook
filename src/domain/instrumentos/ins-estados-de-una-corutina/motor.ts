/**
 * Una corutina, y quién corre en cada momento. En cada parada se contestan las tres preguntas de `co_await`, y de lo que
 * contesten depende que el control vuelva a `main`, que no llegue a irse o que pase a otra corutina.
 *
 * Hay dos: `lee` espera dos datos que llegan de fuera, y `da` entrega dos números con `co_yield`. Los datos llegan cuando se
 * quiera, también entre una pregunta y la siguiente.
 */
import type { IdPieza } from '../../compartido/identificadores.ts';
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';
import type { Motor, Narracion, PiezaViva, Transicion } from '../../laboratorios/nucleo/motor.ts';

export type Cuerpo = 'espera' | 'da';
/** Lo que devuelve `await_suspend` en las dos esperas de `lee`. */
export type Devuelve = 'void' | 'bool' | 'mango';

export interface Configuracion {
  readonly cuerpo: Cuerpo;
  /** Lo que decide `initial_suspend`. */
  readonly seParaAlEmpezar: boolean;
  readonly devuelve: Devuelve;
}

export const DATOS = [1, 2] as const;
export type Dato = (typeof DATOS)[number];
/** Los sitios en los que se puede parar: antes del cuerpo, en cada una de sus dos esperas y al acabar. */
export const SITIOS = [0, 1, 2, 3] as const;
export type Sitio = (typeof SITIOS)[number];
/** Las preguntas de `co_await`, por su orden. */
export const PREGUNTAS = ['ready', 'suspend', 'resume'] as const;
export type Pregunta = (typeof PREGUNTAS)[number];

export interface Respuestas {
  readonly ready: 'false' | 'true' | null;
  readonly suspend: 'void' | 'true' | 'false' | 'otra' | null;
  readonly resume: number | 'void' | null;
}

export type Quien = 'main' | 'corutina' | 'otra';

export interface Estado extends Configuracion {
  /** Quién ha ido teniendo el control, un paso detrás de otro. El último lo tiene ahora. */
  readonly turnos: readonly Quien[];
  /** Lo que se va a preguntar al seguir, y dónde. `null` si todavía no se la ha llamado. */
  readonly toca: { readonly sitio: Sitio; readonly pregunta: Pregunta } | null;
  readonly contestado: Readonly<Record<Sitio, Respuestas>>;
  /** En qué paso llegó cada dato, o `null` si está por llegar. */
  readonly llegadas: Readonly<Record<Dato, number | null>>;
  /** Se ha parado a esperar un dato que ya había llegado, y a quien lo trajo no lo va a llamar nadie. */
  readonly nadieAvisa: boolean;
  /** Se destruyó el marco, habiendo acabado o sin acabar, o se la hizo seguir cuando ya no había por dónde. */
  readonly fin: 'entera' | 'a-medias' | 'rota' | null;
}

export type Accion =
  | { readonly tipo: 'llamar' | 'seguir' | 'resume' | 'destroy' }
  | { readonly tipo: 'llega'; readonly dato: Dato };

/** Lo que ha pasado, en un sitio. */
type Lance =
  | { readonly tipo: 'llamada'; readonly cuerpo: Cuerpo }
  | { readonly tipo: 'empieza'; readonly sePara: boolean }
  | { readonly tipo: 'pregunta'; readonly dato: Dato; readonly esta: boolean }
  | {
      readonly tipo: 'se-para';
      readonly dato: Dato;
      readonly devuelve: Devuelve;
      readonly nadieAvisa: boolean;
    }
  | { readonly tipo: 'se-queda'; readonly dato: Dato }
  | { readonly tipo: 'recoge'; readonly dato: Dato; readonly valor: number; readonly habiaLlegado: boolean }
  | { readonly tipo: 'da'; readonly dato: Dato }
  | { readonly tipo: 'acaba'; readonly cuerpo: Cuerpo; readonly suma: number }
  | { readonly tipo: 'le-toca-a-otra' }
  | { readonly tipo: 'resume'; readonly cuerpo: Cuerpo }
  | { readonly tipo: 'resume-de-mas' }
  | { readonly tipo: 'llega'; readonly dato: Dato; readonly laEsperan: boolean }
  | { readonly tipo: 'destroy'; readonly aMedias: boolean };
export type Suceso =
  | (Lance & { readonly cambian: readonly IdPieza[] })
  | { readonly tipo: 'no-procede'; readonly porque: string };

/* Lo que se sabe de un estado ----------------------------------------------------------------------------- */

export const NOMBRES: Readonly<Record<Cuerpo, string>> = { espera: 'lee', da: 'da' };
/** Lo que trae cada dato en `lee`, y lo que entrega cada `co_yield` en `da`. */
export const VALEN: Readonly<Record<Cuerpo, Readonly<Record<Dato, number>>>> = {
  espera: { 1: 40, 2: 2 },
  da: { 1: 10, 2: 20 },
};
export const COMO_SE_LLAMA: Readonly<Record<Dato, string>> = { 1: 'primero', 2: 'segundo' };
const VARIABLES: Readonly<Record<Dato, string>> = { 1: 'a', 2: 'b' };

export const quienCorre = ({ turnos }: Pick<Estado, 'turnos'>): Quien => turnos.at(-1) ?? 'main';
const cambios = ({ turnos }: Pick<Estado, 'turnos'>, vale: (antes: Quien, ahora: Quien) => boolean): number =>
  turnos.filter((ahora, i) => {
    const antes = turnos[i - 1];
    return antes !== undefined && vale(antes, ahora);
  }).length;

/** Cuántas veces ha dejado de correr. */
export const paradasDe = (estado: Pick<Estado, 'turnos'>): number =>
  cambios(estado, (antes, ahora) => antes === 'corutina' && ahora !== 'corutina');
/** Cuántas veces se ha llamado a `resume`. La primera vez que corre es por la llamada. */
export const resumesDe = (estado: Pick<Estado, 'turnos'>): number =>
  Math.max(0, cambios(estado, (antes, ahora) => antes === 'main' && ahora === 'corutina') - 1);

/** Si `toca` está en una de las dos esperas, el dato que se espera en ella. */
const datoDe = (sitio: Sitio): Dato | null => (sitio === 1 || sitio === 2 ? sitio : null);
const detrasDe = (sitio: 0 | Dato): Sitio => (sitio === 0 ? 1 : sitio === 1 ? 2 : 3);

export const estaParada = (estado: Estado): boolean =>
  estado.toca !== null && estado.fin === null && quienCorre(estado) !== 'corutina';

/* Lo que puede pasar --------------------------------------------------------------------------------------- */

const SIN_CONTESTAR: Respuestas = { ready: null, suspend: null, resume: null };

function iniciar({ cuerpo, seParaAlEmpezar, devuelve }: Configuracion): Estado {
  return {
    cuerpo,
    seParaAlEmpezar,
    devuelve,
    turnos: ['main'],
    toca: null,
    contestado: { 0: SIN_CONTESTAR, 1: SIN_CONTESTAR, 2: SIN_CONTESTAR, 3: SIN_CONTESTAR },
    llegadas: { 1: null, 2: null },
    nadieAvisa: false,
    fin: null,
  };
}

/** Todo lo que puede pasar ahora. Un dato que falta puede llegar en cualquier momento. */
function alternativas(estado: Estado): readonly Accion[] {
  const { cuerpo, fin, llegadas, toca } = estado;
  if (fin !== null) return [];
  const llegan =
    cuerpo === 'da'
      ? []
      : DATOS.filter((dato) => llegadas[dato] === null).map((dato) => ({ tipo: 'llega', dato }) as const);
  if (toca === null) return [{ tipo: 'llamar' }, ...llegan];
  if (quienCorre(estado) !== 'main') return [{ tipo: 'seguir' }, ...llegan];
  return [{ tipo: 'resume' }, { tipo: 'destroy' }, ...llegan];
}

/** Lo que pasa si nadie se mete: los datos llegan cuando ya se los espera, y se la hace seguir hasta que acaba. */
function siguiente(estado: Estado): Accion | null {
  const { cuerpo, fin, llegadas, nadieAvisa, toca } = estado;
  if (fin !== null) return null;
  if (toca === null) return { tipo: 'llamar' };
  if (quienCorre(estado) !== 'main') return { tipo: 'seguir' };
  if (toca.sitio === 3 || nadieAvisa) return { tipo: 'destroy' };
  const dato = cuerpo === 'da' ? null : datoDe(toca.sitio);
  return dato !== null && llegadas[dato] === null ? { tipo: 'llega', dato } : { tipo: 'resume' };
}

interface Paso {
  readonly estado: Estado;
  readonly lance: Lance;
}
/** El estado que sigue, con el control en manos de quien se diga. */
const pasarA = (estado: Estado, quien: Quien, cambia: Partial<Estado> = {}): Estado => ({
  ...estado,
  ...cambia,
  turnos: [...estado.turnos, quien],
});
const contestar = (
  { contestado }: Estado,
  sitio: Sitio,
  respuestas: Partial<Respuestas>,
): Estado['contestado'] => ({ ...contestado, [sitio]: { ...contestado[sitio], ...respuestas } });

/** Se para sin preguntar nada a nadie, como hace `suspend_always`. */
const pararSinMas = (estado: Estado, sitio: Sitio, lance: Lance): Paso => ({
  estado: pasarA(estado, 'main', {
    toca: { sitio, pregunta: 'resume' },
    contestado: contestar(estado, sitio, { ready: 'false', suspend: 'void' }),
  }),
  lance,
});

const loQueSuma = ({ contestado }: Estado): number =>
  DATOS.reduce((suma, dato) => suma + Number(contestado[dato].resume ?? 0), 0);

/** Lo que devuelve `await_suspend` cuando de verdad se para. */
const AL_PARARSE: Readonly<Record<Devuelve, Respuestas['suspend']>> = {
  void: 'void',
  bool: 'true',
  mango: 'otra',
};

/** Las tres preguntas de una de las esperas de `lee`. */
function esperar(estado: Estado, dato: Dato, pregunta: Pregunta): Paso {
  const { devuelve, llegadas } = estado;
  const esta = llegadas[dato] !== null;
  switch (pregunta) {
    case 'ready':
      return {
        estado: pasarA(estado, 'corutina', {
          toca: { sitio: dato, pregunta: esta ? 'resume' : 'suspend' },
          contestado: contestar(estado, dato, { ready: esta ? 'true' : 'false' }),
        }),
        lance: { tipo: 'pregunta', dato, esta },
      };
    case 'suspend':
      if (devuelve === 'bool' && esta)
        return {
          estado: pasarA(estado, 'corutina', {
            toca: { sitio: dato, pregunta: 'resume' },
            contestado: contestar(estado, dato, { suspend: 'false' }),
          }),
          lance: { tipo: 'se-queda', dato },
        };
      return {
        estado: pasarA(estado, devuelve === 'mango' ? 'otra' : 'main', {
          toca: { sitio: dato, pregunta: 'resume' },
          contestado: contestar(estado, dato, {
            suspend: AL_PARARSE[devuelve],
          }),
          nadieAvisa: esta,
        }),
        lance: { tipo: 'se-para', dato, devuelve, nadieAvisa: esta },
      };
    case 'resume': {
      const valor = esta ? VALEN.espera[dato] : 0;
      return {
        estado: pasarA(estado, 'corutina', {
          toca: { sitio: detrasDe(dato), pregunta: 'ready' },
          contestado: contestar(estado, dato, { resume: valor }),
        }),
        lance: { tipo: 'recoge', dato, valor, habiaLlegado: esta },
      };
    }
  }
}

/** Un paso de quien tenga el control, si es una corutina. */
function seguir(estado: Estado, toca: NonNullable<Estado['toca']>): Paso {
  const { cuerpo, seParaAlEmpezar } = estado;
  const { sitio, pregunta } = toca;
  if (quienCorre(estado) === 'otra')
    return { estado: pasarA(estado, 'main'), lance: { tipo: 'le-toca-a-otra' } };
  if (sitio === 3) return pararSinMas(estado, sitio, { tipo: 'acaba', cuerpo, suma: loQueSuma(estado) });
  if (sitio === 0)
    return seParaAlEmpezar
      ? pararSinMas(estado, sitio, { tipo: 'empieza', sePara: true })
      : {
          estado: pasarA(estado, 'corutina', {
            toca: { sitio: 1, pregunta: 'ready' },
            contestado: contestar(estado, sitio, { ready: 'true', resume: 'void' }),
          }),
          lance: { tipo: 'empieza', sePara: false },
        };
  return cuerpo === 'da'
    ? pararSinMas(estado, sitio, { tipo: 'da', dato: sitio })
    : esperar(estado, sitio, pregunta);
}

/** `resume`, desde `main`. Quien espera un dato lo recoge después. Las demás paradas no dan nada, y se pasa a la siguiente. */
function reanudar(estado: Estado, { sitio }: NonNullable<Estado['toca']>): Paso {
  const { cuerpo } = estado;
  if (sitio === 3)
    return { estado: pasarA(estado, 'main', { fin: 'rota' }), lance: { tipo: 'resume-de-mas' } };
  const esperaUnDato = cuerpo === 'espera' && sitio !== 0;
  return {
    estado: pasarA(estado, 'corutina', {
      nadieAvisa: false,
      ...(!esperaUnDato && {
        toca: { sitio: detrasDe(sitio), pregunta: 'ready' },
        contestado: contestar(estado, sitio, { resume: 'void' }),
      }),
    }),
    lance: { tipo: 'resume', cuerpo },
  };
}

function llegar(estado: Estado, dato: Dato): Paso {
  const { llegadas, toca, turnos } = estado;
  return {
    estado: pasarA(estado, quienCorre(estado), { llegadas: { ...llegadas, [dato]: turnos.length } }),
    lance: { tipo: 'llega', dato, laEsperan: estaParada(estado) && toca?.sitio === dato },
  };
}

/** Por qué no puede pasar eso ahora, o lo que pasa. */
function intentar(estado: Estado, accion: Accion): Paso | string {
  const { cuerpo, fin, llegadas, toca } = estado;
  const nombre = NOMBRES[cuerpo];
  if (fin === 'rota') return 'El programa ha muerto, y ya no pasa nada más.';
  if (fin !== null) return `El marco de \`${nombre}\` ya no existe.`;
  if (accion.tipo === 'llega') {
    if (cuerpo === 'da') return '`da` no espera ningún dato.';
    return llegadas[accion.dato] === null
      ? llegar(estado, accion.dato)
      : `\`${COMO_SE_LLAMA[accion.dato]}\` ya había llegado.`;
  }
  if (toca === null)
    return accion.tipo === 'llamar'
      ? {
          estado: pasarA(estado, 'corutina', { toca: { sitio: 0, pregunta: 'ready' } }),
          lance: { tipo: 'llamada', cuerpo },
        }
      : `Todavía no se ha llamado a \`${nombre}\`.`;
  if (accion.tipo === 'llamar') return `Ya se ha llamado a \`${nombre}\`.`;
  if (accion.tipo === 'seguir')
    return quienCorre(estado) === 'main'
      ? `\`${nombre}\` está parada, y no sigue hasta que alguien llame a \`resume\`.`
      : seguir(estado, toca);
  if (quienCorre(estado) !== 'main') return 'Ahora mismo `main` no tiene el control.';
  if (accion.tipo === 'resume') return reanudar(estado, toca);
  const aMedias = toca.sitio !== 3;
  return {
    estado: pasarA(estado, 'main', { fin: aMedias ? 'a-medias' : 'entera' }),
    lance: { tipo: 'destroy', aMedias },
  };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const paso = intentar(estado, accion);
  if (typeof paso === 'string') return { estado, sucesos: [{ tipo: 'no-procede', porque: paso }] };
  const cambian = todas(estado).filter((id) => haCambiado(examinar(estado, id), examinar(paso.estado, id)));
  return { estado: paso.estado, sucesos: [{ ...paso.lance, cambian }] };
}

/* Lo que se cuenta ------------------------------------------------------------------------------------------ */

function contarLaParada({ dato, devuelve, nadieAvisa }: Extract<Lance, { tipo: 'se-para' }>): string {
  const nombre = `\`${COMO_SE_LLAMA[dato]}\``;
  if (nadieAvisa)
    return `Se para, pero ${nombre} ya había llegado. Quien lo trajo no encontró a nadie apuntado, y nadie la va a hacer seguir.${devuelve === 'mango' ? ' El control pasa a `otra`.' : ''}`;
  switch (devuelve) {
    case 'void':
      return `Se para. \`await_suspend\` apunta a quién hay que avisar cuando llegue ${nombre}, y el control vuelve a \`main\`.`;
    case 'bool':
      return `Se para. \`await_suspend\` vuelve a mirar, ${nombre} sigue sin estar y devuelve \`true\`. El control vuelve a \`main\`.`;
    case 'mango':
      return 'Se para. `await_suspend` devuelve el mango de `otra`, y el control pasa a ella sin volver a `main`.';
  }
}

function contar(lance: Lance): string {
  switch (lance.tipo) {
    case 'llamada':
      return `\`main\` llama a \`${NOMBRES[lance.cuerpo]}\`. Se pide memoria para su marco, y el control pasa a ella.`;
    case 'empieza':
      return lance.sePara
        ? '`initial_suspend` devuelve `suspend_always`, y se para antes de la primera línea. El control vuelve a `main`.'
        : '`initial_suspend` devuelve `suspend_never`, y entra en el cuerpo sin pararse.';
    case 'pregunta':
      return lance.esta
        ? `\`${COMO_SE_LLAMA[lance.dato]}\` ya está. \`await_ready\` contesta que sí, y no hace falta parar.`
        : `¿Está ya \`${COMO_SE_LLAMA[lance.dato]}\`? \`await_ready\` contesta que no.`;
    case 'se-para':
      return contarLaParada(lance);
    case 'se-queda':
      return `\`await_suspend\` vuelve a mirar, y \`${COMO_SE_LLAMA[lance.dato]}\` ha llegado entre una pregunta y otra. Devuelve \`false\`, y sigue sin haberse ido.`;
    case 'recoge':
      return lance.habiaLlegado
        ? `\`await_resume\` da el ${lance.valor}, y se guarda en \`${VARIABLES[lance.dato]}\`.`
        : `\`await_resume\` da lo que hay, un 0. \`${COMO_SE_LLAMA[lance.dato]}\` no ha llegado, y nadie lo comprueba.`;
    case 'da':
      return `\`co_yield\` deja el ${VALEN.da[lance.dato]} en la promesa y se para. \`main\` ya lo puede leer.`;
    case 'acaba':
      return `${lance.cuerpo === 'da' ? 'Se acaba el cuerpo' : `\`co_return\` deja la suma, ${lance.suma}, en la promesa`}. Se para por última vez, con el marco todavía en memoria.`;
    case 'le-toca-a-otra':
      return '`otra` hace un poco de lo suyo y se para. El control vuelve a `main`.';
    case 'resume':
      return `\`main\` llama a \`resume\`, y \`${NOMBRES[lance.cuerpo]}\` sigue por donde iba.`;
    case 'resume-de-mas':
      return 'Ya había acabado, y llamar ahora a `resume` no está definido. Con GCC y con Clang se salta a la dirección 0, y el programa muere.';
    case 'llega':
      return `Llega \`${COMO_SE_LLAMA[lance.dato]}\`, un ${VALEN.espera[lance.dato]}${lance.laEsperan ? '. Hay alguien apuntado, y toca llamar a `resume`' : ', y ahora mismo nadie está parado esperándolo'}.`;
    case 'destroy':
      return lance.aMedias
        ? '`destroy` destruye lo que había en el marco y devuelve su memoria. Lo que quedaba del cuerpo no se ejecuta.'
        : '`destroy` destruye la promesa y devuelve la memoria del marco.';
  }
}

const narrar = (suceso: Suceso): Narracion =>
  suceso.tipo === 'no-procede' ? { texto: suceso.porque } : { texto: contar(suceso), piezas: suceso.cambian };

function describir(accion: Accion, estado: Estado): string {
  const nombre = `\`${NOMBRES[estado.cuerpo]}\``;
  switch (accion.tipo) {
    case 'llamar':
      return `\`main\` llama a ${nombre}`;
    case 'seguir':
      return quienCorre(estado) === 'otra' ? 'Sigue `otra`' : `Sigue ${nombre}`;
    case 'resume':
    case 'destroy':
      return `\`main\` llama a \`${accion.tipo}\``;
    case 'llega':
      return `Llega \`${COMO_SE_LLAMA[accion.dato]}\``;
  }
}

/* Lo que se examina ------------------------------------------------------------------------------------------ */

export const idDeSitio = (sitio: Sitio): IdPieza => `sitio-${sitio}`;
export const idDePregunta = (sitio: Sitio, pregunta: Pregunta): IdPieza => `${idDeSitio(sitio)}/${pregunta}`;
export const idDeDato = (dato: Dato): IdPieza => `dato-${dato}`;

const deArriba = ({ cuerpo }: Pick<Estado, 'cuerpo'>): readonly IdPieza[] => [
  'main',
  'corutina',
  ...(cuerpo === 'espera' ? ['otra'] : []),
  ...SITIOS.map(idDeSitio),
];
const todas = (estado: Estado): readonly IdPieza[] => [
  ...deArriba(estado),
  ...SITIOS.flatMap((sitio) => PREGUNTAS.map((pregunta) => idDePregunta(sitio, pregunta))),
  ...DATOS.map(idDeDato),
];

/** «al empezar», «en `primero`», «en `co_yield 10`», «al acabar». */
function donde({ cuerpo }: Pick<Estado, 'cuerpo'>, sitio: Sitio): string {
  const dato = datoDe(sitio);
  if (dato === null) return sitio === 0 ? 'al empezar' : 'al acabar';
  return cuerpo === 'da' ? `en \`co_yield ${VALEN.da[dato]}\`` : `en \`${COMO_SE_LLAMA[dato]}\``;
}

function comoEsta(estado: Estado): string {
  const { fin, toca } = estado;
  if (toca === null) return 'Todavía no se la ha llamado, y no hay marco.';
  if (fin === 'rota') return 'Se la ha hecho seguir después de acabar, y el programa ha muerto.';
  if (fin !== null) return 'Se ha destruido, y su memoria está devuelta.';
  return estaParada(estado)
    ? `Está parada ${donde(estado, toca.sitio)}. Lo que recuerda sigue en su marco.`
    : 'Ahora tiene el control. Lo que tiene que recordar está en su marco.';
}

const PREGUNTAN: Readonly<Record<Pregunta, string>> = {
  ready: '¿Está ya? Si dice que sí, no hace falta parar.',
  suspend: 'Ya está parada. ¿Qué hay que hacer ahora?',
  resume: 'Ya sigue. ¿Qué valor tiene la espera?',
};
const contestadoEn = ({ contestado }: Estado, sitio: Sitio, pregunta: Pregunta): string | null => {
  const respuesta = contestado[sitio][pregunta];
  return respuesta === null ? null : String(respuesta);
};

const veces = (cuantas: number): string => (cuantas === 1 ? 'una vez' : `${cuantas} veces`);

function examinarQuien(estado: Estado, quien: Quien): PiezaViva {
  const corre = quienCorre(estado) === quien;
  const base = { id: quien, padre: null, partes: [] };
  switch (quien) {
    case 'main':
      return {
        ...base,
        nombre: '`main`',
        valor: `ha llamado ${veces(resumesDe(estado))} a \`resume\``,
        explicacion: `Quien ha llamado a la corutina. ${estado.fin === 'rota' ? 'El programa ha muerto.' : corre ? 'Ahora tiene el control.' : 'Ahora espera a que vuelva el control.'}`,
        relaciones: [{ tipo: 'controla', hacia: 'corutina', explicacion: 'Con `resume` y con `destroy`.' }],
      };
    case 'corutina':
      return {
        ...base,
        nombre: `\`${NOMBRES[estado.cuerpo]}\``,
        valor: `se ha parado ${veces(paradasDe(estado))}`,
        explicacion: comoEsta(estado),
        termino: 'corutina',
        relaciones: [],
      };
    case 'otra':
      return {
        ...base,
        nombre: '`otra`',
        valor: corre ? 'corriendo' : 'parada',
        explicacion:
          'Otra corutina, que hace un poco de lo suyo cada vez que le toca. Solo corre si `await_suspend` devuelve su mango.',
        termino: 'transferencia-simetrica',
        relaciones: [],
      };
  }
}

function examinarSitio(estado: Estado, sitio: Sitio): PiezaViva {
  const { cuerpo, contestado, fin, toca } = estado;
  const dato = datoDe(sitio);
  const aqui = toca?.sitio === sitio && fin === null;
  return {
    id: idDeSitio(sitio),
    padre: null,
    nombre:
      dato === null
        ? sitio === 0
          ? 'El principio'
          : 'El final'
        : cuerpo === 'da'
          ? `\`co_yield ${VALEN.da[dato]}\``
          : `La espera de \`${COMO_SE_LLAMA[dato]}\``,
    valor: aqui
      ? estaParada(estado)
        ? 'parada aquí'
        : 'va por aquí'
      : contestado[sitio].ready === null
        ? 'sin llegar'
        : 'pasado',
    explicacion:
      dato === null
        ? `Aquí no hay ningún \`co_await\` escrito. Lo pone el compilador, con lo que devuelva \`${sitio === 0 ? 'initial' : 'final'}_suspend\`.`
        : cuerpo === 'da'
          ? 'Un `co_yield` es un `co_await` con lo que devuelva `yield_value`, y aquí siempre se para.'
          : 'Un `co_await`, con sus tres preguntas.',
    termino: 'punto-de-suspension',
    partes: [
      ...PREGUNTAS.map((pregunta) => idDePregunta(sitio, pregunta)),
      ...(dato === null ? [] : [idDeDato(dato)]),
    ],
    relaciones: [],
  };
}

const examinarPregunta = (estado: Estado, sitio: Sitio, pregunta: Pregunta): PiezaViva => ({
  id: idDePregunta(sitio, pregunta),
  padre: idDeSitio(sitio),
  nombre: `\`await_${pregunta}\` ${donde(estado, sitio)}`,
  valor: contestadoEn(estado, sitio, pregunta) ?? 'sin preguntar',
  explicacion: PREGUNTAN[pregunta],
  termino: 'esperable',
  partes: [],
  relaciones: [],
});

function examinarDato({ cuerpo, contestado, llegadas }: Estado, dato: Dato): PiezaViva {
  const base = { id: idDeDato(dato), padre: idDeSitio(dato), partes: [] };
  const vale = VALEN[cuerpo][dato];
  if (cuerpo === 'da')
    return {
      ...base,
      nombre: `El ${vale}`,
      valor: contestado[dato].ready === null ? 'por dar' : 'dado',
      explicacion: 'Se queda en la promesa hasta el siguiente, y de ahí lo lee `main`.',
      termino: 'tipo-promesa',
      relaciones: [],
    };
  return {
    ...base,
    nombre: `\`${COMO_SE_LLAMA[dato]}\``,
    valor: llegadas[dato] === null ? 'por llegar' : `ha llegado, un ${vale}`,
    explicacion: 'Llega de fuera cuando quiere, haya alguien esperándolo o no.',
    relaciones: [
      { tipo: 'alimenta', hacia: idDePregunta(dato, 'resume'), explicacion: 'Es el valor de la espera.' },
    ],
  };
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'main' || id === 'corutina') return examinarQuien(estado, id);
  if (id === 'otra') return estado.cuerpo === 'espera' ? examinarQuien(estado, id) : null;
  const dato = DATOS.find((uno) => idDeDato(uno) === id);
  if (dato !== undefined) return examinarDato(estado, dato);
  for (const sitio of SITIOS) {
    if (idDeSitio(sitio) === id) return examinarSitio(estado, sitio);
    const pregunta = PREGUNTAS.find((una) => idDePregunta(sitio, una) === id);
    if (pregunta !== undefined) return examinarPregunta(estado, sitio, pregunta);
  }
  return null;
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-estados-de-una-corutina',
  iniciar,
  reducir,
  siguiente,
  alternativas,
  describir,
  narrar,
  piezas: deArriba,
  examinar,
  invariantes: [
    {
      nombre: 'cada parada, menos la de ahora, se ha acabado con un `resume`',
      seCumple: (estado) =>
        paradasDe(estado) ===
        resumesDe(estado) + (estado.toca !== null && quienCorre(estado) !== 'corutina' ? 1 : 0),
    },
    {
      nombre: 'si `await_ready` contesta que sí, no se llama a `await_suspend`',
      seCumple: ({ contestado }) =>
        SITIOS.every((sitio) => contestado[sitio].ready !== 'true' || contestado[sitio].suspend === null),
    },
    {
      nombre: 'nadie corre en el sitio de otra sin que le hayan dado su mango',
      seCumple: ({ devuelve, turnos }) => devuelve === 'mango' || !turnos.includes('otra'),
    },
  ],
};
