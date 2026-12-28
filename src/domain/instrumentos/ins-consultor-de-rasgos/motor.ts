/** Preguntarle ocho cosas a un tipo, y quitarle lo de fuera para preguntar otra vez. */
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { RASGOS } from './estado.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { examinar, PRIMER_NIVEL } from './piezas.ts';
import { describirAccion, narrar } from './textos.ts';
import { contesta, sinLoDeFuera } from './tipos.ts';

function opciones({ hechas, capas, seQuita }: Estado): readonly Accion[] {
  return [
    ...(hechas < RASGOS.length ? [{ tipo: 'preguntar' } as const] : []),
    ...(seQuita && capas.length > 0 ? [{ tipo: 'quitar' } as const] : []),
  ];
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-consultor-de-rasgos',
  iniciar: ({ base, capas, seQuita }) => ({ base, capas, seQuita, hechas: 0, cambian: [] }),
  reducir: (estado, accion) => {
    const { base, capas, hechas } = estado;
    const tipo = { base, capas };
    if (accion.tipo === 'preguntar') {
      const rasgo = RASGOS[hechas];
      if (rasgo === undefined) {
        return { estado, sucesos: [{ tipo: 'no-procede', motivo: 'Ya ha contestado a las ocho.' }] };
      }
      return {
        estado: { ...estado, hechas: hechas + 1, cambian: [] },
        sucesos: [{ tipo: 'contestada', rasgo, de: tipo, dice: contesta(rasgo, tipo) }],
      };
    }
    const [capa] = capas;
    if (capa === undefined || !estado.seQuita) {
      return { estado, sucesos: [{ tipo: 'no-procede', motivo: 'No hay nada que quitar.' }] };
    }
    const queda = sinLoDeFuera(tipo);
    const cambian = RASGOS.slice(0, hechas).filter(
      (rasgo) => contesta(rasgo, tipo) !== contesta(rasgo, queda),
    );
    return {
      estado: { ...estado, ...queda, cambian },
      sucesos: [{ tipo: 'quitada', capa, queda, cambian }],
    };
  },
  siguiente: (estado) => opciones(estado)[0] ?? null,
  alternativas: opciones,
  describir: describirAccion,
  narrar,
  piezas: () => PRIMER_NIVEL,
  examinar,
  invariantes: [
    {
      nombre: 'una referencia siempre está por fuera',
      seCumple: ({ capas }) =>
        capas.every((capa, i) => i === 0 || (capa !== 'referencia' && capa !== 'de-lo-que-se-va')),
    },
    {
      nombre: 'solo cambian respuestas que ya se han dado',
      seCumple: ({ hechas, cambian }) =>
        hechas >= 0 &&
        hechas <= RASGOS.length &&
        cambian.every((rasgo) => RASGOS.indexOf(rasgo) >= 0 && RASGOS.indexOf(rasgo) < hechas),
    },
  ],
};
