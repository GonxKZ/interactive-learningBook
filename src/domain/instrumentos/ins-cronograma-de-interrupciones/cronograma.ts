/**
 * Un procesador, un programa principal y varias fuentes de interrupción con prioridad.
 *
 * El tiempo va en unidades enteras. Un paso llega hasta lo siguiente que ocurre: una petición, el final
 * de un manejador, el final de un apilado o una orden que cierra o abre las interrupciones.
 */

/** Lo que cuesta guardar las ocho palabras, sacarlas y pasar de un manejador a otro sin hacer ninguna de las dos. */
export const APILAR = 4;
export const DESAPILAR = 4;
export const ENCADENAR = 2;
const CUESTA = { apila: APILAR, desapila: DESAPILAR, encadena: ENCADENAR } as const;

export interface Fuente {
  readonly nombre: string;
  /** Un número menor es más urgente, como en el NVIC. */
  readonly prioridad: number;
  /** Cuándo pide paso por primera vez. */
  readonly primera: number;
  /** Cada cuánto vuelve a pedirlo; `null` si solo lo pide una vez. */
  readonly cada: number | null;
  /** Lo que dura su manejador. */
  readonly dura: number;
}

/** Un trozo del programa principal que se ejecuta con las interrupciones cerradas. */
export interface Seccion {
  /** Cuánto ha avanzado el programa cuando las cierra. */
  readonly desde: number;
  readonly dura: number;
}

export interface Configuracion {
  readonly fuentes: readonly Fuente[];
  readonly seccion: Seccion | null;
  /** Si el procesador encadena manejadores y deja que una petición más urgente aproveche un apilado ajeno. */
  readonly ahorra: boolean;
}

export interface Peticion {
  readonly desde: number;
  /** Cuándo empezó su manejador; `null` si no ha empezado. */
  readonly entra: number | null;
  /** Llegó con la anterior sin atender. */
  readonly perdida: boolean;
}

export interface FuenteViva extends Fuente {
  /** Desde cuándo tiene una petición sin atender; `null` si no tiene ninguna. */
  readonly pendienteDesde: number | null;
  readonly proxima: number | null;
  readonly atendidas: number;
  /** Peticiones que llegaron cuando la anterior seguía sin atender. */
  readonly perdidas: number;
  /** Lo más que ha pasado entre una petición suya y el principio del manejador. */
  readonly peorEspera: number;
  /** Todas las que ha hecho, también las perdidas. En el chip no queda esta lista: es para dibujarla. */
  readonly peticiones: readonly Peticion[];
}

/** Un manejador empezado y sin terminar. */
export interface Activa {
  readonly fuente: number;
  readonly queda: number;
}

export type Fase =
  | { readonly tipo: 'corre' }
  | {
      readonly tipo: 'apila' | 'encadena';
      readonly hasta: number;
      /** Para quién se empezó, aunque al final entre otra. */
      readonly para: number;
    }
  | { readonly tipo: 'desapila'; readonly hasta: number };

export interface Tramo {
  /** El número de la fuente cuyo manejador corre, o `null` si es el programa o nadie. */
  readonly fuente: number | null;
  readonly hace: 'programa' | 'cerrado' | 'manejador' | 'apila' | 'encadena' | 'desapila';
  readonly desde: number;
  readonly hasta: number;
}

export interface Estado {
  readonly fuentes: readonly FuenteViva[];
  readonly seccion: Seccion | null;
  readonly ahorra: boolean;
  readonly ahora: number;
  /** Cuánto lleva ejecutado el programa principal. */
  readonly avance: number;
  /** Los manejadores sin terminar, del primero que entró al que corre. */
  readonly activas: readonly Activa[];
  readonly fase: Fase;
  readonly apilados: number;
  readonly diario: readonly Tramo[];
}

export type Accion = { readonly tipo: 'seguir' } | { readonly tipo: 'pedir'; readonly fuente: number };

export interface Quien {
  readonly fuente: number;
  readonly nombre: string;
}

/** Por qué no entra una petición que acaba de llegar. */
export type PorQueEspera =
  | 'cerrado'
  /** Corre algo tan urgente como ella, o más. */
  | 'menos-urgente'
  /** El procesador se acaba de poner con otra que va delante. */
  | 'otra-antes'
  /** Es su propio manejador el que está sin terminar. */
  | 'ya-corre'
  | 'ocupado';

