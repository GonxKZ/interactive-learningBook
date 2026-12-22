/**
 * Una petición de principio a fin, mensaje a mensaje.
 *
 * `empezar` hace lo que puede el núcleo por sí solo y deja puesto el primer mensaje. `entregar` lleva cada
 * mensaje a su sitio y deja puestos los que provoca. Así un paso es lo que tarda un mensaje en llegar, y se
 * ve cuántos hacen falta. Qué hace cada caché lo dice `tabla.ts`; lo que hacen la memoria y el directorio
 * sale de las tablas 7.12, 7.15 y 8.4 del libro de Nagarajan y otros (2020).
 */
import { filaDe, responde, sePuedeLeer } from './tabla.ts';
import type { CasillaPropia, Columna, Destino, EstadoDeCopia, Peticion } from './tabla.ts';
import { BYTES_POR_LINEA } from './tipos.ts';
import type {
  Configuracion,
  Copia,
  Dato,
  LineaDeMemoria,
  Lugar,
  Mensaje,
  Motivo,
  Operacion,
  Sistema,
  Transaccion,
  Variable,
} from './tipos.ts';

/** Cada cosa que pasa en un paso, para poder contarla. */
export type Efecto =
  /** Le basta con lo que tiene. */
  | {
      readonly tipo: 'usa';
      readonly nucleo: number;
      readonly operacion: Operacion;
      readonly estaba: EstadoDeCopia;
      readonly queda: EstadoDeCopia;
      readonly dato: Dato | null;
    }
  | {
      readonly tipo: 'pide';
      readonly transaccion: Transaccion;
      readonly estaba: EstadoDeCopia;
      readonly mensaje: Mensaje;
      /** La copia caducada que tenía, si le quedaba una. */
      readonly caducada: Dato | null;
    }
  /** Una caché cambia su copia o la manda porque otro núcleo la quiere. */
  | {
      readonly tipo: 'cede';
      readonly nucleo: number;
      readonly estaba: EstadoDeCopia;
      readonly queda: EstadoDeCopia;
      readonly manda: readonly Destino[];
      readonly acusa: boolean;
    }
  | { readonly tipo: 'contesta-la-memoria'; readonly exclusiva: boolean; readonly yaLaTiene: boolean }
  | {
      readonly tipo: 'mira-el-directorio';
      readonly pide: Peticion;
      readonly nucleo: number;
      readonly antes: LineaDeMemoria;
      readonly avisa: readonly number[];
    }
  | { readonly tipo: 'guarda-la-memoria'; readonly cambia: boolean }
  | { readonly tipo: 'apunta-la-salida'; readonly apunte: LineaDeMemoria }
  | { readonly tipo: 'espera-acuses'; readonly cuantos: number }
  | { readonly tipo: 'recibe-acuses'; readonly cuantos: number }
  | {
      readonly tipo: 'acaba';
      readonly transaccion: Transaccion;
      readonly queda: EstadoDeCopia;
      readonly dato: Dato | null;
    };

/** Una casilla de la tabla que se ha consultado. */
export interface Consulta {
  readonly estado: EstadoDeCopia;
  readonly columna: Columna;
}

export interface Paso {
  readonly sistema: Sistema;
  readonly efectos: readonly Efecto[];
  readonly consultas: readonly Consulta[];
}

const SIN_COPIA: Copia = { estado: 'I', datos: null };
const SIN_ESCRIBIR: Dato = { valor: 0, version: 0 };

export const lineaDe = ({ byte }: Variable): number => Math.floor(byte / BYTES_POR_LINEA);

/** Las variables que hay en una línea, por su sitio en la lista y en el orden de sus bytes. */
export function variablesDeLaLinea(variables: readonly Variable[], linea: number): readonly number[] {
  return variables
    .map((variable, indice) => ({ variable, indice }))
    .filter(({ variable }) => lineaDe(variable) === linea)
    .sort((a, b) => a.variable.byte - b.variable.byte)
    .map(({ indice }) => indice);
}

