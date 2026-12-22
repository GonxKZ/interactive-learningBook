/**
 * Motor de la mesa `errores`: un programa que usa mal su memoria y una o varias protecciones que lo
 * ejecutan a la vez, cada una con la suya. Cada paso es una línea del programa. La mesa sabe qué hace mal
 * cada línea y compara con lo que ve cada protección.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Invariante, Motor, Narracion, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { numero } from '../comun/textos.ts';
import { MAYOR_BLOQUE, recorrerLista } from './confiado.ts';
import { vale } from './generaciones.ts';
import type { Final, Hecho } from './hechos.ts';
import type { EstadoDeNada } from './nada.ts';
import { NOMBRES, contarFinal, contarHecho, contarInstruccion, variableDe } from './narrar.ts';
import type { Falta } from './narrar.ts';
import { VERDAD_INICIAL, alcance, escribirEnC, guardaPunteroEnLaCuenta, juzgar } from './programa.ts';
import type { Instruccion, Verdad } from './programa.ts';
import { claveDe, examinarPieza, piezasDePrimerNivel, todasLasPiezas } from './piezas.ts';
import { crearMemoria, ejecutar } from './protecciones.ts';
import type { EleccionDeProteccion, Memoria } from './protecciones.ts';
import { bytesDeClase } from './por-clases.ts';
import { direccionDe, sePuede, zonaRojaDe } from './sombra.ts';

/** Una línea del programa con su número, que no cambia aunque el lector meta otras delante. */
export type Linea = Instruccion & { readonly numero: number };

export interface ConfiguracionDeErrores {
  readonly programa: readonly Instruccion[];
  /** Las protecciones que lo ejecutan. No se repite ninguna clase. */
  readonly protecciones: readonly [EleccionDeProteccion, ...EleccionDeProteccion[]];
  /** Cuántas de las primeras líneas están ya ejecutadas cuando empieza la historia. */
  readonly yaHechas?: number;
}

/** Una línea en la que la protección ha visto algo o en la que ha acabado el programa. */
export interface Respuesta {
  readonly linea: number;
  readonly final: Exclude<Final, { clase: 'sigue' }>;
}

/** El programa ejecutado con una protección. */
export interface Puesto {
  readonly memoria: Memoria;
  /** Lo que ha contestado hasta ahora, en orden. Tras un aviso o una muerte no hay nada más. */
  readonly respuestas: readonly Respuesta[];
  readonly parado: boolean;
}

export interface EstadoDeErrores {
  readonly programa: readonly Linea[];
  /** Cuántas líneas se han ejecutado: la siguiente es `programa[hechas]`. */
  readonly hechas: number;
  readonly verdad: Verdad;
  /** Lo que de verdad ha hecho mal el programa, línea a línea. */
  readonly faltas: readonly { readonly linea: number; readonly falta: Falta }[];
  readonly puestos: readonly Puesto[];
}

export type AccionDeErrores =
  | { readonly tipo: 'avanzar' }
  /** El lector mete una línea suya, que se ejecuta ahora mismo. */
  | { readonly tipo: 'ejecutar'; readonly instruccion: Instruccion };

export type SucesoDeErrores =
  | {
      readonly tipo: 'linea';
      readonly linea: Linea;
      readonly falta: Falta | null;
      readonly piezas: readonly IdPieza[];
    }
  | {
      readonly tipo: 'puesto';
      readonly clase: Memoria['clase'];
      /** Si hay más de uno, hay que decir quién habla. */
      readonly seNombra: boolean;
      readonly hechos: readonly Hecho[];
      readonly final: Final;
      /** Cuántas veces se ha negado en todo el programa, contando esta línea. */
      readonly negativas: number;
      readonly piezas: readonly IdPieza[];
    }
  | { readonly tipo: 'no-procede'; readonly porque: string };

/** Hasta dónde puede salirse un acceso, por delante y por detrás. */
export const ANTES = 16;
export const DESPUES = 128;
export const MAYOR_TEXTO = 40;

const NOMBRE = /^[a-z][a-z0-9]{0,11}$/u;
const TEXTO = /^[A-Za-z0-9 .,]*$/u;

