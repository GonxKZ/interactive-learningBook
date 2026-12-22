/** Los datos que se mueven en un ciclo: del banco a la operación, por un atajo, entre MEM y la memoria y a su registro. */
import { codigoDe, enLaEtapa, idDePalabra, idDeRegistro } from '#dominio/laboratorios/lab02/canal/cauce.ts';
import { hexadecimal } from '#dominio/laboratorios/lab02/canal/relato.ts';
import type {
  EstadoDeCanal,
  InstruccionEnVuelo,
  SucesoDeCanal,
} from '#dominio/laboratorios/lab02/canal/tipos.ts';
import { destinoDe } from '#dominio/laboratorios/lab02/comun/riscv/instrucciones.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { atajosDe, escrito } from './geometria.ts';

/** Lo que se leyó del banco se coge al empezar el ciclo. Lo que llega por un atajo, después de que baje la que lo usa. */
const DEL_BANCO = [0, 0.55] as const;
const POR_UN_ATAJO = [0.45, 0.95] as const;
const AL_ALMACEN = [0.4, 0.95] as const;

/** La que acaba de operar con lo que traía del banco. */
function lecturas({ etapas }: EstadoDeCanal, anterior: EstadoDeCanal): readonly Viaje[] {
  return (['id', 'ex'] as const).flatMap((etapa) => {
    const instruccion = enLaEtapa(etapas, etapa);
    if (instruccion === null || instruccion.efecto === null || yaHabiaOperado(anterior, instruccion))
      return [];
    return instruccion.entradas.flatMap((entrada, cual) =>
      entrada?.origen === 'banco'
        ? [
            {
              desde: idDeRegistro(entrada.registro),
              hacia: `inst-${instruccion.id}/${cual === 0 ? 'a' : 'b'}`,
              que: escrito(entrada.registro, entrada.usado),
              tramo: DEL_BANCO,
            },
          ]
        : [],
    );
  });
}

const yaHabiaOperado = ({ etapas }: EstadoDeCanal, { id }: InstruccionEnVuelo): boolean => {
  const enId = enLaEtapa(etapas, 'id');
  return enId?.id === id && enId.efecto !== null;
};

function enMemoria(estado: EstadoDeCanal): readonly Viaje[] {
  const instruccion = enLaEtapa(estado.etapas, 'mem');
  const { efecto, parada, resultado } = instruccion ?? { efecto: null, parada: null, resultado: null };
  if (instruccion === null || parada !== null) return [];
  if (efecto?.tipo === 'carga' && resultado !== null) {
    const destino = destinoDe(codigoDe(estado, instruccion.indice));
    return [
      {
        desde: idDePalabra(efecto.direccion),
        hacia: `inst-${instruccion.id}/resultado`,
        que: escrito(destino ?? { banco: 'x' }, resultado),
        tramo: AL_ALMACEN,
      },
    ];
  }
  if (efecto?.tipo !== 'almacenamiento') return [];
  const [, dato] = instruccion.entradas;
  return [
    {
      desde: `inst-${instruccion.id}/${dato === null ? 'a' : 'b'}`,
      hacia: idDePalabra(efecto.direccion),
      que: dato === null ? String(efecto.valor) : escrito(dato.registro, efecto.valor),
      tramo: AL_ALMACEN,
    },
  ];
}

function alBanco(estado: EstadoDeCanal): readonly Viaje[] {
  const instruccion = enLaEtapa(estado.etapas, 'wb');
  const destino = instruccion === null ? null : destinoDe(codigoDe(estado, instruccion.indice));
  if (
    instruccion === null ||
    destino === null ||
    instruccion.resultado === null ||
    instruccion.parada !== null
  )
    return [];
  return [
    {
      desde: `inst-${instruccion.id}/resultado`,
      hacia: idDeRegistro(destino),
      que: escrito(destino, instruccion.resultado),
      tramo: AL_ALMACEN,
    },
  ];
}

export function viajes({
  sucesos,
  anterior,
  estado,
}: {
  readonly sucesos: readonly SucesoDeCanal[];
  readonly anterior: EstadoDeCanal;
  readonly estado: EstadoDeCanal;
}): readonly Viaje[] {
  // En un salto de muchos ciclos no hay trayectos que enseñar: solo el estado al que se llega.
  if (!sucesos.some(({ tipo }) => tipo === 'ciclo')) return [];
  const saltos = sucesos.flatMap((suceso): readonly Viaje[] => {
    const salto = suceso.tipo === 'salto' ? enLaEtapa(anterior.etapas, suceso.etapa) : null;
    return suceso.tipo === 'salto' && salto !== null
      ? [{ desde: `inst-${salto.id}/resultado`, hacia: 'etapa-if', que: hexadecimal(suceso.destino) }]
      : [];
  });
  const atajos = atajosDe(estado).map(({ pieza, valor }): Viaje => ({
    desde: 'adelantamiento',
    hacia: pieza,
    que: valor,
    tramo: POR_UN_ATAJO,
  }));
  return [...lecturas(estado, anterior), ...atajos, ...saltos, ...enMemoria(estado), ...alBanco(estado)];
}