export function crearSistema({ variables, programas }: Configuracion): Sistema {
  const lineas = Math.max(...variables.map(lineaDe)) + 1;
  const cadaLinea = <Cosa>(hacer: (linea: number) => Cosa): readonly Cosa[] =>
    Array.from({ length: lineas }, (_vacio, linea) => hacer(linea));
  return {
    copias: programas.map(() => cadaLinea(() => SIN_COPIA)),
    memoria: cadaLinea((linea) => ({
      apunte: 'nadie',
      dueno: null,
      lectores: [],
      datos: variablesDeLaLinea(variables, linea).map(() => SIN_ESCRIBIR),
    })),
    vigente: variables.map(() => SIN_ESCRIBIR),
    mensajes: [],
    enCurso: null,
    cuentas: {
      peticiones: 0,
      mensajes: 0,
      busquedas: 0,
      entreCaches: 0,
      deLaMemoria: 0,
      aLaMemoria: 0,
      invalidadas: 0,
      calladas: 0,
      verdaderas: 0,
      falsas: 0,
    },
  };
}

export const copiaDe = ({ copias }: Sistema, nucleo: number, linea: number): Copia =>
  copias[nucleo]?.[linea] ?? SIN_COPIA;

const LINEA_SIN_NADIE: LineaDeMemoria = { apunte: 'nadie', dueno: null, lectores: [], datos: [] };
export const enMemoria = ({ memoria }: Sistema, linea: number): LineaDeMemoria =>
  memoria[linea] ?? LINEA_SIN_NADIE;

const contar = (sistema: Sistema, cambios: Partial<Sistema['cuentas']>): Sistema => {
  const { cuentas } = sistema;
  return {
    ...sistema,
    cuentas: {
      peticiones: cuentas.peticiones + (cambios.peticiones ?? 0),
      mensajes: cuentas.mensajes + (cambios.mensajes ?? 0),
      busquedas: cuentas.busquedas + (cambios.busquedas ?? 0),
      entreCaches: cuentas.entreCaches + (cambios.entreCaches ?? 0),
      deLaMemoria: cuentas.deLaMemoria + (cambios.deLaMemoria ?? 0),
      aLaMemoria: cuentas.aLaMemoria + (cambios.aLaMemoria ?? 0),
      invalidadas: cuentas.invalidadas + (cambios.invalidadas ?? 0),
      calladas: cuentas.calladas + (cambios.calladas ?? 0),
      verdaderas: cuentas.verdaderas + (cambios.verdaderas ?? 0),
      falsas: cuentas.falsas + (cambios.falsas ?? 0),
    },
  };
};

const ponerCopia = (sistema: Sistema, nucleo: number, linea: number, copia: Copia): Sistema => ({
  ...sistema,
  copias: sistema.copias.map((suyas, otro) =>
    otro === nucleo ? suyas.map((antes, donde) => (donde === linea ? copia : antes)) : suyas,
  ),
});

const ponerEnMemoria = (sistema: Sistema, linea: number, cambios: Partial<LineaDeMemoria>): Sistema => ({
  ...sistema,
  memoria: sistema.memoria.map((antes, donde) => (donde === linea ? { ...antes, ...cambios } : antes)),
});

type SinNumero = Omit<Mensaje, 'numero' | 'datos' | 'acuses' | 'exclusiva'> &
  Partial<Pick<Mensaje, 'datos' | 'acuses' | 'exclusiva'>>;

/** Pone un mensaje de camino y lo cuenta. */
function emitir(sistema: Sistema, borrador: SinNumero): Sistema {
  const mensaje: Mensaje = {
    datos: null,
    acuses: 0,
    exclusiva: false,
    ...borrador,
    numero: sistema.cuentas.mensajes + 1,
  };
  const { clase, de, para } = mensaje;
  const lleva = clase === 'Datos' && para.some((lugar) => lugar !== 'memoria');
  return contar(
    { ...sistema, mensajes: [...sistema.mensajes, mensaje] },
    {
      mensajes: 1,
      peticiones: clase === 'GetS' || clase === 'GetM' ? 1 : 0,
      entreCaches: lleva && de !== 'memoria' ? 1 : 0,
      deLaMemoria: lleva && de === 'memoria' ? 1 : 0,
    },
  );
}

const ultimo = ({ mensajes }: Sistema): readonly Mensaje[] => mensajes.slice(-1);

// ---------------------------------------------------------------------------------------------------
// El núcleo quiere algo

const columnaDe = ({ tipo }: Operacion): 'leer' | 'escribir' | 'echar' =>
  tipo === 'sumar' ? 'escribir' : tipo;