function porQueNoVale(instruccion: Instruccion, verdad: Verdad): string | null {
  const nombres = [
    variableDe(instruccion),
    ...(instruccion.tipo === 'copiar' ? [instruccion.a] : []),
    ...(instruccion.tipo === 'enlazar' ? [instruccion.variable] : []),
  ];
  if (instruccion.tipo !== 'terminar' && !nombres.every((nombre) => NOMBRE.test(nombre))) {
    return 'El nombre de una variable de esta mesa lleva minúsculas y cifras, y empieza por una letra';
  }
  const sinEstrenar = nombres.find((nombre) => nombre !== '' && !(nombre in verdad.variables));
  switch (instruccion.tipo) {
    case 'pedir': {
      const { bytes } = instruccion;
      return Number.isInteger(bytes) && bytes >= 1 && bytes <= MAYOR_BLOQUE
        ? null
        : `En esta mesa se piden bloques de 1 a ${numero(MAYOR_BLOQUE)} bytes`;
    }
    case 'terminar':
      return null;
    case 'copiar':
      return instruccion.de in verdad.variables
        ? null
        : `La variable \`${instruccion.de}\` no vale nada todavía`;
    case 'olvidar':
      return null;
    case 'liberar':
    case 'escribir':
    case 'texto':
    case 'leer':
    case 'enlazar':
    case 'tomar':
    case 'soltar':
      if (sinEstrenar !== undefined) return `La variable \`${sinEstrenar}\` no vale nada todavía`;
  }
  switch (instruccion.tipo) {
    case 'liberar':
      return null;
    case 'tomar':
    case 'soltar':
      if (guardaPunteroEnLaCuenta(verdad, instruccion.variable)) {
        return `El bloque de \`${instruccion.variable}\` no lleva ninguna cuenta: en sus 4 primeros bytes hay parte de un puntero`;
      }
      return juzgar(verdad, instruccion).falta === 'sin-inicializar'
        ? `El bloque de \`${instruccion.variable}\` no lleva ninguna cuenta: nadie ha escrito en sus 4 primeros bytes`
        : null;
    case 'texto': {
      const { texto } = instruccion;
      return texto.length <= MAYOR_TEXTO && TEXTO.test(texto)
        ? null
        : `Los textos de esta mesa llevan letras sin tilde, cifras, espacios, puntos y comas, y ${numero(MAYOR_TEXTO)} caracteres como mucho`;
    }
    case 'escribir':
    case 'leer':
    case 'enlazar': {
      const { desde, bytes } = alcance(instruccion);
      if (!Number.isInteger(desde / bytes) || desde < -ANTES || desde + bytes > DESPUES) {
        return `Un entero de ${numero(bytes)} bytes tiene que empezar en un múltiplo de ${numero(bytes)}, entre ${numero(ANTES)} bytes antes del bloque y ${numero(DESPUES)} después`;
      }
      if (instruccion.tipo !== 'escribir') return null;
      const { valor } = instruccion;
      return Number.isInteger(valor) && valor >= 0 && valor < 256 ** bytes
        ? null
        : `En ${numero(bytes)} bytes caben los enteros de 0 a ${numero(256 ** bytes - 1)}`;
    }
  }
}

const haAcabado = ({ programa, hechas, puestos }: EstadoDeErrores): boolean =>
  programa[hechas - 1]?.tipo === 'terminar' || puestos.every(({ parado }) => parado);

const seHaAcabado = (estado: EstadoDeErrores): string | null => {
  if (!haAcabado(estado))
    return estado.programa[estado.hechas] === undefined ? 'No quedan líneas por ejecutar' : null;
  return estado.puestos.every(({ parado }) => parado)
    ? 'El programa ya está parado'
    : 'El programa ya ha terminado';
};

/** Las piezas que no están igual en los dos momentos. */
function distintas(
  antes: EstadoDeErrores,
  ahora: EstadoDeErrores,
  deQuien: (id: IdPieza) => boolean,
): readonly IdPieza[] {
  const ids = new Set([...todasLasPiezas(antes).keys(), ...todasLasPiezas(ahora).keys()]);
  return [...ids].filter(
    (id) => deQuien(id) && haCambiado(examinarPieza(antes, id), examinarPieza(ahora, id)),
  );
}

/** ¿Vale `NULL` esa variable en esa memoria? */
const esNula = ({ estado }: Memoria, variable: string): boolean => {
  const suya = estado.variables[variable];
  return suya === 0 || suya === null;
};

/**
 * Lo que está bien si `malloc` siempre encuentra sitio y los punteros miden 8 bytes. En alguna de estas
 * máquinas no es así, y C ya avisa de que no hay que darlo por hecho.
 */
function faltaDeLaMaquina(
  { puestos }: EstadoDeErrores,
  linea: Linea,
  finales: readonly (Final | null)[],
): Falta | null {
  const falla = (lugar: number): boolean => (finales[lugar]?.clase ?? 'sigue') !== 'sigue';
  const usaNula = puestos.some(({ memoria }, lugar) => falla(lugar) && esNula(memoria, variableDe(linea)));
  if (linea.tipo !== 'pedir' && usaNula) return 'malloc-sin-mirar';
  const noCabe = finales.some((final) => final?.clase === 'avisa' && final.aviso.por === 'limites');
  return linea.tipo === 'enlazar' && noCabe ? 'puntero-de-8' : null;
}

