/** El optimizador, pase a pase y comprobando que el programa sigue haciendo lo mismo (`ins-optimizador-de-l`). */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { Invariante, PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { CONDICIONES, ejecutar, type Resultado } from '../anfitrion.ts';
import { codigo, type ErrorDeL } from '../errores.ts';
import { motorDeGuion, numeroDe, pieza, type MotorDeGuion } from '../guion.ts';
import { numeroEscrito } from '../../texto/numeros.ts';
import { examinarError, idsDeErrores } from '../piezas-de-error.ts';
import { ejecutarIr } from './ejecutar-ir.ts';
import { escribirFuncionIr, type FuncionIr, type Operacion, type ProgramaIr } from './ir.ts';
import { enSsa, loQueCambia, optimizar, type NombreDePase } from './pases.ts';
import {
  elegirFuncion,
  examinarIr,
  idDeBloque,
  type ConfiguracionDeIr,
  type FuncionElegida,
} from './piezas-de-ir.ts';

/** Lo que hace cada pase, para el lector que lo elige. */
export const FICHAS_DE_PASES: Readonly<
  Record<NombreDePase, { readonly titulo: string; readonly hace: string }>
> = {
  constantes: {
    titulo: 'Propagar constantes',
    hace: 'Calcula lo que siempre vale lo mismo y decide los `si` cuya condición ya se sabe.',
  },
  copias: {
    titulo: 'Propagar copias',
    hace: 'Donde se lee una copia, lee el original. También quita las `phi` que eligen entre dos valores iguales.',
  },
  sencillas: {
    titulo: 'Simplificar cuentas',
    hace: 'Quita las que no cambian nada, como sumar cero, multiplicar por uno o negar dos veces.',
  },
  repetidas: {
    titulo: 'Reutilizar cuentas',
    hace: 'Si una cuenta ya se ha hecho en un bloque por el que se pasa siempre, aprovecha su resultado.',
  },
  muertas: {
    titulo: 'Quitar código muerto',
    hace: 'Quita lo que no usa nadie, salvo si escribe, gasta presupuesto o puede parar el programa.',
  },
  caminos: {
    titulo: 'Simplificar caminos',
    hace: 'Quita los bloques a los que no se llega y junta los que van siempre seguidos.',
  },
  bucles: {
    titulo: 'Sacar cuentas de los bucles',
    hace: 'Hace una sola vez, antes de entrar, las cuentas que dan lo mismo en todas las vueltas.',
  },
  copiar: {
    titulo: 'Copiar funciones cortas',
    hace: 'Pone el cuerpo de una función corta donde se la llama. Los demás pases pueden mirar entonces a través de la llamada.',
  },
};

export interface ConfiguracionDeOptimizador extends ConfiguracionDeIr {
  readonly pases: readonly NombreDePase[];
  /** Con cuánto presupuesto se ejecuta el programa para comprobar cada pase. */
  readonly presupuesto?: number;
}

/** Cómo está el programa entre un pase y el siguiente. */
export interface EtapaDeOptimizador {
  /** `null` en la primera, antes de aplicar ninguno. */
  readonly pase: NombreDePase | null;
  readonly funcion: FuncionIr;
  /** Las instrucciones de la función, sin contar las últimas líneas de los bloques. */
  readonly escritas: number;
  /** Las que se han ejecutado, en todas las funciones del programa. */
  readonly ejecutadas: number;
  readonly resultado: Resultado;
}

export type SucesoDeOptimizador = { readonly anuncio: string; readonly relato: string } & (
  | { readonly tipo: 'empieza'; readonly pase: NombreDePase }
  | { readonly tipo: 'quita' | 'pone'; readonly texto: string }
  /** Una instrucción que sigue igual y ha cambiado de bloque. */
  | { readonly tipo: 'mueve'; readonly texto: string; readonly de: string; readonly a: string }
  /** Un bloque nuevo, o uno que ya no está. */
  | { readonly tipo: 'bloque'; readonly nombre: string; readonly esta: boolean }
  /** El programa se ejecuta otra vez y se compara. */
  | { readonly tipo: 'acaba'; readonly etapa: EtapaDeOptimizador; readonly igual: boolean }
);

export interface VistaDeOptimizador {
  readonly configuracion: ConfiguracionDeOptimizador;
  readonly etapas: readonly EtapaDeOptimizador[];
  /** El pase que se está aplicando y lo que lleva cambiado. */
  readonly enMarcha: {
    readonly pase: NombreDePase;
    readonly quita: readonly string[];
    readonly pone: readonly string[];
    readonly mueve: readonly { readonly texto: string; readonly de: string; readonly a: string }[];
    readonly bloques: readonly { readonly nombre: string; readonly esta: boolean }[];
  } | null;
  /** Si después de todos los pases el programa sigue escribiendo, fallando y gastando lo mismo. */
  readonly igual: boolean;
  readonly errores: readonly ErrorDeL[];
}

const PRESUPUESTO = 20_000;

/** Las piezas del instrumento se llaman por el número de su etapa, y las de la función, por su bloque. */
const idDeEtapa = (lugar: number): IdPieza => `etapa-${lugar}`;

const cuantasEscritas = ({ bloques }: FuncionIr): number =>
  bloques.reduce((suma, { instrucciones }) => suma + instrucciones.length, 0);

const mismoResultado = (uno: Resultado, otro: Resultado): boolean =>
  uno.gastado === otro.gastado &&
  uno.salida.length === otro.salida.length &&
  uno.salida.every((linea, lugar) => linea === otro.salida[lugar]) &&
  uno.fallo?.clase === otro.fallo?.clase &&
  uno.fallo?.sitio.linea === otro.fallo?.sitio.linea &&
  uno.fallo?.sitio.columna === otro.fallo?.sitio.columna;

function medir(
  { comprobado, funcion }: FuncionElegida,
  programa: ProgramaIr,
  pase: NombreDePase | null,
  presupuesto: number,
): EtapaDeOptimizador {
  const veces = new Map<Operacion, number>();
  const limites = { ...CONDICIONES.limites, presupuesto };
  const resultado = ejecutar(ejecutarIr(programa, veces), comprobado, { ...CONDICIONES, limites });
  const suya = programa.funciones.get(funcion.nodo) ?? funcion;
  const ejecutadas = Array.from(veces.values()).reduce((suma, cuantas) => suma + cuantas, 0);
  return { pase, funcion: suya, escritas: cuantasEscritas(suya), ejecutadas, resultado };
}

const decirCuantas = (cuantas: number): string =>
  cuantas === 1 ? '1 instrucción' : `${numeroEscrito(cuantas)} instrucciones`;

function contarPase(
  antes: EtapaDeOptimizador,
  despues: EtapaDeOptimizador,
  pase: NombreDePase,
): readonly SucesoDeOptimizador[] {
  const { titulo, hace } = FICHAS_DE_PASES[pase];
  const { quita, pone, mueve, aparece, desaparece, iguales } = loQueCambia(antes.funcion, despues.funcion);
  const igual = mismoResultado(antes.resultado, despues.resultado);
  const enOtras = `En esta función no ha cambiado nada, pero sí en otras: al ejecutar el programa se hacen ${numeroEscrito(despues.ejecutadas)} instrucciones y antes eran ${numeroEscrito(antes.ejecutadas)}.`;
  const deNada =
    antes.ejecutadas === despues.ejecutadas
      ? 'Este pase no ha encontrado nada que cambiar en la función.'
      : enOtras;
  const cuenta = `Quedan ${decirCuantas(despues.escritas)} escritas y al ejecutar el programa se hacen ${numeroEscrito(despues.ejecutadas)}. Antes eran ${numeroEscrito(antes.escritas)} y ${numeroEscrito(antes.ejecutadas)}.`;
  return [
    { tipo: 'empieza', pase, anuncio: titulo, relato: hace },
    ...quita.map((texto): SucesoDeOptimizador => ({
      tipo: 'quita',
      texto,
      anuncio: `Quitar ${codigo(texto)}`,
      relato: `Ya no está ${codigo(texto)}.`,
    })),
    ...pone.map((texto): SucesoDeOptimizador => ({
      tipo: 'pone',
      texto,
      anuncio: `Poner ${codigo(texto)}`,
      relato: `Ahora está ${codigo(texto)}.`,
    })),
    ...mueve.map(({ texto, de, a }): SucesoDeOptimizador => ({
      tipo: 'mueve',
      texto,
      de,
      a,
      anuncio: `Mover ${codigo(texto)}`,
      relato: `${codigo(texto)} pasa de ${codigo(de)} a ${codigo(a)}.`,
    })),
    ...aparece.map((nombre): SucesoDeOptimizador => ({
      tipo: 'bloque',
      nombre,
      esta: true,
      anuncio: `Añadir ${codigo(nombre)}`,
      relato: `Hay un bloque nuevo, ${codigo(nombre)}.`,
    })),
    ...desaparece.map(({ bloque, con }): SucesoDeOptimizador => ({
      tipo: 'bloque',
      nombre: bloque,
      esta: false,
      anuncio: `Quitar ${codigo(bloque)}`,
      relato:
        con === null
          ? `Ya no está el bloque ${codigo(bloque)}.`
          : `El bloque ${codigo(bloque)} se ha juntado con ${codigo(con)}.`,
    })),
    {
      tipo: 'acaba',
      etapa: despues,
      igual,
      anuncio: 'Ejecutar el programa y comparar',
      relato: `${iguales ? deNada : cuenta} ${
        igual
          ? 'Escribe, falla y gasta lo mismo que antes.'
          : 'El programa ya no hace lo mismo que antes, así que el pase está mal.'
      }`,
    },
  ];
}

function aplicar(vista: VistaDeOptimizador, suceso: SucesoDeOptimizador): VistaDeOptimizador {
  const { enMarcha, etapas } = vista;
  switch (suceso.tipo) {
    case 'empieza':
      return { ...vista, enMarcha: { pase: suceso.pase, quita: [], pone: [], mueve: [], bloques: [] } };
    case 'quita':
    case 'pone':
      if (enMarcha === null) return vista;
      return { ...vista, enMarcha: { ...enMarcha, [suceso.tipo]: [...enMarcha[suceso.tipo], suceso.texto] } };
    case 'mueve': {
      if (enMarcha === null) return vista;
      const { texto, de, a } = suceso;
      return { ...vista, enMarcha: { ...enMarcha, mueve: [...enMarcha.mueve, { texto, de, a }] } };
    }
    case 'bloque': {
      if (enMarcha === null) return vista;
      const { nombre, esta } = suceso;
      return { ...vista, enMarcha: { ...enMarcha, bloques: [...enMarcha.bloques, { nombre, esta }] } };
    }
    case 'acaba':
      return {
        ...vista,
        enMarcha: null,
        etapas: [...etapas, suceso.etapa],
        igual: vista.igual && suceso.igual,
      };
  }
}

function examinar(vista: VistaDeOptimizador, id: IdPieza): PiezaViva | null {
  const { configuracion, etapas, errores } = vista;
  const { elegida } = elegirFuncion(configuracion);
  const ultima = etapas.at(-1);
  if (elegida === null || ultima === undefined) return examinarError(errores, id);
  const deEtapa = numeroDe(id, 'etapa');
  const etapa = deEtapa === null ? undefined : etapas[deEtapa];
  if (deEtapa !== null && etapa !== undefined) {
    const { pase, escritas, ejecutadas, resultado } = etapa;
    const { fallo } = resultado;
    return pieza({
      id,
      nombre: pase === null ? 'Antes de optimizar' : `Después de «${FICHAS_DE_PASES[pase].titulo}»`,
      valor: decirCuantas(escritas),
      explicacion: `${pase === null ? 'La función en forma SSA, como sale del programa.' : FICHAS_DE_PASES[pase].hace} ${
        fallo === null ? 'El programa acaba bien.' : `El programa se para en la línea ${fallo.sitio.linea}.`
      }`,
      cifras: [
        { nombre: 'instrucciones ejecutadas', valor: numeroEscrito(ejecutadas), categoria: 'implementacion' },
        {
          nombre: 'presupuesto gastado',
          valor: numeroEscrito(resultado.gastado),
          categoria: 'implementacion',
        },
      ],
      relaciones:
        deEtapa === 0
          ? []
          : [{ tipo: 'transforma', hacia: idDeEtapa(deEtapa - 1), explicacion: 'Sale de esta.' }],
    });
  }
  return examinarIr(elegida, ultima.funcion, id);
}

const INVARIANTES: readonly Invariante<VistaDeOptimizador>[] = [
  { nombre: 'ningún pase cambia lo que hace el programa', seCumple: ({ igual }) => igual },
  {
    nombre: 'cada etapa cuenta las instrucciones que tiene su función',
    seCumple: ({ etapas }) => etapas.every(({ funcion, escritas }) => escritas === cuantasEscritas(funcion)),
  },
  {
    nombre: 'lo que un pase quita o mueve estaba antes de empezarlo',
    seCumple: ({ etapas, enMarcha }) => {
      const ultima = etapas.at(-1);
      if (enMarcha === null || ultima === undefined) return true;
      const antes = new Set(
        escribirFuncionIr(ultima.funcion)
          .split('\n')
          .map((linea) => linea.trim()),
      );
      const { quita, mueve } = enMarcha;
      return (
        quita.every((texto) => antes.has(texto)) &&
        mueve.every(({ texto, de, a }) => antes.has(texto) && de !== a)
      );
    },
  },
];

export const motorDeOptimizador: MotorDeGuion<
  ConfiguracionDeOptimizador,
  VistaDeOptimizador,
  SucesoDeOptimizador
> = motorDeGuion({
  id: 'ins-optimizador-de-l',
  preparar: (configuracion) => {
    const { errores, elegida } = elegirFuncion(configuracion);
    const vista = { configuracion, enMarcha: null, igual: true, errores };
    if (elegida === null) return { guion: [], vista: { ...vista, etapas: [] } };
    const { pases, presupuesto = PRESUPUESTO } = configuracion;
    const { programa } = elegida;
    let actual = enSsa(programa);
    let etapa = medir(elegida, actual, null, presupuesto);
    const primera = etapa;
    const guion = pases.flatMap((pase) => {
      const antes = etapa;
      actual = optimizar(actual, [pase]);
      etapa = medir(elegida, actual, pase, presupuesto);
      return contarPase(antes, etapa, pase);
    });
    return { guion, vista: { ...vista, etapas: [primera] } };
  },
  aplicar,
  nivel: ({ tipo }) => (tipo === 'empieza' ? 1 : tipo === 'acaba' ? -1 : 0),
  abierto: ({ enMarcha }) =>
    enMarcha === null ? null : `el pase «${FICHAS_DE_PASES[enMarcha.pase].titulo.toLowerCase()}»`,
  anunciar: ({ anuncio }) => anuncio,
  narrar: ({ relato }) => ({ texto: relato }),
  piezas: ({ etapas, errores }) => [
    ...etapas.map((_, lugar) => idDeEtapa(lugar)),
    ...(etapas.at(-1)?.funcion.bloques ?? []).map(({ id }) => idDeBloque(id)),
    ...idsDeErrores(errores),
  ],
  examinar,
  invariantes: INVARIANTES,
});
