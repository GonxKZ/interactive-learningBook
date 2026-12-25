/** Lo que se mueve en un paso: los números de los registros al renombrar, y los valores y los registros al pasar un ciclo. */
import type { Estado, Suceso } from '#dominio/instrumentos/ins-renombrador/motor.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { idDeInstruccion, idDeNombre, idDeRegistro } from './geometria.ts';

type Tramo = readonly [number, number];
const AL_PRINCIPIO: Tramo = [0, 0.36];
const EN_MEDIO: Tramo = [0.32, 0.68];
const AL_FINAL: Tramo = [0.64, 1];

const registro = (numero: number): string => `P${numero}`;

/** Los tres pasos del renombrado, en el orden en que los hace esta máquina. */
function alEntrar(
  { cual, nombre, lee, destino, sustituye }: Suceso & { tipo: 'entra' },
  { programa }: Estado,
  { leeAntes }: Estado,
): readonly Viaje[] {
  const instruccion = idDeInstruccion(cual);
  const leidos = programa[cual]?.lee ?? [];
  const busca = leidos.flatMap((leido, lugar): readonly Viaje[] =>
    // Si lee dos veces el mismo nombre, lo busca una.
    leidos.indexOf(leido) !== lugar
      ? []
      : [
          {
            desde: idDeNombre(leido),
            hacia: instruccion,
            que: registro(lee[lugar] ?? 0),
            tramo: leeAntes ? AL_PRINCIPIO : AL_FINAL,
          },
        ],
  );
  if (nombre === null || destino === null || sustituye === null) return busca;
  const que = registro(destino);
  return [
    ...busca,
    { desde: 'libres', hacia: instruccion, que, tramo: leeAntes ? EN_MEDIO : AL_PRINCIPIO },
    { desde: instruccion, hacia: idDeNombre(nombre), que, tramo: leeAntes ? AL_FINAL : EN_MEDIO },
  ];
}

/** Al pasar un ciclo, las que se retiran sueltan un registro y las que acaban dejan su valor en el suyo. */
const alPasarElCiclo = (
  { acaban, sueltan }: Suceso & { tipo: 'ciclo' },
  { instrucciones, registros }: Estado,
): readonly Viaje[] => [
  ...sueltan.map((cual): Viaje => ({
    desde: idDeRegistro(cual),
    hacia: 'libres',
    que: registro(cual),
    tramo: [0, 0.55],
  })),
  ...acaban.flatMap((lugar): readonly Viaje[] => {
    const destino = instrucciones[lugar]?.destino ?? null;
    return destino === null
      ? []
      : [
          {
            desde: idDeInstruccion(lugar),
            hacia: idDeRegistro(destino),
            que: String(registros[destino - 1]?.valor ?? 0),
            tramo: [0.45, 1],
          },
        ];
  }),
];

export function viajes({
  sucesos,
  anterior,
  estado,
}: {
  readonly sucesos: readonly Suceso[];
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] {
  return sucesos.flatMap((suceso) => {
    if (suceso.tipo === 'entra') return alEntrar(suceso, anterior, estado);
    return suceso.tipo === 'ciclo' ? alPasarElCiclo(suceso, estado) : [];
  });
}
