/** Preguntar por las seis funciones especiales de una clase, una línea detrás de otra. */
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { ESPECIALES, FUNCIONES } from './estado.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { examinar, PRIMER_NIVEL } from './piezas.ts';
import { enSuLugar, loQuePasa, quienLaQuita, quienPone } from './reglas.ts';
import { LINEA, narrar } from './textos.ts';

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-miembros-especiales-implicitos',
  // En su orden y sin repetir, vengan como vengan.
  iniciar: ({ declaradas }) => ({
    declaradas: FUNCIONES.filter((funcion) => declaradas.includes(funcion)),
    miradas: 0,
  }),
  reducir: (estado) => {
    const funcion = ESPECIALES[estado.miradas];
    if (funcion === undefined) return { estado, sucesos: [{ tipo: 'acabado' }] };
    const { declaradas } = estado;
    return {
      estado: { ...estado, miradas: estado.miradas + 1 },
      sucesos: [
        {
          tipo: 'mirada',
          funcion,
          quien: quienPone(funcion, declaradas),
          enSuLugar: enSuLugar(funcion, declaradas),
          resultado: loQuePasa(funcion, declaradas),
          porque: declaradas.includes(funcion) ? [] : quienLaQuita(funcion, declaradas),
        },
      ],
    };
  },
  siguiente: ({ miradas }) => (miradas < ESPECIALES.length ? { tipo: 'mirar' } : null),
  describir: (_, { miradas }) => {
    const funcion = ESPECIALES[miradas];
    return funcion === undefined ? 'No queda ninguna' : `Se prueba \`${LINEA[funcion]}\``;
  },
  narrar,
  piezas: () => PRIMER_NIVEL,
  examinar,
  invariantes: [
    {
      nombre: 'lo que se ha declarado está una vez y en su orden',
      seCumple: ({ declaradas }) =>
        declaradas.every(
          (funcion, i) =>
            i === 0 || FUNCIONES.indexOf(funcion) > FUNCIONES.indexOf(declaradas[i - 1] ?? funcion),
        ),
    },
    {
      nombre: 'nunca se miran más de seis',
      seCumple: ({ miradas }) => miradas >= 0 && miradas <= ESPECIALES.length,
    },
  ],
};
