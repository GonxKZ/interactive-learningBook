/** Lo que se puede hacer con la caja y lo que viaja cuando se muda. */
import { particulasDe } from '#dominio/instrumentos/ins-cinco-maneras-de-llegar/caja.ts';
import type { Suceso } from '#dominio/instrumentos/ins-cinco-maneras-de-llegar/caja.ts';
import { mesaDeLasManeras } from '#dominio/instrumentos/ins-cinco-maneras-de-llegar/instrumento.ts';
import type { Accion, Estado } from '#dominio/instrumentos/ins-cinco-maneras-de-llegar/instrumento.ts';
import { mismoDato } from '#dominio/laboratorios/nucleo/datos.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

/** Quitar la primera, la última o `c`, que es la que importa. Lo que ahora no cambiaría nada no se ofrece. */
export function accionesPosibles(estado: Estado): readonly Accion[] {
  const { mundo } = estado;
  const quitables = particulasDe(mundo).flatMap((letra, posicion): readonly Accion[] =>
    letra !== null && (posicion === 0 || letra === 'c' || posicion === mundo.cuantas - 1)
      ? [{ tipo: 'quitar', posicion }]
      : [],
  );
  const todas: readonly Accion[] = [
    { tipo: 'anadir' },
    ...quitables,
    { tipo: 'ordenar' },
    { tipo: 'pedir-otra' },
  ];
  const { reducir } = mesaDeLasManeras.motor;
  return todas.filter((accion) => !mismoDato(reducir(estado, accion).estado, estado));
}

/** Al mudarse, cada partícula se copia de su casilla vieja a la nueva. */
export function viajesDe({
  sucesos,
  estado: { mundo },
}: {
  readonly sucesos: readonly Suceso[];
  readonly estado: Estado;
}): readonly Viaje[] {
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'crece') return [];
    const [viejo, nuevo] = suceso.bloques;
    return particulasDe(mundo)
      .slice(0, suceso.de)
      .flatMap((letra, posicion) =>
        letra === null
          ? []
          : [
              {
                desde: `bloque/${String(viejo)}/${String(posicion)}`,
                hacia: `bloque/${String(nuevo)}/${String(posicion)}`,
                que: letra,
              },
            ],
      );
  });
}
