/**
 * Lo que se pone en la mesa. Un interruptor es un tubo al que le falta un trozo, y ese trozo se corre hasta su sitio
 * cuando conduce. Una caja es una puerta recortada en cartulina, con los transistores debajo.
 */
import { comoEsta, type EstadoDeInterruptor } from '#dominio/circuitos/conduccion.ts';
import { esInterruptor, RESISTENCIA, type Interruptor } from '#dominio/circuitos/red.ts';
import { cajonDe } from '#dominio/instrumentos/ins-mesa-de-puertas/circuito.ts';
import { nombreDeClase } from '#dominio/instrumentos/ins-mesa-de-puertas/textos.ts';
import type { Estado } from '#dominio/instrumentos/ins-mesa-de-puertas/tipos.ts';
import { aspectoDe, luce } from './corriente.ts';
import type { Medidas } from './medidas.ts';
import { PISTA, renglonesDe } from './geometria.ts';
import type { PiezaColocada, Plano, Silueta } from './geometria.ts';
import { Relleno } from './Hilos.tsx';
import type { Tocable } from './Hilos.tsx';
import { conRuta } from './mirada.ts';
import type { Mirada } from './mirada.ts';

interface PropsDePieza {
  readonly mirada: Mirada;
  readonly anterior: Estado | null;
  readonly ruta: string;
  readonly colocada: PiezaColocada;
  readonly pieza: Tocable;
}

/** Un trozo de tubo con lo que lleva el hilo al que está unido. */
function Tubo({ mirada, nodo, d }: { readonly mirada: Mirada; readonly nodo: string; readonly d: string }) {
  const cambio = mirada.cambios.get(nodo);
  const aspecto = aspectoDe(mirada.estado.lecturas[nodo]);
  return (
    <>
      <path className="puertas__borde" data-como={aspecto.como} d={d} />
      {cambio !== undefined && <Relleno d={d} aspecto={cambio.antes} />}
      <Relleno d={d} aspecto={aspecto} tramo={cambio && [cambio.tramo[1] - 0.02, cambio.tramo[1]]} />
    </>
  );
}

/** Lo apartado que está el puente: 0 si une los dos contactos y 1 si deja el hueco. */
const APARTADO: Readonly<Record<EstadoDeInterruptor, number>> = { conduce: 0, cortado: 1, 'no-se-sabe': 0.5 };

/** El rótulo que cabe al lado del interruptor: su nombre o, si es largo, el de lo que lo mueve. */
const rotuloCorto = (id: string, mando: string): string =>
  [id, mando].find((nombre) => nombre.length <= 3) ?? '';

function DeInterruptor({ mirada, anterior, ruta, colocada, pieza }: PropsDePieza) {
  const { puesta, centro } = colocada;
  const id = conRuta(ruta, puesta.id);
  const suyo: Interruptor | undefined = mirada.red.interruptores.find((otro) => otro.id === id);
  if (suyo === undefined) return null;
  const { clase, arriba, abajo, mando } = suyo;
  const averia = mirada.estado.averias[id];
  const ahora = comoEsta(suyo, mirada.estado.lecturas, mirada.estado.averias);
  const antes = anterior === null ? ahora : comoEsta(suyo, anterior.lecturas, anterior.averias);
  const llega = mirada.cambios.get(mando)?.tramo[1] ?? 0.5;
  const postura: Medidas = {
    '--era': APARTADO[antes],
    '--es': APARTADO[ahora],
    '--desde': Math.min(0.8, llega),
    '--dura': 0.15,
  };
  const deRele = clase === 'trabajo' || clase === 'reposo';
  const conducido = ahora === 'conduce' ? abajo : null;
  return (
    <g
      className="puertas__interruptor"
      data-clase={clase}
      data-esta={ahora}
      data-averia={averia}
      transform={`translate(${centro[0] * PISTA} ${centro[1] * PISTA})`}
      {...pieza(id)}
    >
      <rect className="puertas__cartulina" x={-20} y={-20} width={47} height={40} rx={3} />
      <Tubo mirada={mirada} nodo={arriba} d="M0-24V-9" />
      <Tubo mirada={mirada} nodo={abajo} d="M0 9V24" />
      <g className="puertas__puente" style={postura}>
        {averia === 'abierto' ? (
          <>
            <path
              className="puertas__tapon"
              d="M-3.2-10H3.2V-3L0.6-0.6-0.8-3-3.2-1Z"
              transform="translate(-1 -3) scale(0.86) rotate(-14)"
            />
            <path
              className="puertas__tapon"
              d="M-3.2 3-0.8 1 0.6 3.4 3.2 1V10H-3.2Z"
              transform="translate(7 -6.5) scale(0.86) rotate(24)"
            />
          </>
        ) : (
          <rect className="puertas__tapon" x={-3.2} y={-9.5} width={6.4} height={19} />
        )}
        {conducido !== null && <Tubo mirada={mirada} nodo={conducido} d="M0-9.5V9.5" />}
        {averia === 'cerrado' && <path className="puertas__rotura" d="M-5-10H5M-5 10H5" />}
        {deRele && <circle className="puertas__eje" cx={0} cy={9} r={2.6} />}
      </g>
      {deRele ? (
        <path className="puertas__varilla" style={postura} d="M-24 0H-5" />
      ) : (
        <>
          <Tubo mirada={mirada} nodo={mando} d="M-24 0H-13" />
          <path
            className="puertas__placa"
            data-lleno={(mirada.estado.lecturas[mando]?.mv ?? 0) > 1650 ? '' : undefined}
            d="M-12-11V11"
          />
          {clase === 'pmos' && <circle className="puertas__negado" cx={-17.5} cy={0} r={3.6} />}
        </>
      )}
      <text className="puertas__rotulo" x={25} y={15}>
        {rotuloCorto(puesta.id, mando)}
      </text>
    </g>
  );
}

