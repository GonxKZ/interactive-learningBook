/**
 * Una mesa de muestra con lo que le falta a `ins-muestra`: ajustes de las cuatro clases, en la misma escena que una
 * pregunta, relatos de una línea y de cuatro, y algo que debería cumplirse y se rompe.
 */
import type { Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';

export interface Configuracion {
  readonly sumas: number;
  readonly ritmo: 'simple' | 'doble';
  readonly avisa: boolean;
  readonly sumandos: string;
}

export interface Estado {
  readonly configuracion: Configuracion;
  readonly hechas: number;
  readonly cuenta: number;
}

export interface Suceso {
  readonly tipo: 'suma';
  readonly cuanto: number;
  readonly cuenta: number;
  readonly lugar: number;
}

const CABEN = 10;
const RELATOS = [
  'Suma lo que toca.',
  'Suma lo que toca y lo apunta en la cuenta, que está en la memoria y puede leer cualquiera.',
  'Suma lo que toca. Antes ha tenido que leer la cuenta, llevarla a su registro y hacer allí la suma. Después espera a que la memoria acepte la escritura, que es lo que más tarda.',
] as const;

const sumandosDe = (escritos: string): readonly number[] =>
  escritos
    .split(/\s+/u)
    .filter((uno) => uno !== '')
    .map(Number);

const motor: Motor<Configuracion, Estado, 'suma', Suceso> = {
  id: 'ins-ajustes',
  iniciar: (configuracion) => ({ configuracion, hechas: 0, cuenta: 0 }),
  reducir: (estado) => {
    const { hechas, configuracion } = estado;
    const lista = sumandosDe(configuracion.sumandos);
    const cuanto =
      (lista[hechas % Math.max(1, lista.length)] ?? 1) * (configuracion.ritmo === 'doble' ? 2 : 1);
    const cuenta = estado.cuenta + cuanto;
    return {
      estado: { ...estado, hechas: hechas + 1, cuenta },
      sucesos: [{ tipo: 'suma', cuanto, cuenta, lugar: hechas }],
    };
  },
  siguiente: ({ hechas, configuracion: { sumas } }) => (hechas < sumas ? 'suma' : null),
  describir: () => 'Suma lo que toca',
  narrar: ({ cuanto, cuenta, lugar }) => ({
    texto: `${RELATOS[lugar % RELATOS.length] ?? ''} Eran ${cuanto} y la cuenta vale ${cuenta}.`,
    piezas: ['cuenta'],
  }),
  piezas: () => ['cuenta'],
  examinar: ({ cuenta }, id) =>
    id === 'cuenta'
      ? {
          id,
          padre: null,
          nombre: 'La cuenta',
          valor: String(cuenta),
          explicacion: 'Lo que se lleva sumado.',
          partes: [],
          relaciones: [],
        }
      : null,
  invariantes: [
    {
      nombre: 'la cuenta es menor que diez, que es lo que cabe en su casilla',
      seCumple: ({ cuenta }) => cuenta < CABEN,
      exigible: () => false,
    },
  ],
};

const DEL_LIBRO: Configuracion = { sumas: 12, ritmo: 'simple', avisa: false, sumandos: '1 2 1' };
/** Las de las opciones de la pregunta, en el mismo orden. */
const CUENTAS = [12, 16, 20] as const;

export const mesaDeAjustes: Mesa<Configuracion, Estado, 'suma', Suceso> = {
  ficha: {
    id: 'ins-ajustes',
    titulo: 'Un contador',
    resumen: 'Un contador que suma lo que se le manda.',
    representa: ['Una suma detrás de otra.'],
    omite: ['Lo que tarda cada una.'],
    fuentes: [{ recurso: 'ostep', lugar: 'cap. 26' }],
  },
  motor,
  escenarios: [
    {
      id: 'con-pregunta',
      titulo: 'Con pregunta y con ajustes',
      invitacion: 'Contesta y luego cambia lo que quieras.',
      configuracion: DEL_LIBRO,
      horizonte: 12,
      fotogramas: [0, 6],
      prediccion: {
        pregunta: '¿Cuánto vale la cuenta al final?',
        opciones: ['12', '16', '20'],
        segun: 'esta-historia',
        correcta: (finales) =>
          CUENTAS.findIndex((una) => finales.some(({ estado }) => estado.cuenta === una)),
        explicacion: () => 'Suma uno, dos y uno, y así cuatro veces.',
      },
    },
    {
      id: 'dos',
      titulo: 'Dos contadores',
      invitacion: 'Compara los dos.',
      configuracion: DEL_LIBRO,
      comparar: { rotulos: ['Simple', 'Doble'], configuracion: { ...DEL_LIBRO, ritmo: 'doble' } },
      horizonte: 12,
      fotogramas: [0, 6],
    },
    {
      id: 'libre',
      titulo: 'Como tú quieras',
      invitacion: 'Cambia lo que quieras antes de empezar.',
      configuracion: DEL_LIBRO,
      horizonte: 60,
      fotogramas: [0, 6],
    },
  ],
};