function motivoDe(
  { variables }: Configuracion,
  { vigente }: Sistema,
  { estado, datos }: Copia,
  { tipo, variable }: Operacion,
  linea: number,
): Motivo {
  if (tipo === 'echar') return 'sitio';
  if (estado !== 'I') return 'permiso';
  if (datos === null) return 'sin-copia';
  const suyo = datos[variablesDeLaLinea(variables, linea).indexOf(variable)];
  return suyo?.version === vigente[variable]?.version ? 'falsa' : 'verdadera';
}

/** El núcleo hace su operación sobre una copia que ya puede usar, y la copia queda en su estado nuevo. */
function usar(
  { variables }: Configuracion,
  sistema: Sistema,
  { nucleo, operacion, linea }: Pick<Transaccion, 'nucleo' | 'operacion' | 'linea'>,
  queda: EstadoDeCopia,
  datos: readonly Dato[],
): { readonly sistema: Sistema; readonly dato: Dato | null } {
  const { tipo, variable } = operacion;
  const sitio = variablesDeLaLinea(variables, linea).indexOf(variable);
  const antes = datos[sitio] ?? SIN_ESCRIBIR;
  if (tipo === 'leer')
    return { sistema: ponerCopia(sistema, nucleo, linea, { estado: queda, datos }), dato: antes };
  if (tipo === 'echar') return { sistema, dato: null };
  const dato: Dato = {
    valor: tipo === 'sumar' ? antes.valor + 1 : operacion.valor,
    version: (sistema.vigente[variable]?.version ?? 0) + 1,
  };
  const escrita = ponerCopia(sistema, nucleo, linea, {
    estado: queda,
    datos: datos.map((otro, i) => (i === sitio ? dato : otro)),
  });
  return {
    sistema: { ...escrita, vigente: sistema.vigente.map((otro, i) => (i === variable ? dato : otro)) },
    dato,
  };
}

export function empezar(
  configuracion: Configuracion,
  sistema: Sistema,
  nucleo: number,
  operacion: Operacion,
): Paso {
  const { protocolo, variables } = configuracion;
  const variable = variables[operacion.variable];
  const linea = variable === undefined ? 0 : lineaDe(variable);
  const copia = copiaDe(sistema, nucleo, linea);
  const columna = columnaDe(operacion);
  const casilla = filaDe(protocolo, copia.estado)[columna];
  const consultas: readonly Consulta[] = [{ estado: copia.estado, columna }];
  const transaccion: Transaccion = {
    nucleo,
    operacion,
    linea,
    motivo: motivoDe(configuracion, sistema, copia, operacion, linea),
    datos: null,
    exclusiva: false,
    contestada: false,
    acuses: 0,
  };
  // Al echar la línea se pierde la copia, haga falta avisar o no.
  const sin = operacion.tipo === 'echar' ? ponerCopia(sistema, nucleo, linea, SIN_COPIA) : sistema;

  if (casilla.mensaje === null) {
    const { sistema: hecho, dato } = usar(configuracion, sin, transaccion, casilla.queda, copia.datos ?? []);
    const callada = columna === 'escribir' && casilla.queda !== copia.estado;
    return {
      sistema: contar(hecho, { calladas: callada ? 1 : 0 }),
      efectos: [{ tipo: 'usa', nucleo, operacion, estaba: copia.estado, queda: casilla.queda, dato }],
      consultas,
    };
  }

  const otros = sistema.copias.flatMap((_, otro) => (otro === nucleo ? [] : [otro]));
  const alBus: readonly Lugar[] = operacion.tipo === 'echar' ? ['memoria'] : [...otros, 'memoria'];
  const conPeticion = emitir(
    { ...sin, enCurso: transaccion },
    {
      clase: casilla.mensaje,
      de: nucleo,
      para: protocolo === 'directorio' ? ['memoria'] : alBus,
      linea,
      datos: casilla.conLaLinea ? copia.datos : null,
    },
  );
  const { motivo } = transaccion;
  const caducada =
    copia.estado === 'I'
      ? (copia.datos?.[variablesDeLaLinea(variables, linea).indexOf(operacion.variable)] ?? null)
      : null;
  return {
    sistema: contar(conPeticion, {
      verdaderas: motivo === 'verdadera' ? 1 : 0,
      falsas: motivo === 'falsa' ? 1 : 0,
    }),
    efectos: ultimo(conPeticion).map((mensaje) => ({
      tipo: 'pide',
      transaccion,
      estaba: copia.estado,
      mensaje,
      caducada,
    })),
    consultas,
  };
}