function DeResistencia({ mirada, anterior, ruta, colocada, pieza }: PropsDePieza) {
  const { puesta, centro } = colocada;
  const id = conRuta(ruta, puesta.id);
  const suya = mirada.red.resistencias.find((otra) => otra.id === id);
  if (suya === undefined) return null;
  const luceAhora = luce(suya, mirada.estado.lecturas);
  const lucia = anterior === null ? luceAhora : luce(suya, anterior.lecturas);
  const esBombilla = puesta.id === 'bombilla';
  const cambia: Medidas = { '--desde': mirada.cambios.get(suya.arriba)?.tramo[1] ?? 0, '--dura': 0.08 };
  return (
    <g
      className="puertas__resistencia"
      data-encendida={luceAhora ? '' : undefined}
      transform={`translate(${centro[0] * PISTA} ${centro[1] * PISTA})`}
      {...pieza(id)}
    >
      {!esBombilla && <rect className="puertas__cartulina" x={-15} y={-20} width={30} height={40} rx={3} />}
      <Tubo mirada={mirada} nodo={suya.arriba} d="M0-24V-14" />
      <Tubo mirada={mirada} nodo={suya.abajo} d="M0 14V24" />
      {esBombilla ? (
        <>
          <circle className="puertas__alrededor" r={20} />
          <circle className="puertas__cristal" r={16} />
          {(luceAhora || lucia) && (
            <g
              className="puertas__luz"
              data-cuando={luceAhora === lucia ? undefined : luceAhora ? 'despues' : 'antes'}
              style={cambia}
            >
              <circle r={16} />
              <path d="M19 0H27M-19 0H-27M14-14 20-20M-14-14-20-20M14 14 20 20M-14 14-20 20M18-7.5 25-10.5M-18-7.5-25-10.5M18 7.5 25 10.5M-18 7.5-25 10.5" />
            </g>
          )}
          <path className="puertas__filamento" d="M0-14V-9L-6-5 6-2-6 2 6 5 0 9V14" />
        </>
      ) : (
        <path className="puertas__filamento" d="M0-14V-11L7-8-7-3 7 2-7 7 0 10V14" />
      )}
    </g>
  );
}

const RECORTES: Readonly<Record<Exclude<Silueta, 'caja'>, string>> = {
  nand: 'M-31-24H4A24 24 0 0 1 4 24H-31Z',
  y: 'M-31-24H6A24 24 0 0 1 6 24H-31Z',
  nor: 'M-33-24H-8C10-23 21-14 28 0 21 14 10 23-8 24H-33C-23 9-23-9-33-24Z',
  o: 'M-33-24H-8C12-23 24-14 31 0 24 14 12 23-8 24H-33C-23 9-23-9-33-24Z',
  xor: 'M-29-24H-8C12-23 24-14 31 0 24 14 12 23-8 24H-29C-19 9-19-9-29-24Z',
  no: 'M-23-20 15 0-23 20Z',
};
const NIEGAN: Partial<Record<Silueta, number>> = { nand: 33, nor: 33, no: 20 };