function ejecutarLinea(estado: EstadoDeErrores, linea: Linea): Transicion<EstadoDeErrores, SucesoDeErrores> {
  const { verdad, falta: enC } = juzgar(estado.verdad, linea);
  const quien = {
    bloque: `${variableDe(linea)}${estado.verdad.bloques.length + 1}`,
    propio: estado.verdad.variables[variableDe(linea)] ?? null,
  };
  const pasos = estado.puestos.map((puesto) => {
    if (puesto.parado) return { puesto, paso: null };
    const paso = ejecutar(puesto.memoria, linea, quien);
    const { final } = paso;
    return {
      paso,
      puesto: {
        memoria: paso.estado,
        respuestas:
          final.clase === 'sigue'
            ? puesto.respuestas
            : [...puesto.respuestas, { linea: linea.numero, final }],
        parado: final.clase === 'avisa' || final.clase === 'muere',
      },
    };
  });
  const finales = pasos.map(({ paso }) => paso?.final ?? null);
  const falta = enC ?? faltaDeLaMaquina(estado, linea, finales);
  const ahora: EstadoDeErrores = {
    ...estado,
    hechas: estado.hechas + 1,
    verdad,
    faltas: falta === null ? estado.faltas : [...estado.faltas, { linea: linea.numero, falta }],
    puestos: pasos.map(({ puesto }) => puesto),
  };
  const claves = ahora.puestos.map(({ memoria }) => memoria.clase);
  const contados = pasos.flatMap(({ paso, puesto }, lugar): readonly SucesoDeErrores[] => {
    const clase = claves[lugar];
    if (paso === null || clase === undefined) return [];
    return [
      {
        tipo: 'puesto',
        clase,
        seNombra: claves.length > 1,
        hechos: paso.hechos,
        final: paso.final,
        negativas: puesto.respuestas.filter((respuesta) => respuesta.final.clase === 'niega').length,
        piezas: distintas(estado, ahora, (id) => claveDe(id) === clase),
      },
    ];
  });
  const delPrograma = distintas(estado, ahora, (id) => claveDe(id) === 'programa');
  return { estado: ahora, sucesos: [{ tipo: 'linea', linea, falta, piezas: delPrograma }, ...contados] };
}

function iniciar({ programa, protecciones, yaHechas = 0 }: ConfiguracionDeErrores): EstadoDeErrores {
  let estado: EstadoDeErrores = {
    programa: programa.map((instruccion, lugar) => ({ ...instruccion, numero: lugar + 1 })),
    hechas: 0,
    verdad: VERDAD_INICIAL,
    faltas: [],
    puestos: protecciones.map((eleccion) => ({
      memoria: crearMemoria(eleccion),
      respuestas: [],
      parado: false,
    })),
  };
  for (const linea of estado.programa.slice(0, yaHechas)) ({ estado } = ejecutarLinea(estado, linea));
  return estado;
}

const rechazar = (estado: EstadoDeErrores, porque: string): Transicion<EstadoDeErrores, SucesoDeErrores> => ({
  estado,
  sucesos: [{ tipo: 'no-procede', porque }],
});

function reducir(
  estado: EstadoDeErrores,
  accion: AccionDeErrores,
): Transicion<EstadoDeErrores, SucesoDeErrores> {
  if (accion.tipo === 'avanzar') {
    const linea = estado.programa[estado.hechas];
    const fin = seHaAcabado(estado);
    return fin !== null || linea === undefined ? rechazar(estado, fin ?? '') : ejecutarLinea(estado, linea);
  }
  if (haAcabado(estado)) return rechazar(estado, seHaAcabado(estado) ?? '');
  const { instruccion } = accion;
  const porque = porQueNoVale(instruccion, estado.verdad);
  if (porque !== null) return rechazar(estado, porque);
  const { programa, hechas } = estado;
  const linea: Linea = { ...instruccion, numero: programa.length + 1 };
  return ejecutarLinea({ ...estado, programa: programa.toSpliced(hechas, 0, linea) }, linea);
}

function describir(accion: AccionDeErrores, estado: EstadoDeErrores): string {
  if (accion.tipo === 'avanzar') {
    const linea = estado.programa[estado.hechas];
    const fin = seHaAcabado(estado);
    return fin !== null || linea === undefined ? (fin ?? '') : `Ejecutar \`${escribirEnC(linea)}\``;
  }
  const { instruccion } = accion;
  const porque = haAcabado(estado) ? seHaAcabado(estado) : porQueNoVale(instruccion, estado.verdad);
  return porque ?? `Ejecutar \`${escribirEnC(instruccion)}\``;
}

