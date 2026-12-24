/** Lo que se mueve en un paso: el número de un registro al renombrar, y los valores al empezar, acabar y retirarse. */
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
  const nombres = [...new Set(programa[cual]?.lee ?? [])];
  const busca = nombres.map((leido): Viaje => ({
    desde: idDeNombre(leido),
    hacia: instruccion,
    que: registro(lee[programa[cual]?.lee.indexOf(leido) ?? 0] ?? 0),
    tramo: leeAntes ? AL_PRINCIPIO : AL_FINAL,
  }));
  if (nombre === null || destino === null || sustituye === null) return busca;
  const que = registro(destino);
  return [
    ...busca,
    { desde: 'libres', hacia: instruccion, que, tramo: leeAntes ? EN_MEDIO : AL_PRINCIPIO },
    { desde: instruccion, hacia: idDeNombre(nombre), que, tramo: leeAntes ? AL_FINAL : EN_MEDIO },
  ];
}

/** En cada ciclo se retira, se acaba y se empieza, por ese orden. */
function alPasarElCiclo(
  { acaban, sueltan, empiezan }: Suceso & { tipo: 'ciclo' },
  { instrucciones, registros }: Estado,
): readonly Viaje[] {
  const valor = (cual: number): string => String(registros[cual - 1]?.valor ?? 0);
  return [
    ...sueltan.map((cual): Viaje => ({
      desde: idDeRegistro(cual),
      hacia: 'libres',
      que: registro(cual),
      tramo: AL_PRINCIPIO,
    })),
    ...acaban.flatMap((lugar): readonly Viaje[] => {
      const destino = instrucciones[lugar]?.destino ?? null;
      return destino === null
        ? []
        : [
            {
              desde: idDeInstruccion(lugar),
              hacia: idDeRegistro(destino),
              que: valor(destino),
              tramo: EN_MEDIO,
            },
          ];
    }),
    ...empiezan.flatMap((lugar) =>
      [...new Set(instrucciones[lugar]?.lee ?? [])].map((cual): Viaje => ({
        desde: idDeRegistro(cual),
        hacia: idDeInstruccion(lugar),
        que: valor(cual),
        tramo: AL_FINAL,
      })),
    ),
  ];
}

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
