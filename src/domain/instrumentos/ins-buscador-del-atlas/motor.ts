/** Una clave como las de las plantas: se contesta a lo que se ve y van quedando menos. */
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { caminoHasta, nodoEn, oficiosDe, oficiosDesde } from './clave.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { CLAVE, FUERA, LINEAS } from './oficios.ts';
import { examinar, primerNivel } from './piezas.ts';
import { narrar } from './textos.ts';

const opciones = (estado: Estado): readonly Accion[] => {
  const nodo = nodoEn(estado);
  return typeof nodo === 'string' ? [] : nodo.respuestas.map((_, cual) => ({ tipo: 'contestar', cual }));
};

/** Con una línea delante, la respuesta que le toca. Sin ella, o si ya se ha contestado mal, la primera. */
function siguiente(estado: Estado): Accion | null {
  const todas = opciones(estado);
  const { simbolo, problema, camino } = estado;
  const bueno = problema === null ? null : caminoHasta(LINEAS[problema].es, CLAVE[simbolo]);
  const vaBien = bueno !== null && camino.every((cual, i) => cual === bueno[i]);
  return todas[vaBien ? (bueno[camino.length] ?? 0) : 0] ?? null;
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-buscador-del-atlas',
  iniciar: ({ simbolo, problema }) => ({ simbolo, problema, camino: [] }),
  reducir: (estado, { cual }) => {
    const nodo = nodoEn(estado);
    if (typeof nodo === 'string') {
      return { estado, sucesos: [{ tipo: 'no-procede', motivo: 'Ya ha salido uno.' }] };
    }
    const respuesta = nodo.respuestas[cual];
    if (respuesta === undefined) {
      return {
        estado,
        sucesos: [{ tipo: 'no-procede', motivo: 'Esa pregunta no tiene tantas respuestas.' }],
      };
    }
    const { dice, sigue } = respuesta;
    const quedan = oficiosDesde(sigue);
    const sale = typeof sigue === 'string' ? sigue : null;
    const { problema } = estado;
    return {
      estado: { ...estado, camino: [...estado.camino, cual] },
      sucesos: [
        {
          tipo: 'contestada',
          pregunta: nodo.pregunta,
          dice,
          fuera: oficiosDesde(nodo).filter((uno) => !quedan.includes(uno)),
          quedan: quedan.length,
          sale,
          problema,
          acierta: sale === null || problema === null ? null : sale === LINEAS[problema].es,
        },
      ],
    };
  },
  siguiente,
  alternativas: opciones,
  describir: ({ cual }, estado) => {
    const nodo = nodoEn(estado);
    return typeof nodo === 'string'
      ? 'No queda ninguna pregunta'
      : (nodo.respuestas[cual]?.dice ?? 'Otra cosa');
  },
  narrar,
  piezas: primerNivel,
  examinar,
  invariantes: [
    {
      nombre: 'cada respuesta es una de las que hay',
      seCumple: ({ simbolo, camino }) =>
        camino.every((cual, i) => {
          const nodo = nodoEn({ simbolo, camino: camino.slice(0, i) });
          return typeof nodo !== 'string' && nodo.respuestas[cual] !== undefined;
        }),
    },
    {
      nombre: 'queda alguno de este símbolo, o se ha salido del atlas',
      seCumple: (estado) => {
        const nodo = nodoEn(estado);
        const quedan = oficiosDesde(nodo);
        const suyos = oficiosDe(estado.simbolo);
        return (nodo === FUERA) === (quedan.length === 0) && quedan.every((uno) => suyos.includes(uno));
      },
    },
  ],
};
