/** Dos cosas que hacen las versiones de las partículas: repartirlas en celdas y sumar empujones por carriles. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { empujar } from '#dominio/particulas/modelo.ts';
import { f32 } from '#dominio/particulas/binario32.ts';
import {
  darUnaVuelta,
  describirCarriles,
  examinarCarriles,
  iniciarCarriles,
  narrarCarriles,
  RAICES_DE_CARRILES,
  vueltasDe,
} from './carriles.ts';
import type { ConfiguracionDeCarriles, EstadoDeCarriles, SucesoDeCarriles } from './carriles.ts';
import {
  describirReparto,
  examinarReparto,
  iniciarReparto,
  narrarReparto,
  raicesDeReparto,
  repartir,
} from './reparto.ts';
import type { ConfiguracionDeReparto, EstadoDeReparto, SucesoDeReparto } from './reparto.ts';

export type Configuracion = ConfiguracionDeReparto | ConfiguracionDeCarriles;
export type Estado = EstadoDeReparto | EstadoDeCarriles;
export interface Accion {
  readonly tipo: 'avanza';
}
export type Suceso = (SucesoDeReparto | SucesoDeCarriles | { readonly tipo: 'nada' }) & {
  readonly piezas: readonly IdPieza[];
};

const raices = (estado: Estado): readonly IdPieza[] =>
  estado.que === 'repartir' ? raicesDeReparto(estado) : RAICES_DE_CARRILES;

const examinar = (estado: Estado, id: IdPieza): PiezaViva | null =>
  estado.que === 'repartir' ? examinarReparto(estado, id) : examinarCarriles(estado, id);

const todas = (estado: Estado): readonly IdPieza[] =>
  raices(estado).flatMap((id) => [id, ...(examinar(estado, id)?.partes ?? [])]);

function reducir(antes: Estado): Transicion<Estado, Suceso> {
  const { estado, suceso } = antes.que === 'repartir' ? repartir(antes) : darUnaVuelta(antes);
  if (suceso === null) return { estado: antes, sucesos: [{ tipo: 'nada', piezas: [] }] };
  const piezas = todas(estado).filter((id) => haCambiado(examinar(antes, id), examinar(estado, id)));
  return { estado, sucesos: [{ ...suceso, piezas }] };
}

function narrar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'nada':
      return 'No queda nada que hacer.';
    case 'vuelta':
      return narrarCarriles(suceso);
    case 'cuenta':
    case 'acumula':
    case 'pone':
      return narrarReparto(suceso);
  }
}

/** Lo que tendría que haber recibido cada una hasta ahora, sumando las vecinas de una en una. */
function sumasDeUnaEnUna({
  particulas,
  desde,
  sumas,
  registros,
  vecinas,
  vuelta,
}: EstadoDeCarriles): readonly {
  readonly fx: number;
  readonly fy: number;
}[] {
  return sumas.map((_, lugar) => {
    const sitio = desde + lugar;
    const registro = registros.findLastIndex((primera) => sitio >= primera);
    const pasadas = Math.max(0, Math.min(vecinas.length, vuelta - registro * vecinas.length));
    const una = particulas[sitio];
    let fx = 0;
    let fy = 0;
    for (const j of vecinas.slice(0, pasadas)) {
      const otra = particulas[j];
      const empuje = una === undefined || otra === undefined || j === sitio ? null : empujar(una, otra);
      if (empuje === null) continue;
      fx = f32(fx + empuje.fx);
      fy = f32(fy + empuje.fy);
    }
    return { fx, fy };
  });
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-particulas-versiones',
  iniciar: (configuracion) =>
    configuracion.que === 'repartir' ? iniciarReparto(configuracion) : iniciarCarriles(configuracion),
  reducir,
  siguiente: (estado) =>
    (estado.que === 'repartir' ? estado.fase === 'hecho' : estado.vuelta >= vueltasDe(estado))
      ? null
      : { tipo: 'avanza' },
  describir: (_, estado) =>
    estado.que === 'repartir' ? describirReparto(estado) : describirCarriles(estado),
  narrar: (suceso) => ({ texto: narrar(suceso), piezas: suceso.piezas }),
  piezas: raices,
  examinar,
  invariantes: [
    {
      nombre: 'mientras se cuenta, las cuentas suman las partículas que han pasado',
      seCumple: (estado) => {
        if (estado.que !== 'repartir' || estado.fase !== 'contar') return true;
        const contadas = estado.cuentas.flat().reduce((total, una) => total + una, 0);
        return contadas === Math.min(estado.cuantas, estado.hecho * estado.hilos);
      },
    },
    {
      nombre: 'dentro de cada celda, las partículas siguen en el orden en que llegaron',
      seCumple: (estado) => {
        if (estado.que !== 'repartir') return true;
        const puestas = estado.sitios.filter((una) => una !== null);
        return puestas.every((una, lugar) => {
          const anterior = puestas[lugar - 1];
          if (anterior === undefined) return true;
          const [suya = 0, otra = 0] = [estado.celdas[una], estado.celdas[anterior]];
          return suya > otra || (suya === otra && una > anterior);
        });
      },
    },
    {
      nombre: 'cada carril suma lo mismo que si pasaran las vecinas de una en una',
      seCumple: (estado) => {
        if (estado.que !== 'empujar') return true;
        const deUnaEnUna = sumasDeUnaEnUna(estado);
        return estado.sumas.every(({ fx, fy }, lugar) => {
          const suya = deUnaEnUna[lugar];
          return fx === suya?.fx && fy === suya.fy;
        });
      },
    },
  ],
};