function narrar(suceso: SucesoDeErrores): Narracion {
  switch (suceso.tipo) {
    case 'no-procede':
      return { texto: `${suceso.porque}.`, piezas: [] };
    case 'linea':
      return { texto: contarInstruccion(suceso.linea, suceso.falta), piezas: suceso.piezas };
    case 'puesto': {
      const { clase, hechos, final, negativas } = suceso;
      const texto = [
        ...hechos.map((hecho) => contarHecho(clase, hecho, negativas)),
        contarFinal(final, clase),
      ]
        .filter((frase) => frase !== '')
        .join(' ');
      return {
        texto: suceso.seNombra ? `${NOMBRES[clase]}. ${texto}` : texto,
        categoria: 'implementacion',
        piezas: suceso.piezas,
      };
    }
  }
}

/** ¿Dice cada lista de libres la verdad: que acaba, y que nada de lo que tiene es de nadie? */
function listasSanas({ asignador, reparto }: Pick<EstadoDeNada, 'asignador' | 'reparto'>): boolean {
  return Object.keys(asignador.cabezas).every((mide) => {
    const { libres, acaba } = recorrerLista(asignador, Number(mide));
    return acaba === 'bien' && !reparto.some((uno) => uno.vivo && libres.includes(uno.direccion));
  });
}

function repartoSano({ memoria }: Puesto): boolean {
  if (memoria.clase === 'nada') return listasSanas(memoria.estado);
  if (memoria.clase === 'capacidades') return listasSanas(memoria.estado);
  return memoria.clase !== 'valores' || !memoria.estado.haRepetido;
}

function sinSolaparse({ memoria }: Puesto): boolean {
  if (memoria.clase === 'sombra' || memoria.clase === 'generaciones') return true;
  const vivos = memoria.estado.reparto
    .filter(({ vivo }) => vivo)
    .toSorted((a, b) => a.direccion - b.direccion);
  return vivos.every((uno, lugar) => {
    const siguiente = vivos[lugar + 1];
    return siguiente === undefined || uno.direccion + uno.bytes <= siguiente.direccion;
  });
}

/** La sombra deja tocar los bytes de los bloques vivos y ninguno más de sus trozos. */
function sombraExacta({ memoria }: Puesto): boolean {
  if (memoria.clase !== 'sombra') return true;
  const { estado } = memoria;
  return estado.bloques.every(({ situacion, bytes, lugar }) => {
    const zona = zonaRojaDe(bytes);
    const principio = direccionDe({ lugar, bytes }) - zona;
    return Array.from({ length: bytesDeClase(lugar.clase) }, (_, byte) => byte - zona).every(
      (byte) =>
        sePuede(estado, principio + zona + byte, 1) === (situacion === 'vivo' && byte >= 0 && byte < bytes),
    );
  });
}

/** Un handle que la tabla acepta lleva al bloque para el que se hizo. */
const handlesFieles = ({ puestos, verdad }: EstadoDeErrores): boolean =>
  puestos.every(
    ({ memoria }) =>
      memoria.clase !== 'generaciones' ||
      Object.entries(memoria.estado.variables).every(
        ([variable, handle]) =>
          handle === null ||
          !vale(memoria.estado, handle) ||
          memoria.estado.huecos[handle.hueco]?.bloque === verdad.variables[variable],
      ),
  );

const invariantes: readonly Invariante<EstadoDeErrores>[] = [
  {
    nombre: 'Cada byte tiene un solo dueño',
    exigible: ({ puestos }) => puestos.every(repartoSano),
    seCumple: ({ puestos }) => puestos.every(sinSolaparse),
  },
  {
    nombre: 'La sombra deja tocar los bytes de cada bloque vivo y ninguno más',
    seCumple: ({ puestos }) => puestos.every(sombraExacta),
  },
  {
    nombre: 'Un handle que se acepta lleva al bloque para el que se hizo',
    exigible: ({ puestos }) =>
      !puestos.some(({ memoria }) => memoria.clase === 'generaciones' && memoria.estado.haDadoLaVuelta),
    seCumple: handlesFieles,
  },
  {
    nombre: 'Un programa sin errores no se para nunca',
    seCumple: ({ puestos, faltas }) => faltas.length > 0 || puestos.every(({ parado }) => !parado),
  },
];

export const motorDeErrores: Motor<
  ConfiguracionDeErrores,
  EstadoDeErrores,
  AccionDeErrores,
  SucesoDeErrores
> = {
  id: 'lab04/errores',
  iniciar,
  reducir,
  siguiente: (estado) => (seHaAcabado(estado) === null ? { tipo: 'avanzar' } : null),
  describir,
  narrar,
  piezas: piezasDePrimerNivel,
  examinar: examinarPieza,
  invariantes,
};
