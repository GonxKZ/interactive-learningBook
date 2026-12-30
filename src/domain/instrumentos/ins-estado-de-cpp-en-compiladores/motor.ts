/** Subir de versión un compilador y ver qué novedades de C++26 llegan con ella. */
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { COMPILADORES, VERSIONES } from './estado.ts';
import type { Accion, Compilador, Configuracion, Estado, Suceso } from './estado.ts';
import { comoEsta, lasDeLosDos, lasQueTiene, NOVEDADES } from './novedades.ts';
import type { Como } from './novedades.ts';
import { examinar, losQueSeMiran, primerNivel } from './piezas.ts';
import { describirAccion, narrar, NOMBRE } from './textos.ts';

const opciones = (estado: Estado): readonly Accion[] =>
  losQueSeMiran(estado)
    .filter((cual) => estado[cual] < VERSIONES[cual].ultima)
    .map((cual) => ({ tipo: 'subir', cual }));

/** Si nadie elige, sube el que tenga menos. */
function siguiente(estado: Estado): Accion | null {
  const cuantas = (cual: Compilador): number => lasQueTiene(cual, estado[cual]).length;
  return opciones(estado).toSorted((una, otra) => cuantas(una.cual) - cuantas(otra.cual))[0] ?? null;
}

const estaAsi = (cual: Compilador, version: number, id: string, como: Como): boolean =>
  NOVEDADES.some((uno) => uno.id === id && comoEsta(cual, version, uno) === como);

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-estado-de-cpp-en-compiladores',
  iniciar: ({ gcc, clang, sube }) => ({ gcc, clang, sube, llegan: [] }),
  reducir: (estado, { cual }) => {
    const version = estado[cual] + 1;
    if (version > VERSIONES[cual].ultima || !losQueSeMiran(estado).includes(cual)) {
      return {
        estado,
        sucesos: [{ tipo: 'no-procede', motivo: `No hay más versiones de ${NOMBRE[cual]} en la tabla.` }],
      };
    }
    // También cuenta la que estaba a medias y llega entera.
    const llegan = NOVEDADES.filter(
      (uno) => comoEsta(cual, version, uno) !== comoEsta(cual, version - 1, uno),
    ).map(({ id }) => id);
    const despues: Estado = { ...estado, [cual]: version, llegan };
    const [antes, ahora] = [lasDeLosDos(estado).length, lasDeLosDos(despues).length];
    return {
      estado: despues,
      sucesos: [
        {
          tipo: 'subida',
          cual,
          version,
          llegan,
          aMedias: llegan.filter((id) => estaAsi(cual, version, id, 'a medias')),
          completan: llegan.filter((id) => estaAsi(cual, version - 1, id, 'a medias')),
          tiene: lasQueTiene(cual, version).length,
          comunes: estado.sube === 'los-dos' ? { cuantas: ahora, mas: ahora !== antes } : null,
        },
      ],
    };
  },
  siguiente,
  alternativas: opciones,
  describir: describirAccion,
  narrar,
  piezas: primerNivel,
  examinar,
  invariantes: [
    {
      nombre: 'las versiones son de las que salen en las tablas',
      seCumple: (estado) =>
        COMPILADORES.every(
          (cual) => estado[cual] >= VERSIONES[cual].primera && estado[cual] <= VERSIONES[cual].ultima,
        ),
    },
    {
      nombre: 'lo que acaba de llegar lo tiene alguno',
      seCumple: (estado) =>
        estado.llegan.every((id) =>
          losQueSeMiran(estado).some((cual) => lasQueTiene(cual, estado[cual]).some((uno) => uno.id === id)),
        ),
    },
  ],
};
