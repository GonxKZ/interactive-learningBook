/** Lo que tiene que ser cierto en la mesa `lab02/cache` pase lo que pase. */
import type { Invariante } from '#dominio/laboratorios/nucleo/motor.ts';
import { conjuntosDe } from '../comun/cache.ts';
import type { EstadoDeNivel, Nivel } from '../comun/cache.ts';
import { copiaDe, datosPorLinea } from './datos.ts';
import { prepararPrograma } from './programas.ts';
import type { CarrilConfigurado, EstadoDeCarril, EstadoDeMesa } from './tipos.ts';

type Comprobacion = (configurado: CarrilConfigurado, carril: EstadoDeCarril) => boolean;

/** Si algo se cumple en todos los programas que hay en la mesa. */
const enCadaCarril =
  (comprobar: Comprobacion) =>
  ({ configuracion, carriles }: EstadoDeMesa): boolean =>
    configuracion.carriles.every((configurado, indice) => {
      const carril = carriles[indice];
      return carril !== undefined && comprobar(configurado, carril);
    });

function lineasDentro(
  nivel: Nivel,
  { conjuntos }: EstadoDeNivel,
): readonly { linea: number; sucia: boolean }[] {
  return conjuntos.flatMap(({ vias }, conjunto) =>
    vias.flatMap((via) =>
      via === null ? [] : [{ linea: via.etiqueta * conjuntosDe(nivel) + conjunto, sucia: via.sucia }],
    ),
  );
}

/** Entre dos accesos, cuando no hay nada de camino. */
const enReposo =
  (comprobar: Comprobacion): Comprobacion =>
  (configurado, carril) =>
    carril.enCurso !== null || comprobar(configurado, carril);

export const invariantes: readonly Invariante<EstadoDeMesa>[] = [
  {
    nombre: 'cada lectura recibe lo último que se escribió en esa dirección',
    seCumple: enCadaCarril((_, { ultimo }) => ultimo === null || ultimo.leido === ultimo.esperado),
  },
  {
    nombre: 'una línea no está dos veces en el mismo nivel',
    seCumple: enCadaCarril(({ cache }, carril) =>
      cache.niveles.every((nivel, indice) => {
        const estado = carril.cache.niveles[indice];
        if (estado === undefined) return false;
        const lineas = lineasDentro(nivel, estado).map(({ linea }) => linea);
        return new Set(lineas).size === lineas.length;
      }),
    ),
  },
  {
    nombre: 'si una línea está limpia en todos los niveles, la memoria tiene lo mismo que la caché',
    seCumple: enCadaCarril(
      enReposo((configurado, { cache, datos }) => {
        const { niveles } = configurado.cache;
        const reparto = datosPorLinea(prepararPrograma(configurado.programa), niveles[0].bytesPorLinea);
        const dentro = niveles.flatMap((nivel, indice) => {
          const estado = cache.niveles[indice];
          return estado === undefined
            ? []
            : lineasDentro(nivel, estado).map((presente) => ({ ...presente, indice }));
        });
        const sucias = new Set(dentro.flatMap(({ linea, sucia }) => (sucia ? [linea] : [])));
        return dentro.every(({ linea, indice }) => {
          if (sucias.has(linea)) return true;
          const copia = copiaDe(datos, indice, linea);
          return (
            copia !== null &&
            (reparto.get(linea) ?? []).every(
              (celda, posicion) => copia.valores[posicion] === datos.memoria[celda],
            )
          );
        });
      }),
    ),
  },
  {
    nombre: 'los aciertos y los fallos suman todos los accesos',
    seCumple: enCadaCarril(
      enReposo((_, { marcas, cache }) => {
        const fallos = marcas.filter((marca) => marca !== 'acierto').length;
        return marcas.length === cache.cuentas.accesos && fallos === cache.cuentas.fallos;
      }),
    ),
  },
];
