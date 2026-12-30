/**
 * Un armario con doce servidores. De cada uno sale una barra hecha de trozos, uno por cliente, y arriba está la lista que miran los
 * clientes, cortada. Un cliente pinta de su color los suyos en la lista y pone un trozo en cada uno de ellos.
 *
 * Por rondas, cuando se gasta la lista todas las barras miden lo mismo. Si se apaga uno, los trozos de sus clientes se ensanchan en
 * las otras, porque cada cliente manda siempre lo mismo. La raya de arriba abajo es lo que recibe el que más.
 */
import {
  COMO_MUCHO,
  CUANTOS,
  elQueMas,
  elTurnoDe,
  elUltimo,
  enVeces,
  hanLlegado,
  lasCargas,
  loNormal,
  mesaDeSubconjuntos,
  planDe,
  repartoDe,
  SE_APAGAN,
  sePuedeApagar,
  sinNadie,
} from '#dominio/instrumentos/ins-subconjuntos/instrumento.ts';
import type {
  Accion,
  Configuracion,
  Estado,
  Suceso,
} from '#dominio/instrumentos/ins-subconjuntos/instrumento.ts';
import { trozosDe } from '#dominio/instrumentos/ins-subconjuntos/reparto.ts';
import type { Manera } from '#dominio/instrumentos/ins-subconjuntos/reparto.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import './vista.css';

type Props = PropsDeVista<typeof mesaDeSubconjuntos>;
type Con<Claves extends keyof Props> = Pick<Props, Claves>;

/** El color de un cliente: el de su puesto en la ronda. */
const tonoDe = (estado: Estado, cliente: number): number => cliente % trozosDe(planDe(estado));

/* — Lo que está pasando ——————————————————————————————————————————————————————————— */

function loQuePasa(estado: Estado): string {
  const { llegados, apagados, manera } = estado;
  if (llegados === 0) return 'no ha llegado nadie';
  if (apagados === 0) {
    const cliente = elUltimo(estado);
    return manera === 'azar'
      ? `cliente ${cliente}`
      : `cliente ${cliente}, ronda ${elTurnoDe(estado, cliente).ronda}`;
  }
  const sin = sinNadie(estado).length;
  if (sin > 0) return sin === 1 ? '1 cliente sin servidor' : `${sin} clientes sin servidor`;
  if (apagados === 1) return 'apagado el 0';
  return apagados === 2 ? 'apagados el 0 y el 1' : `apagados del 0 al ${apagados - 1}`;
}

function LaCabecera({ estado, pieza }: Con<'estado' | 'pieza'>) {
  const { servidor, carga } = elQueMas(estado);
  const cuantos = Math.max(...lasCargas(estado).map((suyos) => suyos.length));
  return (
    <div className="subs-cabecera">
      <span>{loQuePasa(estado)}</span>
      <span {...pieza('mas')}>
        {estado.apagados > 0 ? (
          <>
            el {servidor}, <b data-valor>{enVeces(estado, carga)}</b>
          </>
        ) : (
          <>
            el que más, <b data-valor>{cuantos}</b>
          </>
        )}
      </span>
    </div>
  );
}

/* — La lista —————————————————————————————————————————————————————————————————— */

function LaLista({ estado, pieza }: Con<'estado' | 'pieza'>) {
  const { manera, cuantos, llegados, apagados } = estado;
  const cliente = elUltimo(estado);
  const { lista, trozo } = elTurnoDe(estado, cliente);
  return (
    <div className="subs-lista" {...pieza('lista')}>
      {lista.map((servidor, lugar) => {
        const suyo = Math.floor(lugar / cuantos);
        // Los trozos de esta ronda que ya se han llevado, cada uno con el color de su cliente.
        const cogido = llegados > 0 && suyo <= trozo;
        return (
          <span
            key={servidor}
            data-tono={cogido ? (manera === 'azar' ? tonoDe(estado, cliente) : suyo) : undefined}
            data-corte={
              lugar > 0 && lugar % cuantos === 0 && (manera !== 'azar' || suyo === 1) ? '' : undefined
            }
            data-suya={cogido && suyo === trozo ? '' : undefined}
            data-apagado={servidor < apagados ? '' : undefined}
          >
            {servidor}
          </span>
        );
      })}
    </div>
  );
}

