/**
 * Una maleta que se le da a `mostrador`, y lo que hace el compilador con ella en cada parada: qué vale `T`, qué es el
 * parámetro, si se liga y cómo le llega a `facturar`.
 */
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { examinar, primerNivel } from './piezas.ts';
import { escribir, hayDos, LO_QUE_SE_PASA, MOLDES } from './reglas.ts';
import { describirFase, narrar } from './textos.ts';
import { fasesDe, vacia, viajeDe } from './viaje.ts';

const siguienteFase = (estado: Estado) => fasesDe(estado)[estado.hechas] ?? null;

function reducir(estado: Estado): Transicion<Estado, Suceso> {
  const fase = siguienteFase(estado);
  if (fase === null) return { estado, sucesos: [{ tipo: 'acabada' }] };
  const { argumento, parametro, entrega } = estado;
  return {
    estado: { ...estado, hechas: estado.hechas + 1 },
    sucesos: [{ tipo: 'hecha', fase, configuracion: { argumento, parametro, entrega } }],
  };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-colapsador-de-referencias',
  iniciar: ({ argumento, parametro, entrega }) => ({ argumento, parametro, entrega, hechas: 0 }),
  reducir,
  siguiente: (estado) => (siguienteFase(estado) === null ? null : { tipo: 'seguir' }),
  describir: (_, estado) => {
    const fase = siguienteFase(estado);
    return fase === null ? 'No queda nada por hacer' : describirFase(fase, estado);
  },
  narrar,
  piezas: primerNivel,
  examinar,
  invariantes: [
    {
      nombre: 'nunca queda una referencia a una referencia',
      seCumple: ({ argumento, parametro }) => {
        const { t, parametro: tipo } = viajeDe({ argumento, parametro, entrega: null });
        const molde = MOLDES[parametro];
        return !hayDos(t, molde) || tipo.ref === Math.min(t.ref, molde.ref);
      },
    },
    {
      nombre: 'lo que es constante no se vacía',
      seCumple: (estado) => !(LO_QUE_SE_PASA[estado.argumento].constante && vacia(estado)),
    },
    {
      nombre: 'nadie vacía una variable sin permiso de quien llama',
      seCumple: (estado) => !(LO_QUE_SE_PASA[estado.argumento].esVariable && vacia(estado)),
      // Con `std::move` pasa, y también con `std::forward` si el parámetro es `T&`.
      exigible: ({ parametro, entrega }) =>
        entrega !== 'move' && !(entrega === 'forward' && parametro === 'T&'),
    },
  ],
};

/** Cómo se queda el parámetro, para las preguntas. */
export const escribirParametro = (estado: Estado): string => escribir(viajeDe(estado).parametro);
