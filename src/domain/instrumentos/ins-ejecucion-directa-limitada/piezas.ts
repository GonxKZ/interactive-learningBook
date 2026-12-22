/** Lo que se puede señalar en el tablero y cómo está cada cosa en un instante. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { INSTRUCCIONES_POR_TURNO, codigoDe, instruccionDe } from './maquina.ts';
import type { Estado, Programa } from './maquina.ts';
import { NOMBRES, describirPaso } from './textos.ts';

export const PRIMER_NIVEL = ['procesador', 'nucleo', 'programa-a', 'programa-b'] as const;

const EN_EL_PROCESADOR = ['procesador/nivel', 'procesador/interrupciones', 'procesador/reloj'] as const;
const EN_EL_NUCLEO = ['nucleo/puertas', 'nucleo/turno', 'nucleo/rutinas'] as const;

const contar = (cuantas: number): string => (cuantas === 1 ? '1 instrucción' : `${cuantas} instrucciones`);

const enMitadDeFrase = (frase: string): string => `${frase.charAt(0).toLowerCase()}${frase.slice(1)}`;

function decirReloj({ configuracion, faltan, sinAtender }: Estado): string {
  if (!configuracion.reloj) return 'no hay';
  if (sinAtender) return 'ha saltado y nadie lo oye';
  if (faltan === null) return 'sin poner';
  if (faltan === 0) return 'a punto de saltar';
  return `${faltan === 1 ? 'falta' : 'faltan'} ${contar(faltan)}`;
}

function examinarPrograma(estado: Estado, programa: Programa): PiezaViva {
  const { cerrado, hechas } = estado[programa];
  const corre = estado.quien === programa;
  return {
    id: `programa-${programa}`,
    padre: null,
    nombre: `Programa ${NOMBRES[programa]}`,
    valor: cerrado ? 'cerrado' : corre ? 'corriendo' : 'esperando',
    explicacion:
      programa === 'a'
        ? 'Un programa que intenta algo una vez y después se queda en un bucle vacío.'
        : 'Un programa que solo quiere trabajar. Suma uno, vuelve al principio y así siempre.',
    cifras: [{ nombre: 'instrucciones ejecutadas', valor: String(hechas), categoria: 'ilustracion' }],
    partes: cerrado
      ? []
      : [`programa-${programa}/codigo`, ...(estado.cargado === programa ? [] : [`registros-${programa}`])],
    relaciones:
      corre || cerrado
        ? []
        : [
            {
              tipo: 'espera',
              hacia: 'procesador',
              explicacion: 'Solo hay un procesador, y mientras lo tiene otro este programa no avanza.',
            },
          ],
  };
}

function examinarParteDePrograma(
  estado: Estado,
  programa: Programa,
  parte: 'codigo' | 'registros',
): PiezaViva | null {
  if (estado[programa].cerrado) return null;
  if (parte === 'codigo') {
    const codigo = codigoDe(estado, programa);
    return {
      id: `programa-${programa}/codigo`,
      padre: `programa-${programa}`,
      nombre: `Código de ${NOMBRES[programa]}`,
      valor: `va por \`${instruccionDe(estado, programa)}\``,
      explicacion: `${codigo.length === 1 ? 'Su única instrucción es' : 'Sus instrucciones son'} ${codigo
        .map((linea) => `\`${linea}\``)
        .join(' y ')}.`,
      partes: [],
      relaciones: [],
    };
  }
  const cargado = estado.cargado === programa;
  return {
    id: `registros-${programa}`,
    padre: cargado ? 'procesador' : `programa-${programa}`,
    nombre: `Registros de ${NOMBRES[programa]}`,
    valor: cargado ? 'en el procesador' : 'guardados en la memoria',
    explicacion: cargado
      ? 'El procesador trabaja con ellos. Si el núcleo carga los de otro sin guardar estos, este programa no podrá seguir.'
      : 'Una copia de cómo estaba el procesador cuando lo dejó. Con ella puede seguir como si no hubiera pasado nada.',
    partes: [],
    relaciones: [
      {
        tipo: 'describe',
        hacia: `programa-${programa}/codigo`,
        explicacion: 'Uno de ellos dice por qué instrucción va.',
      },
    ],
  };
}

function examinarProcesador(estado: Estado, id: string): PiezaViva | null {
  const { quien, nivel, interrupciones, configuracion, cargado, teclaPendiente } = estado;
  const comun = { id, partes: [], relaciones: [] };
  switch (id) {
    case 'procesador':
      return {
        ...comun,
        padre: null,
        nombre: 'Procesador',
        valor: `ejecuta ${quien === 'nucleo' ? 'el núcleo' : NOMBRES[quien]}`,
        explicacion: 'Solo hay uno. Si está ejecutando un programa, el núcleo está parado.',
        partes: [...EN_EL_PROCESADOR, ...(cargado === null ? [] : [`registros-${cargado}`])],
      };
    case 'procesador/nivel':
      return {
        ...comun,
        padre: 'procesador',
        nombre: 'Nivel',
        valor: nivel === 0 ? '0, el del núcleo' : '3, el de los programas',
        explicacion: configuracion.modos
          ? 'Con qué permiso trabaja el procesador ahora mismo. En el 3 se niega a ejecutar `cli` y a tocar el núcleo.'
          : 'Sin los dos modos todo corre con el mismo permiso, el más alto.',
        relaciones: [
          {
            tipo: 'protege',
            hacia: 'procesador/interrupciones',
            explicacion: 'En el nivel 3, un programa no puede apagarlas.',
          },
        ],
      };
    case 'procesador/interrupciones':
      return {
        ...comun,
        padre: 'procesador',
        nombre: 'Interrupciones',
        valor: interrupciones ? 'encendidas' : `apagadas${teclaPendiente ? ', y una tecla espera' : ''}`,
        explicacion: 'Un bit que dice si el procesador hace caso a los avisos del reloj y del teclado.',
        relaciones: [
          {
            tipo: 'controla',
            hacia: 'procesador/reloj',
            explicacion: 'Con el bit apagado, el reloj salta y no pasa nada.',
          },
        ],
      };
    case 'procesador/reloj':
      return {
        ...comun,
        padre: 'procesador',
        nombre: 'Reloj',
        valor: decirReloj(estado),
        explicacion: `Interrumpe al programa que esté corriendo cuando ha ejecutado ${INSTRUCCIONES_POR_TURNO} instrucciones.`,
      };
    default:
      return null;
  }
}

function examinarNucleo(estado: Estado, id: string): PiezaViva | null {
  const { configuracion, quien, turno, colado } = estado;
  const comun = { id, partes: [], relaciones: [] };
  switch (id) {
    case 'nucleo':
      return {
        ...comun,
        padre: null,
        nombre: 'Núcleo',
        valor: quien === 'nucleo' ? enMitadDeFrase(describirPaso(estado)) : 'parado',
        explicacion: 'Un programa más, que solo hace algo cuando lo está ejecutando el procesador.',
        partes: [...EN_EL_NUCLEO],
      };
    case 'nucleo/puertas':
      return {
        ...comun,
        padre: 'nucleo',
        nombre: 'Puertas de entrada',
        valor: configuracion.puertas ? 'fijas' : 'libres para los programas',
        explicacion: configuracion.puertas
          ? 'Las direcciones a las que salta el procesador al entrar. Las apuntó el núcleo al arrancar.'
          : 'El reloj y los errores entran por donde apuntó el núcleo. Un programa elige en qué línea empieza.',
        relaciones: [
          {
            tipo: 'protege',
            hacia: 'nucleo/rutinas',
            explicacion:
              'Con las puertas fijas, la instrucción de entrar en el núcleo no sirve de atajo hasta la mitad de una rutina.',
          },
        ],
      };
    case 'nucleo/turno':
      return {
        ...comun,
        padre: 'nucleo',
        nombre: 'Turno',
        valor: turno === null ? 'sin decidir' : `de ${NOMBRES[turno]}`,
        explicacion:
          configuracion.turno === 'alternos'
            ? 'La política es dárselo una vez a cada uno.'
            : 'La política es dárselo siempre al programa A mientras no esté cerrado.',
        relaciones:
          turno === null
            ? []
            : [
                {
                  tipo: 'controla',
                  hacia: `programa-${turno}`,
                  explicacion: 'Es el último al que se le ha dado el procesador.',
                },
              ],
      };
    case 'nucleo/rutinas':
      return {
        ...comun,
        padre: 'nucleo',
        nombre: 'Rutinas del núcleo',
        valor: colado ? 'A ha entrado en una' : 'nadie ha entrado sin permiso',
        explicacion:
          'El código que lee el disco o apaga las interrupciones. Cada una mira primero quién la llama, si se empieza por el principio.',
      };
    default:
      return null;
  }
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  switch (id) {
    case 'programa-a':
      return examinarPrograma(estado, 'a');
    case 'programa-b':
      return examinarPrograma(estado, 'b');
    case 'programa-a/codigo':
      return examinarParteDePrograma(estado, 'a', 'codigo');
    case 'programa-b/codigo':
      return examinarParteDePrograma(estado, 'b', 'codigo');
    case 'registros-a':
      return examinarParteDePrograma(estado, 'a', 'registros');
    case 'registros-b':
      return examinarParteDePrograma(estado, 'b', 'registros');
    default:
      return examinarProcesador(estado, id) ?? examinarNucleo(estado, id);
  }
}

/** Todas las piezas que puede haber, existan o no en este instante. */
export const TODAS: readonly string[] = [
  ...PRIMER_NIVEL,
  ...EN_EL_PROCESADOR,
  ...EN_EL_NUCLEO,
  'programa-a/codigo',
  'programa-b/codigo',
  'registros-a',
  'registros-b',
];