/* — El armario ————————————————————————————————————————————————————————————————— */

const deAncho = (estado: Estado, carga: number): string => (carga / COMO_MUCHO[estado.cuantos]).toFixed(4);

function ElArmario({ estado, sucesos, pieza }: Con<'estado' | 'sucesos' | 'pieza'>) {
  const [suceso] = sucesos;
  const recien = suceso?.tipo === 'llega' ? elUltimo(estado) : null;
  const tope: Medidas = { '--donde': deAncho(estado, elQueMas(estado).carga) };
  const normal: Medidas = { '--donde': deAncho(estado, loNormal(estado)) };
  return (
    <div className="subs-armario" {...pieza('armario')}>
      {lasCargas(estado).map((suyos, servidor) => (
        <div
          key={servidor}
          className="subs-servidor"
          data-apagado={servidor < estado.apagados ? '' : undefined}
          {...pieza(`servidor/${servidor}`)}
        >
          <span className="subs-caja">
            <i />
            {servidor}
          </span>
          <span className="subs-barra">
            {suyos.map(({ cliente, parte }) => {
              const ancho: Medidas = { '--parte': deAncho(estado, parte) };
              return (
                <i
                  key={cliente}
                  data-tono={tonoDe(estado, cliente)}
                  data-recien={cliente === recien ? '' : undefined}
                  style={ancho}
                />
              );
            })}
          </span>
        </div>
      ))}
      {estado.llegados > 0 && <i className="subs-tope" style={tope} />}
      {hanLlegado(estado) && estado.apagados > 0 && <i className="subs-normal" style={normal} />}
    </div>
  );
}

const Vista = ({ estado, sucesos, paso, pieza }: Props) => (
  <Dibujo paso={paso}>
    <div className="subs-ancho banco__desliza">
      <div className="subs-mesa">
        <LaCabecera estado={estado} pieza={pieza} />
        <LaLista estado={estado} pieza={pieza} />
        <ElArmario estado={estado} sucesos={sucesos} pieza={pieza} />
      </div>
    </div>
  </Dibujo>
);

/** Un cliente sale de la lista y va a cada uno de los suyos. */
const viajes = ({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'llega') return [];
    const cliente = elUltimo(suceso.queda);
    return (repartoDe(suceso.queda)[cliente] ?? []).map((servidor) => ({
      desde: 'lista',
      hacia: `servidor/${servidor}`,
      que: String(cliente),
    }));
  });

const MANERAS = [
  { valor: 'rondas', rotulo: 'por rondas, barajando' },
  { valor: 'orden', rotulo: 'por rondas, sin barajar' },
  { valor: 'azar', rotulo: 'al azar' },
] as const satisfies readonly { readonly valor: Manera; readonly rotulo: string }[];

const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    id: 'manera',
    rotulo: 'Cómo eligen',
    clase: 'elegir',
    opciones: MANERAS,
    leer: ({ manera }) => manera,
    poner: (configuracion, elegida) => ({
      ...configuracion,
      manera: MANERAS.find(({ valor }) => valor === elegida)?.valor ?? configuracion.manera,
    }),
  },
  {
    id: 'cuantos',
    rotulo: 'Servidores para cada cliente',
    clase: 'elegir',
    opciones: CUANTOS.map((cuantos) => ({ valor: String(cuantos), rotulo: String(cuantos) })),
    leer: ({ cuantos }) => String(cuantos),
    poner: (configuracion, elegido) => ({
      ...configuracion,
      cuantos: CUANTOS.find((cuantos) => String(cuantos) === elegido) ?? configuracion.cuantos,
    }),
  },
  {
    id: 'apagan',
    rotulo: 'Se apagan',
    clase: 'numero',
    minimo: 0,
    maximo: SE_APAGAN,
    leer: ({ apagan }) => apagan,
    poner: (configuracion, apagan) => ({ ...configuracion, apagan }),
  },
];

export default registrarVista(mesaDeSubconjuntos, {
  Vista,
  viajes,
  ajustes,
  ajustables: ['a-tu-manera'],
  acciones: (estado: Estado): readonly Accion[] => [
    ...(sePuedeApagar(estado) ? [{ tipo: 'apaga' } as const] : []),
    ...(estado.apagados > 0 ? [{ tipo: 'enciende' } as const] : []),
  ],
});