// ---------------------------------------------------------------------------------------------------
// Los mensajes llegan

const juntar = (paso: Paso, siguiente: Paso): Paso => ({
  sistema: siguiente.sistema,
  efectos: [...paso.efectos, ...siguiente.efectos],
  consultas: [...paso.consultas, ...siguiente.consultas],
});

const nada = (sistema: Sistema): Paso => ({ sistema, efectos: [], consultas: [] });

/** Una caché atiende lo que otro núcleo ha pedido, según su tabla. */
function ceder(
  { protocolo }: Configuracion,
  sistema: Sistema,
  nucleo: number,
  { linea }: Mensaje,
  pide: Peticion,
  quien: number,
  acusa: boolean,
): Paso {
  const copia = copiaDe(sistema, nucleo, linea);
  const { queda, manda } = filaDe(protocolo, copia.estado)[pide];
  const consultas: readonly Consulta[] = [{ estado: copia.estado, columna: pide }];
  let actual = contar(sistema, { busquedas: 1 });
  if (copia.estado === 'I') return { sistema: actual, efectos: [], consultas };
  actual = ponerCopia(actual, nucleo, linea, { ...copia, estado: queda });
  if (queda === 'I') actual = contar(actual, { invalidadas: 1 });
  const lugares = manda.map((destino): Lugar => (destino === 'la-memoria' ? 'memoria' : quien));
  // En el bus, un solo mensaje lo oyen los dos; con directorio hay que mandar uno a cada uno.
  const envios = protocolo === 'directorio' ? lugares.map((lugar) => [lugar]) : [lugares];
  for (const para of envios) {
    if (para.length > 0)
      actual = emitir(actual, { clase: 'Datos', de: nucleo, para, linea, datos: copia.datos });
  }
  if (acusa) actual = emitir(actual, { clase: 'Inv-Ack', de: nucleo, para: [quien], linea });
  if (queda === copia.estado && manda.length === 0) return { sistema: actual, efectos: [], consultas };
  return {
    sistema: actual,
    efectos: [{ tipo: 'cede', nucleo, estaba: copia.estado, queda, manda, acusa }],
    consultas,
  };
}

/** Si el protocolo sabe dejar una línea en exclusiva, y ahora mismo no la tiene nadie. */
const seriaExclusiva = ({ protocolo }: Configuracion, { apunte }: LineaDeMemoria, pide: Peticion): boolean =>
  pide === 'GetS' && apunte === 'nadie' && filaDe(protocolo, 'I').leer.siEstaSola !== undefined;

/** Lo que apunta la memoria cuando es ella quien manda la línea. */
const apuntar = (pide: Peticion, exclusiva: boolean): LineaDeMemoria['apunte'] =>
  pide === 'GetM' || exclusiva ? 'con-dueno' : 'repartida';

/** Por el bus, todos oyen la petición a la vez, y contesta quien responde de la línea. */
function oirTodos(configuracion: Configuracion, sistema: Sistema, mensaje: Mensaje, pide: Peticion): Paso {
  const { linea, de, para } = mensaje;
  if (de === 'memoria') return nada(sistema);
  let paso = nada(sistema);
  for (const lugar of para) {
    if (lugar !== 'memoria') {
      paso = juntar(paso, ceder(configuracion, paso.sistema, lugar, mensaje, pide, de, false));
    }
  }
  const apunte = enMemoria(sistema, linea);
  if (apunte.apunte === 'con-dueno') {
    // Solo contesta el dueño. Si es quien pide, ya tiene la línea y no le hace falta que se la manden.
    return paso.sistema.mensajes.length > 0
      ? paso
      : { ...paso, sistema: contestar(paso.sistema, copiaDe(sistema, de, linea).datos, false, 0) };
  }
  const exclusiva = seriaExclusiva(configuracion, apunte, pide);
  const conApunte = ponerEnMemoria(paso.sistema, linea, { apunte: apuntar(pide, exclusiva) });
  return juntar(paso, {
    sistema: emitir(conApunte, {
      clase: 'Datos',
      de: 'memoria',
      para: [de],
      linea,
      datos: apunte.datos,
      exclusiva,
    }),
    efectos: [
      { tipo: 'contesta-la-memoria', exclusiva, yaLaTiene: sePuedeLeer(copiaDe(sistema, de, linea).estado) },
    ],
    consultas: [],
  });
}

