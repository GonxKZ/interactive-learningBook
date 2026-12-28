/**
 * Una línea que se evalúa trozo a trozo, en cualquiera de los órdenes que la norma permite.
 *
 * El modelo no imita a un compilador, que elige uno y no lo dice. Enseña qué trozos podrían ir ahora, y qué respuestas
 * quedan al alcance después de cada uno.
 */
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { esperaA } from './evaluacion.ts';
import {
  acabada,
  buscar,
  choques,
  disponibles,
  empezar,
  evaluacionesDe,
  evaluar,
  leFalta,
  salidaDe,
} from './ordenes.ts';
import { examinar, primerNivel } from './piezas.ts';
import { narrar } from './textos.ts';

function reducir(estado: Estado, { cual }: Accion): Transicion<Estado, Suceso> {
  const { expresion } = estado;
  const una = buscar(estado, cual);
  if (una === undefined) return { estado, sucesos: [{ tipo: 'no-esta' }] };
  if (acabada(estado)) return { estado, sucesos: [{ tipo: 'acabada' }] };
  if (estado.hechas.includes(cual)) return { estado, sucesos: [{ tipo: 'ya-hecha', expresion, cual }] };
  const a = leFalta(estado, una);
  if (a.length > 0) return { estado, sucesos: [{ tipo: 'espera', expresion, cual, a }] };
  const { estado: despues, valor, cambios } = evaluar(estado, una);
  return {
    estado: despues,
    sucesos: [{ tipo: 'evaluada', expresion, cual, valor, cambios, salida: salidaDe(despues) }],
  };
}

const enOrden = (estado: Estado): boolean =>
  estado.hechas.every((id, lugar) => {
    const una = buscar(estado, id);
    const antes = estado.hechas.slice(0, lugar);
    return una !== undefined && esperaA(una, estado.edicion).every((otra) => antes.includes(otra));
  });

/** Los argumentos a los que se vuelve después de haber pasado por otro. */
const mezclados = (estado: Estado): boolean => {
  const suyos = estado.hechas.flatMap((id) => buscar(estado, id)?.argumento ?? []);
  const tandas = suyos.filter((argumento, lugar) => argumento !== suyos[lugar - 1]);
  return new Set(tandas).size < tandas.length;
};

const accionDe = (cual: string): Accion => ({ tipo: 'evaluar', cual });

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-ordenes-posibles',
  iniciar: empezar,
  reducir,
  siguiente: (estado) => {
    const [primera] = disponibles(estado);
    return primera === undefined ? null : accionDe(primera.id);
  },
  alternativas: (estado) => {
    const pueden = new Set(disponibles(estado).map(({ id }) => id));
    // En el orden de la línea, que es como se leen. Cuál va si nadie elige lo dice `siguiente`.
    return evaluacionesDe(estado).flatMap(({ id }) => (pueden.has(id) ? [accionDe(id)] : []));
  },
  describir: ({ cual }, estado) => buscar(estado, cual)?.accion ?? 'Eso no está en la línea',
  narrar,
  piezas: primerNivel,
  examinar,
  invariantes: [
    { nombre: 'cada trozo se evalúa después de los que necesita', seCumple: enOrden },
    {
      nombre: 'desde C++17, un argumento no se mezcla con otro',
      seCumple: (estado) => estado.edicion !== 'cpp17' || !mezclados(estado),
    },
    {
      nombre: 'nadie cambia una variable mientras otro la usa',
      seCumple: (estado) => choques(estado).length === 0,
      // Es lo que pasa con dos incrementos hasta C++14, y la escena está para verlo.
      exigible: ({ expresion, edicion }) => expresion !== 'dos-incrementos' || edicion === 'cpp17',
    },
  ],
};