interface PropsDeCaja extends PropsDePieza {
  readonly abierta: boolean;
  readonly alAbrir: ((ruta: string) => void) | null;
}

function DeCaja({ mirada, ruta, colocada, pieza, abierta, alAbrir }: PropsDeCaja) {
  const { puesta, centro, medio, tomas, silueta } = colocada;
  const id = conRuta(ruta, puesta.id);
  const nombre = nombreDeClase(puesta.clase, cajonDe(mirada.estado.cajas));
  const [ancho, alto] = [medio[0] * PISTA, medio[1] * PISTA];
  const recorte =
    silueta === null || silueta === 'caja'
      ? `M${-ancho}${-alto}H${ancho}V${alto}H${-ancho}Z`
      : RECORTES[silueta];
  const patillas = tomas.map(({ en }) => {
    const [x, y] = [(en[0] - centro[0]) * PISTA, (en[1] - centro[1]) * PISTA];
    return Math.abs(x) > ancho ? `M${x} ${y}H${Math.sign(x) * 10}` : `M${x} ${y}V${Math.sign(y) * 10}`;
  });
  const cifra = /^suma-(\d)$/u.exec(puesta.id)?.[1];
  // «NAND» y debajo «1»: de `nand-1`, o de `puerta-1`, solo dice algo la cifra.
  const suyo =
    cifra === undefined ? (/-(\d+)$/u.exec(puesta.id)?.[1] ?? puesta.id) : `${Number(cifra) + 1}.ª cifra`;
  const niega = silueta === null ? undefined : NIEGAN[silueta];
  // Con su silueta basta la sigla, y «O exclusiva» no cabe dentro.
  const textos = [...renglonesDe(silueta === 'xor' ? 'XOR' : nombre), ...(silueta === 'no' ? [] : [suyo])];
  return (
    <g
      className="puertas__caja"
      data-silueta={silueta}
      data-abierta={abierta ? '' : undefined}
      data-caja={id}
      transform={`translate(${centro[0] * PISTA} ${centro[1] * PISTA})`}
      onClick={(evento) => {
        if (alAbrir === null) return;
        // Se abre su tapa, y su nota sale al tocar el rótulo de la hoja.
        evento.preventDefault();
        alAbrir(id);
      }}
      {...pieza(id)}
    >
      <path className="puertas__patillas" d={patillas.join('')} />
      {/* El triángulo es la mitad de su caja, y el dedo va a la caja. */}
      {silueta === 'no' && (
        <rect className="puertas__alrededor" x={-ancho} y={-20} width={ancho * 2} height={40} />
      )}
      {silueta === 'xor' && <path className="puertas__arco" d="M-36-24C-26-9-26 9-36 24" />}
      <path className="puertas__canto" d={recorte} />
      <path className="puertas__cartulina" d={recorte} />
      {niega !== undefined && <circle className="puertas__negado" cx={niega} cy={0} r={5} />}
      {textos.map((texto, lugar) => (
        <text
          key={texto}
          className={lugar === textos.length - 1 && silueta !== 'no' ? 'puertas__rotulo' : 'puertas__titulo'}
          x={silueta === 'no' ? -9 : silueta === 'caja' ? 0 : -3}
          dy={`${(lugar - (textos.length - 1) / 2) * 0.95}em`}
        >
          {texto}
        </text>
      ))}
    </g>
  );
}

interface Props {
  readonly mirada: Mirada;
  readonly anterior: Estado | null;
  readonly ruta: string;
  readonly plano: Plano;
  readonly pieza: Tocable;
  readonly abierta: string | null;
  /** Levanta la tapa de una caja, o la baja si ya estaba levantada. */
  readonly alAbrir: ((ruta: string) => void) | null;
}

export function Piezas({ plano, abierta, alAbrir, ...resto }: Props) {
  return (
    <g className="puertas__piezas">
      {plano.piezas.map((colocada) => {
        const { clase, id } = colocada.puesta;
        const suyas = { ...resto, colocada };
        if (esInterruptor(clase)) return <DeInterruptor key={id} {...suyas} />;
        if (clase === RESISTENCIA) return <DeResistencia key={id} {...suyas} />;
        return <DeCaja key={id} {...suyas} abierta={abierta === conRuta(resto.ruta, id)} alAbrir={alAbrir} />;
      })}
    </g>
  );
}