const enOrden = (nucleos: readonly number[]): readonly number[] => nucleos.toSorted((a, b) => a - b);

/** El directorio sabe quién tiene la línea y avisa solo a los que hace falta. */
function mirarElDirectorio(
  configuracion: Configuracion,
  sistema: Sistema,
  { linea, de }: Mensaje,
  pide: Peticion,
): Paso {
  if (de === 'memoria') return nada(sistema);
  const antes = enMemoria(sistema, linea);
  const { apunte, dueno, lectores, datos } = antes;
  const paraEscribir = pide === 'GetM';
  if (apunte === 'con-dueno' && dueno !== null) {
    const reenviada = emitir(sistema, {
      clase: paraEscribir ? 'Fwd-GetM' : 'Fwd-GetS',
      de: 'memoria',
      para: [dueno],
      linea,
    });
    return {
      sistema: ponerEnMemoria(
        reenviada,
        linea,
        paraEscribir ? { dueno: de } : { apunte: 'repartida', dueno: null, lectores: enOrden([dueno, de]) },
      ),
      efectos: [{ tipo: 'mira-el-directorio', pide, nucleo: de, antes, avisa: [dueno] }],
      consultas: [],
    };
  }
  const exclusiva = seriaExclusiva(configuracion, antes, pide);
  const nuevo = apuntar(pide, exclusiva);
  const avisa = paraEscribir ? lectores.filter((lector) => lector !== de) : [];
  let actual = emitir(sistema, {
    clase: 'Datos',
    de: 'memoria',
    para: [de],
    linea,
    datos,
    acuses: avisa.length,
    exclusiva,
  });
  for (const lector of avisa) actual = emitir(actual, { clase: 'Inv', de: 'memoria', para: [lector], linea });
  return {
    sistema: ponerEnMemoria(actual, linea, {
      apunte: nuevo,
      dueno: nuevo === 'con-dueno' ? de : null,
      lectores: nuevo === 'con-dueno' ? [] : enOrden([...lectores, de]),
    }),
    efectos: [{ tipo: 'mira-el-directorio', pide, nucleo: de, antes, avisa }],
    consultas: [],
  };
}

/** A quien pidió le llega la línea o el permiso. */
const contestar = (
  sistema: Sistema,
  datos: readonly Dato[] | null,
  exclusiva: boolean,
  acuses: number,
): Sistema =>
  sistema.enCurso === null
    ? sistema
    : { ...sistema, enCurso: { ...sistema.enCurso, datos, exclusiva, contestada: true, acuses } };

function llevarDatos(sistema: Sistema, mensaje: Mensaje): Paso {
  const { linea, datos, exclusiva, acuses, para } = mensaje;
  const alNucleo = para.some((lugar) => lugar !== 'memoria');
  const paso: Paso = {
    ...nada(alNucleo ? contestar(sistema, datos, exclusiva, acuses) : sistema),
    efectos: acuses > 0 ? [{ tipo: 'espera-acuses', cuantos: acuses }] : [],
  };
  return para.includes('memoria') ? juntar(paso, guardarEnMemoria(paso.sistema, linea, datos)) : paso;
}

function guardarEnMemoria(sistema: Sistema, linea: number, datos: readonly Dato[] | null): Paso {
  if (datos === null) return nada(sistema);
  const { datos: antes } = enMemoria(sistema, linea);
  const cambia = datos.some(({ version }, i) => version !== antes[i]?.version);
  return {
    sistema: contar(ponerEnMemoria(sistema, linea, { datos, apunte: 'repartida' }), { aLaMemoria: 1 }),
    efectos: [{ tipo: 'guarda-la-memoria', cambia }],
    consultas: [],
  };
}