export type Suceso =
  | { readonly tipo: 'pide' | 'se-pierde'; readonly quien: Quien; readonly ahora: number }
  | {
      readonly tipo: 'espera';
      readonly quien: Quien;
      readonly porque: PorQueEspera;
    }
  | { readonly tipo: 'apila'; readonly quien: Quien; readonly deja: Quien | null }
  | {
      readonly tipo: 'empieza';
      readonly quien: Quien;
      readonly espera: number;
      /** La que iba a entrar y se ha quedado esperando, porque esta es más urgente. */
      readonly adelantaA: Quien | null;
      /** Si lo que se estaba haciendo para la otra era apilar o encadenar. */
      readonly durante: 'apila' | 'encadena';
    }
  | { readonly tipo: 'encadena'; readonly quien: Quien; readonly acaba: Quien }
  | { readonly tipo: 'desapila'; readonly acaba: Quien }
  | { readonly tipo: 'vuelve'; readonly a: Quien | null }
  | { readonly tipo: 'cierra' | 'abre' }
  | { readonly tipo: 'no-existe' | 'nada-que-hacer' };

export interface Paso {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

const entero = (valor: number, minimo: number): number =>
  Number.isFinite(valor) ? Math.max(minimo, Math.trunc(valor)) : minimo;

export const iniciar = ({ fuentes, seccion, ahorra }: Configuracion): Estado => ({
  fuentes: fuentes.map(({ nombre, prioridad, primera, cada, dura }): FuenteViva => ({
    nombre,
    prioridad: entero(prioridad, 0),
    primera: entero(primera, 1),
    cada: cada === null ? null : entero(cada, 1),
    dura: entero(dura, 1),
    pendienteDesde: null,
    proxima: entero(primera, 1),
    atendidas: 0,
    perdidas: 0,
    peorEspera: 0,
    peticiones: [],
  })),
  seccion: seccion === null ? null : { desde: entero(seccion.desde, 1), dura: entero(seccion.dura, 1) },
  ahorra,
  ahora: 0,
  avance: 0,
  activas: [],
  fase: { tipo: 'corre' },
  apilados: 0,
  diario: [],
});

const CORRE: Fase = { tipo: 'corre' };

export const quien = ({ fuentes }: Estado, fuente: number): Quien => ({
  fuente,
  nombre: fuentes[fuente]?.nombre ?? '',
});

/** Si el programa principal está en el trozo en el que ha cerrado las interrupciones. */
export const cerradas = ({ seccion, avance, activas, fase }: Estado): boolean =>
  seccion !== null &&
  activas.length === 0 &&
  fase.tipo === 'corre' &&
  avance >= seccion.desde &&
  avance < seccion.desde + seccion.dura;

const prioridadDe = ({ fuentes }: Estado, fuente: number): number =>
  fuentes[fuente]?.prioridad ?? Number.POSITIVE_INFINITY;

/** La más urgente de las que esperan y pueden interrumpir a lo que hay debajo. A igual prioridad, la primera. */
export function laQueToca(estado: Estado): number | null {
  const debajo = estado.activas.at(-1);
  const limite = debajo === undefined ? Number.POSITIVE_INFINITY : prioridadDe(estado, debajo.fuente);
  let mejor: number | null = null;
  estado.fuentes.forEach(({ pendienteDesde, prioridad }, i) => {
    if (pendienteDesde === null || prioridad >= limite) return;
    if (mejor === null || prioridad < prioridadDe(estado, mejor)) mejor = i;
  });
  return mejor;
}

/** El próximo momento en que puede cambiar algo; `null` si ya no va a cambiar nada. */
export function proximo(estado: Estado): number | null {
  const { fuentes, fase, ahora, activas, seccion, avance } = estado;
  const momentos = fuentes.flatMap(({ proxima }) => (proxima === null ? [] : [proxima]));
  const corre = activas.at(-1);
  if (fase.tipo !== 'corre') momentos.push(fase.hasta);
  else if (corre !== undefined) momentos.push(ahora + corre.queda);
  else if (seccion !== null) {
    const fronteras = [seccion.desde, seccion.desde + seccion.dura].filter((punto) => punto > avance);
    momentos.push(...fronteras.map((punto) => ahora + punto - avance));
  }
  return momentos.length === 0 ? null : Math.min(...momentos);
}

const loQueHace = (estado: Estado): Pick<Tramo, 'fuente' | 'hace'> => {
  if (estado.fase.tipo !== 'corre') return { fuente: null, hace: estado.fase.tipo };
  const corre = estado.activas.at(-1);
  if (corre !== undefined) return { fuente: corre.fuente, hace: 'manejador' };
  return { fuente: null, hace: cerradas(estado) ? 'cerrado' : 'programa' };
};

/** Pasa el tiempo, y se lo apunta quien tenía el procesador. */
function correr(estado: Estado, hasta: number): Estado {
  const { ahora: desde, activas, fase, diario } = estado;
  if (hasta === desde) return estado;
  const pasa = hasta - desde;
  const hecho = loQueHace(estado);
  const anterior = diario.at(-1);
  // Dos apilados seguidos son dos tramos, así que en una fase cuenta también cuándo empezó.
  const empezo = fase.tipo === 'corre' ? anterior?.desde : fase.hasta - CUESTA[fase.tipo];
  const sigue =
    anterior?.hace === hecho.hace && anterior.fuente === hecho.fuente && anterior.desde === empezo;
  const tramo: Tramo = { ...hecho, desde: sigue ? anterior.desde : desde, hasta };
  const corre = activas.at(-1);
  return {
    ...estado,
    ahora: hasta,
    avance: fase.tipo === 'corre' && corre === undefined ? estado.avance + pasa : estado.avance,
    activas:
      fase.tipo === 'corre' && corre !== undefined
        ? [...activas.slice(0, -1), { ...corre, queda: corre.queda - pasa }]
        : activas,
    diario: [...(sigue ? diario.slice(0, -1) : diario), tramo],
  };
}

/** Una petición enciende un bit. Si ya estaba encendido, no queda rastro de que haya habido dos. */
function pedir(estado: Estado, fuente: number, viva: FuenteViva): Paso {
  const { ahora } = estado;
  const seguia = viva.pendienteDesde !== null;
  return {
    estado: {
      ...estado,
      fuentes: estado.fuentes.with(fuente, {
        ...viva,
        pendienteDesde: viva.pendienteDesde ?? ahora,
        perdidas: viva.perdidas + (seguia ? 1 : 0),
        peticiones: [...viva.peticiones, { desde: ahora, entra: null, perdida: seguia }],
      }),
    },
    sucesos: [{ tipo: seguia ? 'se-pierde' : 'pide', quien: quien(estado, fuente), ahora }],
  };
}

function lleganPeticiones(estado: Estado): Paso {
  return estado.fuentes.reduce<Paso>(
    (paso, { proxima }, i) => {
      const viva = paso.estado.fuentes[i];
      if (viva === undefined || proxima !== estado.ahora) return paso;
      const siguiente = viva.cada === null ? null : proxima + viva.cada;
      const { estado: tras, sucesos } = pedir(paso.estado, i, { ...viva, proxima: siguiente });
      return { estado: tras, sucesos: [...paso.sucesos, ...sucesos] };
    },
    { estado, sucesos: [] },
  );
}

const conFase = (estado: Estado, fase: Fase): Estado => ({ ...estado, fase });

function empezar(estado: Estado, fuente: number, fase: Exclude<Fase, { tipo: 'corre' | 'desapila' }>): Paso {
  const viva = estado.fuentes[fuente];
  if (viva === undefined) return { estado, sucesos: [] };
  const espera = estado.ahora - (viva.pendienteDesde ?? estado.ahora);
  return {
    estado: {
      ...estado,
      fase: CORRE,
      activas: [...estado.activas, { fuente, queda: viva.dura }],
      fuentes: estado.fuentes.with(fuente, {
        ...viva,
        pendienteDesde: null,
        atendidas: viva.atendidas + 1,
        peorEspera: Math.max(viva.peorEspera, espera),
        peticiones: viva.peticiones.map((peticion) =>
          peticion.entra === null && !peticion.perdida ? { ...peticion, entra: estado.ahora } : peticion,
        ),
      }),
    },
    sucesos: [
      {
        tipo: 'empieza',
        quien: quien(estado, fuente),
        espera,
        adelantaA: fuente === fase.para ? null : quien(estado, fase.para),
        durante: fase.tipo,
      },
    ],
  };
}

/** Se ha acabado de apilar, de desapilar o de encadenar. */
function acabarLaFase(estado: Estado): Paso {
  const { fase, ahora, ahorra, activas } = estado;
  if (fase.tipo === 'corre' || fase.hasta > ahora) return { estado, sucesos: [] };
  if (fase.tipo === 'desapila') {
    const debajo = activas.at(-1);
    return {
      estado: conFase(estado, CORRE),
      sucesos: [{ tipo: 'vuelve', a: debajo === undefined ? null : quien(estado, debajo.fuente) }],
    };
  }
  // Con la misma prioridad no se adelanta a quien ya se estaba atendiendo.
  const mejor = ahorra ? laQueToca(estado) : null;
  const adelanta = mejor !== null && prioridadDe(estado, mejor) < prioridadDe(estado, fase.para);
  return empezar(estado, adelanta ? mejor : fase.para, fase);
}

/** El manejador ha terminado. Si hay otro esperando que pueda entrar, se encadena. */
function acabarElManejador(estado: Estado): Paso {
  const corre = estado.activas.at(-1);
  if (estado.fase.tipo !== 'corre' || corre?.queda !== 0) return { estado, sucesos: [] };
  const sin = { ...estado, activas: estado.activas.slice(0, -1) };
  const acaba = quien(estado, corre.fuente);
  const para = estado.ahorra ? laQueToca(sin) : null;
  return para === null
    ? {
        estado: conFase(sin, { tipo: 'desapila', hasta: estado.ahora + DESAPILAR }),
        sucesos: [{ tipo: 'desapila', acaba }],
      }
    : {
        estado: conFase(sin, { tipo: 'encadena', hasta: estado.ahora + ENCADENAR, para }),
        sucesos: [{ tipo: 'encadena', quien: quien(estado, para), acaba }],
      };
}

/** Si alguna petición puede entrar ya, el procesador deja lo que hace y empieza a apilar. */
function atender(estado: Estado): Paso {
  const para = laQueToca(estado);
  if (estado.fase.tipo !== 'corre' || cerradas(estado) || para === null) return { estado, sucesos: [] };
  const debajo = estado.activas.at(-1);
  return {
    estado: {
      ...conFase(estado, { tipo: 'apila', hasta: estado.ahora + APILAR, para }),
      apilados: estado.apilados + 1,
    },
    sucesos: [
      {
        tipo: 'apila',
        quien: quien(estado, para),
        deja: debajo === undefined ? null : quien(estado, debajo.fuente),
      },
    ],
  };
}

const enCadena = (inicial: Paso, pasos: readonly ((estado: Estado) => Paso)[]): Paso =>
  pasos.reduce<Paso>(({ estado, sucesos }, dar) => {
    const paso = dar(estado);
    return { estado: paso.estado, sucesos: [...sucesos, ...paso.sucesos] };
  }, inicial);

function porQueEspera(estado: Estado, fuente: number, acabaDeElegir: boolean): PorQueEspera {
  if (estado.activas.some((activa) => activa.fuente === fuente)) return 'ya-corre';
  if (acabaDeElegir) return 'otra-antes';
  if (estado.fase.tipo !== 'corre') return 'ocupado';
  return estado.activas.length === 0 ? 'cerrado' : 'menos-urgente';
}

/** Lo que ocurre en un instante, una vez que ha pasado el tiempo hasta él. */
function resolver(antes: Estado, llegadas: Paso): Paso {
  const estabanCerradas = cerradas(antes);
  const { estado, sucesos: todos } = enCadena(llegadas, [acabarLaFase, acabarElManejador, atender]);
  // Si nada más desapilar hay que volver a apilar, lo que estaba a medias no ha llegado a seguir.
  const vuelveAParar = todos.some(({ tipo }) => tipo === 'apila');
  const sucesos = todos.filter(({ tipo }) => tipo !== 'vuelve' || !vuelveAParar);
  const nuevas = llegadas.sucesos.flatMap((suceso) => (suceso.tipo === 'pide' ? [suceso.quien] : []));
  const atendida = estado.fase.tipo === 'apila' || estado.fase.tipo === 'encadena' ? estado.fase.para : null;
  const esperan = nuevas
    .filter(({ fuente }) => fuente !== atendida && estado.fuentes[fuente]?.pendienteDesde !== null)
    .map((este): Suceso => ({
      tipo: 'espera',
      quien: este,
      porque: porQueEspera(
        estado,
        este.fuente,
        sucesos.some(({ tipo }) => tipo === 'apila' || tipo === 'encadena'),
      ),
    }));
  const estanCerradas = cerradas(estado);
  const cambio: readonly Suceso[] =
    estabanCerradas === estanCerradas ? [] : [{ tipo: estanCerradas ? 'cierra' : 'abre' }];
  return { estado, sucesos: [...cambio, ...sucesos, ...esperan] };
}

export function reducir(estado: Estado, accion: Accion): Paso {
  if (accion.tipo === 'pedir') {
    const viva = estado.fuentes[accion.fuente];
    if (viva === undefined) return { estado, sucesos: [{ tipo: 'no-existe' }] };
    return resolver(estado, pedir(estado, accion.fuente, viva));
  }
  const hasta = proximo(estado);
  if (hasta === null) return { estado, sucesos: [{ tipo: 'nada-que-hacer' }] };
  return resolver(estado, lleganPeticiones(correr(estado, hasta)));
}

export const siguiente = (estado: Estado): Accion | null =>
  proximo(estado) === null ? null : { tipo: 'seguir' };
