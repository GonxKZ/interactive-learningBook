/** Los datos que se mueven en un ciclo: de la que acaba a las que lo esperaban, entre la cola y la memoria, y los nombres. */
import {
  idDeFisico,
  idDeInstruccion,
  idDelNombre,
  idDePalabra,
} from '#dominio/laboratorios/lab02/fuera-de-orden/nucleo.ts';
import { nombreDeFisico } from '#dominio/laboratorios/lab02/fuera-de-orden/relato.ts';
import type {
  EstadoDeNucleo,
  Fuente,
  SucesoDeNucleo,
} from '#dominio/laboratorios/lab02/fuera-de-orden/tipos.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { escrito } from './geometria.ts';

/** Primero corre el valor hasta quien lo espera, y después se reparten los registros nuevos. */
const EL_VALOR = [0.05, 0.6] as const;
const A_LA_MEMORIA = [0.2, 0.8] as const;
const EL_NOMBRE = [0.5, 0.95] as const;

const estaListo = ({ fisicos }: EstadoDeNucleo, { registro, fisico }: Fuente): boolean =>
  fisicos[registro.banco][fisico]?.listo ?? true;

/** El valor que acaba de salir va a su registro físico y a los operandos que lo estaban esperando. */
function resultados(anterior: EstadoDeNucleo, estado: EstadoDeNucleo): readonly Viaje[] {
  return anterior.enVuelo.flatMap((una) => {
    const { destino } = una;
    if (destino === null || estaListo(anterior, destino) || !estaListo(estado, destino)) return [];
    const { banco } = destino.registro;
    const que = escrito(banco, estado.fisicos[banco][destino.fisico]?.valor ?? 0);
    const desde = `${idDeInstruccion(una)}/destino`;
    const esperaban = estado.enVuelo.flatMap((otra) =>
      otra.fase === 'buscada'
        ? []
        : otra.fuentes.flatMap((fuente, cual) =>
            fuente !== null && idDeFisico(fuente) === idDeFisico(destino)
              ? [`${idDeInstruccion(otra)}/${cual === 0 ? 'a' : 'b'}`]
              : [],
          ),
    );
    return [idDeFisico(destino), ...esperaban].map((hacia) => ({ desde, hacia, que, tramo: EL_VALOR }));
  });
}

/** Un almacenamiento que se retira escribe en la memoria, y otro que sigue en la cola le da su dato a una carga. */
function porLaMemoria(suceso: SucesoDeNucleo): readonly Viaje[] {
  if (suceso.tipo === 'escritura')
    return [
      {
        desde: `cola-${suceso.quien.id}`,
        hacia: idDePalabra(suceso.direccion),
        que: String(suceso.valor),
        tramo: A_LA_MEMORIA,
      },
    ];
  return [];
}

function deLaCola(suceso: SucesoDeNucleo, estado: EstadoDeNucleo): readonly Viaje[] {
  if (suceso.tipo !== 'carga' || suceso.del === null) return [];
  const { del, quien } = suceso;
  const escribe = estado.enVuelo.find(({ id }) => id === del.id)?.efecto;
  return escribe?.tipo === 'almacenamiento'
    ? [
        {
          desde: `cola-${del.id}`,
          hacia: `cola-${quien.id}`,
          que: String(escribe.valor),
          tramo: A_LA_MEMORIA,
        },
      ]
    : [];
}

/** Un registro libre pasa a ser el de un nombre. */
function renombrados(suceso: SucesoDeNucleo): readonly Viaje[] {
  if (suceso.tipo !== 'renombra' || suceso.destino === null) return [];
  const { destino } = suceso;
  return [
    {
      desde: `libres-${destino.registro.banco}`,
      hacia: idDelNombre(destino.registro),
      que: nombreDeFisico(destino),
      tramo: EL_NOMBRE,
    },
  ];
}

export function viajes({
  sucesos,
  anterior,
  estado,
}: {
  readonly sucesos: readonly SucesoDeNucleo[];
  readonly anterior: EstadoDeNucleo;
  readonly estado: EstadoDeNucleo;
}): readonly Viaje[] {
  // En un salto de muchos ciclos no hay trayectos que enseñar: solo el estado al que se llega.
  if (!sucesos.some(({ tipo }) => tipo === 'ciclo')) return [];
  return [
    ...resultados(anterior, estado),
    ...sucesos.flatMap((suceso) => [
      ...porLaMemoria(suceso),
      ...deLaCola(suceso, estado),
      ...renombrados(suceso),
    ]),
  ];
}
