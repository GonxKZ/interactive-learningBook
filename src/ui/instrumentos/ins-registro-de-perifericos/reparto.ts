/** Cuánto sitio hay que guardar en el dibujo, para que no cambie de alto de un paso a otro, y qué viaja en cada paso. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import {
  claveDeExterno,
  loQueHay,
  ordenActual,
  ordenesDe,
} from '#dominio/instrumentos/ins-registro-de-perifericos/estado.ts';
import type {
  Acceso,
  Configuracion,
  Estado,
  Externo,
  Suceso,
} from '#dominio/instrumentos/ins-registro-de-perifericos/estado.ts';
import { elByte } from '#dominio/instrumentos/ins-registro-de-perifericos/palabras.ts';
import { enCifras, loQueVale } from '#dominio/instrumentos/ins-registro-de-perifericos/programa.ts';
import type { Registro } from '#dominio/instrumentos/ins-registro-de-perifericos/programa.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

const lee = ({ hace }: { readonly hace: string }): boolean => hace === 'leer' || hace === 'preguntar';

/** Los registros de los que el procesador llegará a tener copia, en el orden en que los lee. */
export const registrosQueLee = (estado: Estado): readonly Registro[] => [
  ...new Set(
    ordenesDe(estado)
      .filter(lee)
      .map(({ registro }) => registro),
  ),
];

/** Cuántas casillas hará falta guardar en el bus. Una espera ocupa dos: los ceros con su cuenta y lo que la acaba. */
export const casillasDelBus = (estado: Estado): number =>
  ordenesDe(estado).reduce((suma, { hace }) => suma + (hace === 'preguntar' ? 2 : 1), 0);

/** Un acceso viejo, en lo que cabe en una casilla: sube al procesador o baja al periférico, y a qué registro. */
export const enLetraYFlecha = ({
  hace,
  registro,
  veces,
}: Pick<Acceso, 'hace' | 'registro' | 'veces'>): string =>
  `${hace === 'leer' ? '↑' : '↓'}${registro.charAt(0)}${veces > 1 ? `×${veces}` : ''}`;

/** Lo que hace alguien de fuera, en lo que cabe en una casilla. */
export const enCorto = (suceso: Externo): string => {
  switch (suceso.tipo) {
    case 'enciende':
      return `LUCES |= ${enCifras(suceso.bits)}`;
    case 'avisa':
      return `pata ${suceso.pata}`;
    case 'letra':
      return elByte(suceso.letra).replace(/^(?:la|el) /u, '');
  }
};

export interface DeFuera {
  readonly id: IdPieza;
  readonly que: string;
  /** Si todavía no ha ocurrido. */
  readonly porLlegar: boolean;
}

/** Lo que estaba previsto al empezar y lo que haya añadido el lector, haya ocurrido ya o no. */
export function loDeFuera({ porLlegar }: Estado, { fuera }: Configuracion): readonly DeFuera[] {
  const quedan = new Set(porLlegar.map(({ suceso }) => claveDeExterno(suceso)));
  const todos = new Map([...fuera, ...porLlegar].map(({ suceso }) => [claveDeExterno(suceso), suceso]));
  return [...todos].map(([clave, suceso]) => ({
    id: `fuera/${clave}`,
    que: enCorto(suceso),
    porLlegar: quedan.has(clave),
  }));
}

export const piezaDelRegistro = (registro: Registro): IdPieza => registro.toLowerCase();

const adonde = (suceso: Externo): Omit<Viaje, 'desde'> => {
  switch (suceso.tipo) {
    case 'enciende':
      return { hacia: 'luces', que: loQueVale('LUCES', suceso.bits) };
    case 'avisa':
      return { hacia: 'avisos', que: `pata ${suceso.pata}` };
    case 'letra':
      return { hacia: 'dato', que: loQueVale('DATO', suceso.letra) };
  }
};

/** Los números que van del periférico al procesador o al revés, y lo que entra de fuera. */
export function viajes({
  sucesos,
  anterior,
}: {
  readonly sucesos: readonly Suceso[];
  readonly anterior: Estado;
}): readonly Viaje[] {
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    switch (suceso.tipo) {
      case 'lee':
      case 'pregunta': {
        const registro = piezaDelRegistro(suceso.registro);
        const valor = suceso.tipo === 'lee' ? suceso.valor : loQueHay(anterior, suceso.registro);
        return [{ desde: registro, hacia: `procesador/${registro}`, que: loQueVale(suceso.registro, valor) }];
      }
      case 'escribe': {
        const registro = piezaDelRegistro(suceso.registro);
        const sentencia = ordenActual(anterior)?.sentencia ?? 0;
        return [
          {
            desde: suceso.conCopia ? `procesador/${registro}` : `programa/sentencia-${sentencia + 1}`,
            hacia: registro,
            que: loQueVale(suceso.registro, suceso.valor),
          },
        ];
      }
      case 'ocurre':
      case 'letra-perdida': {
        const externo: Externo =
          suceso.tipo === 'ocurre' ? suceso.suceso : { tipo: 'letra', letra: suceso.letra };
        const clave = claveDeExterno(externo);
        // Lo que provoca el lector sin que estuviera previsto no sale de ningún sitio del dibujo.
        return anterior.porLlegar.some((previsto) => claveDeExterno(previsto.suceso) === clave)
          ? [{ desde: `fuera/${clave}`, ...adonde(externo) }]
          : [];
      }
      case 'decide':
      case 'atascado':
      case 'terminado':
      case 'imposible':
        return [];
    }
  });
}
