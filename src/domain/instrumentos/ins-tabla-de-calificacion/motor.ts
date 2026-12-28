/**
 * Una conversión entre dos punteros a puntero, y las líneas que se pueden escribir después. Si la conversión deja un
 * hueco, hay un orden en el que líneas que compilan acaban cambiando una constante.
 */
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { ejecutar, empezar, posibles, sePuedeRomper } from './memoria.ts';
import { examinar, PRIMER_NIVEL } from './piezas.ts';
import { compila, seAdmite, veredicto } from './reglas.ts';
import { codigoDe, narrar } from './textos.ts';

function reducir(estado: Estado, { cual }: Accion): Transicion<Estado, Suceso> {
  const { de, a, lenguaje, hechas, rota } = estado;
  if (rota !== null) return { estado, sucesos: [{ tipo: 'acabada' }] };
  if (hechas.includes(cual)) return { estado, sucesos: [{ tipo: 'ya-hecha', cual }] };
  if (cual !== 'convertir' && !hechas.includes('convertir')) {
    return { estado, sucesos: [{ tipo: 'falta-q', cual }] };
  }
  if (!seAdmite(cual, de, a)) return { estado, sucesos: [{ tipo: 'no-compila', cual, de, a }] };
  const { estado: despues, cambia } = ejecutar(estado, cual);
  return {
    estado: despues,
    sucesos: [{ tipo: 'ejecutada', cual, de, a, lenguaje, cambia, rota: despues.rota !== null }],
  };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-tabla-de-calificacion',
  iniciar: empezar,
  reducir,
  // Si hay manera de romper algo, va por ahí. Si no, prueba lo que quede.
  siguiente: (estado) => {
    const quedan = posibles(estado);
    const cual = quedan.find((una) => sePuedeRomper(ejecutar(estado, una).estado)) ?? quedan[0];
    return cual === undefined ? null : { tipo: 'ejecutar', cual };
  },
  alternativas: (estado) => posibles(estado).map((cual) => ({ tipo: 'ejecutar', cual })),
  describir: ({ cual }, { a }) => `Se ejecuta \`${codigoDe(cual, a)}\``,
  narrar,
  piezas: () => PRIMER_NIVEL,
  examinar,
  invariantes: [
    {
      nombre: 'nada constante cambia',
      seCumple: ({ rota }) => rota === null,
      // Es lo que prohíben las casillas que no compilan, y aquí se las obliga para verlo.
      exigible: ({ de, a }) => compila(veredicto(de, a, 'cpp')),
    },
    {
      nombre: 'después de convertir, `q` lleva a `p`',
      seCumple: ({ hechas }) => hechas.length === 0 || hechas[0] === 'convertir',
    },
  ],
};
