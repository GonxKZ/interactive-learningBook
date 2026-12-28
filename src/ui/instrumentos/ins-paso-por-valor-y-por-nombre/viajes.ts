/** Los números que se mueven en un paso: de la variable que mira el argumento a él, y de él a donde se guarda. */
import { conComa, dondeMira, motor } from '#dominio/instrumentos/ins-paso-por-valor-y-por-nombre/motor.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-paso-por-valor-y-por-nombre/motor.ts';
import type { Viaje } from '../../laboratorio/vista.ts';

export function viajes({
  sucesos,
  anterior,
}: {
  readonly sucesos: readonly Suceso[];
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] {
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'hace') return [];
    const { instruccion, apuntes, destino, valor } = suceso;
    // Los que solo dicen dónde se guarda no llevan ningún número.
    const calculados = apuntes.filter(({ sitio }) => sitio === null);
    const guarda = instruccion.tipo === 'asigna' || instruccion.tipo === 'entra' ? destino : null;
    if (calculados.length === 0)
      return instruccion.tipo === 'asigna' && instruccion.valor.tipo === 'variable' && guarda !== null
        ? [{ desde: `dentro/${instruccion.valor.nombre}`, hacia: guarda, que: conComa(valor) }]
        : [];
    return calculados.flatMap(({ parametro, valor: da }, lugar): readonly Viaje[] => {
      const argumento = `argumentos/${parametro}`;
      const mira = dondeMira(anterior, parametro);
      const [empieza, acaba] = [lugar / calculados.length, (lugar + 1) / calculados.length];
      const medio = guarda === null ? acaba : mira.length === 0 ? empieza : (empieza + acaba) / 2;
      return [
        ...mira.map((desde) => ({
          ...{ desde, hacia: argumento, que: motor.examinar(anterior, desde)?.valor ?? '' },
          tramo: [empieza, medio] as const,
        })),
        ...(guarda === null
          ? []
          : [{ desde: argumento, hacia: guarda, que: conComa(da), tramo: [medio, acaba] as const }]),
      ];
    });
  });
}
