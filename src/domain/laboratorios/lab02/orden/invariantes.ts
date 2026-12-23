/** Lo que promete el modelo, comprobado en cada paso. */
import type { Invariante } from '#dominio/laboratorios/nucleo/motor.ts';
import { invariantes as deLaCoherencia } from '../coherencia/invariantes.ts';
import { configuracionDeCaches } from './caches.ts';
import { finalesImaginables, mismoFinal } from './modelo.ts';
import type { Estado } from './tipos.ts';

/** Si las cachés cumplen todo lo que se les exige en su propia mesa. */
function lasCachesEstanDeAcuerdo({ configuracion, caches }: Estado): boolean {
  if (caches === null) return true;
  const suConfiguracion = configuracionDeCaches(configuracion);
  const comoEnSuMesa = {
    configuracion: suConfiguracion,
    sistema: caches,
    empezadas: [],
    turnos: [],
    leido: [],
    casillas: [],
  };
  return deLaCoherencia.every(({ seCumple }) => seCumple(comoEnSuMesa));
}

export const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'en cada búfer las escrituras esperan en el orden de su programa',
    seCumple: ({ maquina }) =>
      maquina.nucleos.every(({ bufer }) =>
        bufer.every(
          ({ instruccion }, sitio) => sitio === 0 || instruccion > (bufer[sitio - 1]?.instruccion ?? 0),
        ),
      ),
  },
  {
    nombre: 'sin búferes, ninguna escritura espera',
    seCumple: ({ configuracion, maquina }) =>
      configuracion.modelo === 'tso' || maquina.nucleos.every(({ bufer }) => bufer.length === 0),
  },
  {
    nombre: 'una lectura solo da un 0 o algo que alguien ha escrito en esa variable',
    seCumple: ({ configuracion, maquina }) =>
      maquina.nucleos.every(({ registros }) =>
        registros.every((lectura) => {
          if (lectura === null) return true;
          if (lectura.escritura === null) return lectura.valor === 0;
          const { nucleo, instruccion } = lectura.escritura;
          const suya = configuracion.programas[nucleo]?.[instruccion];
          return (
            (suya?.tipo === 'escribir' || suya?.tipo === 'intercambiar') &&
            suya.variable === lectura.variable &&
            suya.valor === lectura.valor
          );
        }),
      ),
  },
  {
    nombre: 'las cachés están siempre de acuerdo, haya lo que haya en los búferes',
    seCumple: lasCachesEstanDeAcuerdo,
  },
  {
    nombre: 'lo que dan las cachés es lo último que ha salido de un búfer',
    seCumple: ({ maquina, caches }) =>
      caches === null ||
      caches.vigente.every(({ valor }, variable) => valor === (maquina.visibles[variable]?.valor ?? 0)),
  },
  {
    nombre: 'todos los finales conseguidos tienen su hueco en el tablero',
    seCumple: ({ configuracion, conseguidos }) => {
      const huecos = finalesImaginables(configuracion);
      return conseguidos.every((final) => huecos.some((hueco) => mismoFinal(hueco, final)));
    },
  },
];