/** Una caché ha echado la línea y se lo dice a la memoria. */
function recogerLaLinea(
  { protocolo }: Configuracion,
  sistema: Sistema,
  { linea, de, clase, datos }: Mensaje,
): Paso {
  const guardada = guardarEnMemoria(sistema, linea, datos);
  const { lectores } = enMemoria(sistema, linea);
  const quedan = lectores.filter((lector) => lector !== de);
  // Quien echa una línea en O puede dejar otras copias en S. En los demás casos no queda nadie.
  const alguien = clase === 'PutO' || quedan.length > 0;
  let actual = ponerEnMemoria(guardada.sistema, linea, {
    apunte: alguien ? 'repartida' : 'nadie',
    dueno: null,
    lectores: quedan,
  });
  if (protocolo === 'directorio')
    actual = emitir(actual, { clase: 'Put-Ack', de: 'memoria', para: [de], linea });
  else actual = contestar(actual, null, false, 0);
  return juntar(guardada, {
    sistema: actual,
    efectos: [{ tipo: 'apunta-la-salida', apunte: enMemoria(actual, linea) }],
    consultas: [],
  });
}

function recibir(configuracion: Configuracion, sistema: Sistema, mensaje: Mensaje): Paso {
  const { clase } = mensaje;
  const quien = sistema.enCurso?.nucleo ?? 0;
  const destinatario = mensaje.para[0];
  const nucleo = destinatario === undefined || destinatario === 'memoria' ? 0 : destinatario;
  switch (clase) {
    case 'GetS':
    case 'GetM':
      return configuracion.protocolo === 'directorio'
        ? mirarElDirectorio(configuracion, sistema, mensaje, clase)
        : oirTodos(configuracion, sistema, mensaje, clase);
    case 'Fwd-GetS':
      return ceder(configuracion, sistema, nucleo, mensaje, 'GetS', quien, false);
    case 'Fwd-GetM':
      return ceder(configuracion, sistema, nucleo, mensaje, 'GetM', quien, false);
    case 'Inv':
      return ceder(configuracion, sistema, nucleo, mensaje, 'GetM', quien, true);
    case 'Inv-Ack':
      return {
        ...nada(
          sistema.enCurso === null
            ? sistema
            : { ...sistema, enCurso: { ...sistema.enCurso, acuses: sistema.enCurso.acuses - 1 } },
        ),
        efectos: [{ tipo: 'recibe-acuses', cuantos: 1 }],
      };
    case 'Datos':
      return llevarDatos(sistema, mensaje);
    case 'Put-Ack':
      return nada(contestar(sistema, null, false, 0));
    case 'PutM':
    case 'PutO':
    case 'PutE':
    case 'PutS':
      return recogerLaLinea(configuracion, sistema, mensaje);
  }
}

/** Si a quien pidió ya no le falta nada, usa la línea y la petición se acaba. */
function acabar(configuracion: Configuracion, sistema: Sistema): Paso {
  const { enCurso } = sistema;
  if (enCurso === null || !enCurso.contestada || enCurso.acuses > 0) return nada(sistema);
  const { nucleo, operacion, linea, datos, exclusiva } = enCurso;
  const libre: Sistema = { ...sistema, enCurso: null };
  const casilla: CasillaPropia = filaDe(configuracion.protocolo, copiaDe(sistema, nucleo, linea).estado)[
    columnaDe(operacion)
  ];
  const queda = exclusiva ? (casilla.siEstaSola ?? casilla.queda) : casilla.queda;
  const { sistema: hecho, dato } = usar(configuracion, libre, enCurso, queda, datos ?? []);
  return { sistema: hecho, efectos: [{ tipo: 'acaba', transaccion: enCurso, queda, dato }], consultas: [] };
}

/** Llegan todos los mensajes que estaban de camino. */
export function entregar(configuracion: Configuracion, sistema: Sistema): Paso {
  let paso = nada({ ...sistema, mensajes: [] });
  for (const mensaje of sistema.mensajes) {
    paso = juntar(paso, recibir(configuracion, paso.sistema, mensaje));
  }
  return juntar(paso, acabar(configuracion, paso.sistema));
}

/** Una operación de principio a fin, con todo lo que ha pasado por el camino. */
export function hacerEntera(
  configuracion: Configuracion,
  sistema: Sistema,
  nucleo: number,
  operacion: Operacion,
): Paso {
  let paso = empezar(configuracion, sistema, nucleo, operacion);
  while (paso.sistema.enCurso !== null) paso = juntar(paso, entregar(configuracion, paso.sistema));
  return paso;
}

/** La caché que responde de una línea, si hay alguna. */
export function duenoDe({ copias }: Sistema, linea: number): number | null {
  const dueno = copias.findIndex((suyas) => responde(suyas[linea]?.estado ?? 'I'));
  return dueno === -1 ? null : dueno;
}
