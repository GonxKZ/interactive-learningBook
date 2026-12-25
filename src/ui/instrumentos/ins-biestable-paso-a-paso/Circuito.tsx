/**
 * El circuito, como un tablero de fontanería: un cable es un tubo, lleno si lleva un 1 y vacío si lleva un 0. En un paso
 * los bits llegan a las puertas en la primera mitad, y en la segunda se llena o se vacía lo que sale de ellas.
 */
import type { Bit, Bits } from '#dominio/circuitos/con-memoria.ts';
import { porCambiar } from '#dominio/instrumentos/ins-biestable-paso-a-paso/lecturas.ts';
import type { mesaDelBiestable } from '#dominio/instrumentos/ins-biestable-paso-a-paso/instrumento.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { sinRaya } from '../cronograma/negada.ts';
import type { Medidas } from '../formas/comun.ts';
import { enQueSeQueda } from './textos.ts';
import { ANCHO, MANDO, planoDe, trazo } from './geometria.ts';
import type { Cable, CajaDeLatch, MandoPuesto, Plano, PuertaPuesta } from './geometria.ts';
import { Mando } from './Mando.tsx';

type Props = Pick<
  PropsDeVista<typeof mesaDelBiestable>,
  'estado' | 'anterior' | 'paso' | 'medio' | 'pieza' | 'relacion' | 'actuar'
>;

/** Lo que valía un punto un paso antes. Al principio, lo mismo que ahora. */
const antesDe = ({ anterior, estado }: Pick<Props, 'anterior' | 'estado'>, punto: string): Bit | undefined =>
  (anterior ?? estado).bits[punto];

/** En qué parte del paso cambia un punto: los mandos, enseguida; las puertas, cuando les ha llegado el bit. */
const cuandoCambia = (punto: string, { mandos }: Plano): Medidas =>
  mandos.some(({ id }) => id === punto) ? { '--desde': 0, '--dura': 1 } : { '--desde': 0.5, '--dura': 0.5 };

interface PropsDeHilo extends Pick<Props, 'estado' | 'anterior' | 'relacion'> {
  readonly plano: Plano;
  readonly de: string;
}

/** Todos los cables que salen del mismo sitio. Los bordes van antes que lo de dentro, y así se juntan sin costura. */
function Hilo({ plano, de, relacion, ...momento }: PropsDeHilo) {
  const cables = plano.cables.filter(({ desde }) => desde === de);
  const caminos = [
    ...cables.map(({ puntos }) => trazo(puntos)),
    ...plano.salidas.filter((salida) => salida.de === de).map(({ puntos }) => trazo(puntos)),
  ];
  const [antes, ahora] = [antesDe(momento, de), momento.estado.bits[de]];
  const dentro = (bit: Bit | undefined, llega: boolean) =>
    caminos.map((d) => (
      <path
        key={`${d} ${String(llega)}`}
        className="biestable__dentro"
        data-lleno={bit === 1 ? '' : undefined}
        data-llega={llega ? '' : undefined}
        d={d}
        pathLength={1}
      />
    ));
  return (
    <g className="biestable__hilo" style={cuandoCambia(de, plano)}>
      {caminos.map((d) => (
        <path key={d} className="biestable__halo" d={d} />
      ))}
      {cables.map((cable: Cable) => (
        <path
          key={cable.hacia}
          className="biestable__borde"
          d={trazo(cable.puntos)}
          {...relacion(cable.desde, cable.hacia)}
        />
      ))}
      {caminos.slice(cables.length).map((d) => (
        <path key={d} className="biestable__borde" d={d} />
      ))}
      {antes !== ahora && dentro(antes, false)}
      {dentro(ahora, antes !== ahora)}
    </g>
  );
}

const FORMAS: Readonly<Record<PuertaPuesta['forma'], (medio: number) => string>> = {
  nand: (m) => `M${-m} ${-m}H0A${m} ${m} 0 0 1 0 ${m}H${-m}Z`,
  inversor: (m) => `M${-m} ${-m}L${m} 0L${-m} ${m}Z`,
};
/** Dónde está el medio de lo que se ve de una puerta, en partes de su mitad. */
const CENTRO: Readonly<Record<PuertaPuesta['forma'], number>> = { nand: -0.14, inversor: -0.36 };

interface PropsDePuerta {
  readonly puerta: PuertaPuesta;
  readonly bits: Bits;
  readonly pendiente: boolean;
  readonly pieza: Props['pieza'];
}

function Puerta({ puerta: { id, forma, en, gira, medio }, bits, pendiente, pieza }: PropsDePuerta) {
  const angulo = (gira * Math.PI) / 180;
  const lejos = CENTRO[forma] * medio;
  return (
    <g
      className="biestable__puerta"
      data-lleno={bits[id] === 1 ? '' : undefined}
      data-pendiente={pendiente ? '' : undefined}
      transform={`translate(${en[0]} ${en[1]})`}
      {...pieza(id)}
    >
      <rect className="biestable__toque" x={-medio} y={-medio} width={2 * medio} height={2 * medio} />
      <g transform={`rotate(${gira})`}>
        <path className="biestable__sombra" d={FORMAS[forma](medio)} />
        <path className="biestable__cartulina" d={FORMAS[forma](medio)} />
        <circle className="biestable__burbuja" cx={medio + 2.4} r={2.4} />
      </g>
      <text className="biestable__bit" x={lejos * Math.cos(angulo)} y={lejos * Math.sin(angulo)} data-valor>
        {bits[id] ?? 1}
      </text>
    </g>
  );
}

interface PropsDeCaja extends Pick<Props, 'estado' | 'anterior'> {
  readonly caja: CajaDeLatch;
  readonly plano: Plano;
}

/** Lo que cierra el paso al dato, y lo que hace el latch con él. Va dentro de la pieza de su caja, si la tiene. */
function Compuerta({ caja, plano, ...momento }: PropsDeCaja) {
  const { id, permiso, compuerta, en } = caja;
  const { bits } = momento.estado;
  const medidas: Medidas = {
    ...cuandoCambia(permiso, plano),
    '--era': antesDe(momento, permiso) ?? 0,
    '--es': bits[permiso] ?? 0,
  };
  return (
    <>
      <g transform={`translate(${compuerta[0]} ${compuerta[1]})`} style={medidas}>
        <path className="biestable__guia" d="M-4.5-33V12.5H4.5V-33" />
        <rect className="biestable__hoja" x={-3} y={-13} width={6} height={25} />
      </g>
      <text
        className="biestable__hace"
        x={en[0] + 9}
        y={en[1] - 8}
        data-valor={id === null ? undefined : true}
      >
        {enQueSeQueda(bits, caja)}
      </text>
    </>
  );
}

/** Los nombres largos empiezan en el borde. Los demás van encima de su mando, centrados. */
const rotuloDe = ({ nombre, en }: MandoPuesto): { readonly x: number; readonly y: number } => ({
  x: Math.max(en[0], Array.from(nombre).length * 3.6),
  y: en[1] - MANDO.alto / 2 - 14.5,
});

export function Circuito({ estado, anterior, paso, medio, pieza, relacion, actuar }: Props) {
  const plano = planoDe(estado);
  const { bits } = estado;
  const pendientes = new Set(porCambiar(estado));
  const medidas: Medidas = {
    '--ancho': ANCHO,
    '--alto': plano.alto,
    // Va de 0 a 1 dentro del paso que se está viendo.
    '--t': `clamp(0, calc(var(--paso, ${paso}) - ${Math.max(0, paso - 1)}), 1)`,
  };
  const hilo = (de: string) => (
    <Hilo key={de} plano={plano} de={de} estado={estado} anterior={anterior} relacion={relacion} />
  );
  const puertas = (prefijo: string | null) =>
    plano.puertas
      .filter(({ id }) => prefijo === null || id.startsWith(prefijo))
      .map((puerta) => (
        <Puerta
          key={puerta.id}
          puerta={puerta}
          bits={bits}
          pendiente={pendientes.has(puerta.id)}
          pieza={pieza}
        />
      ));
  const deCaja = plano.cajas.flatMap(({ id, prefijo }) => (id === null ? [] : [prefijo]));
  const sueltas = plano.puertas.filter(({ id }) => !deCaja.some((prefijo) => id.startsWith(prefijo)));
  return (
    <div className="biestable__campo banco__desliza">
      <div className="biestable__plano" style={medidas}>
        <svg viewBox={`0 0 ${ANCHO} ${plano.alto}`}>
          {plano.cajas.map(({ prefijo, en, mide }) => (
            <rect
              key={prefijo}
              className="biestable__caja"
              x={en[0]}
              y={en[1]}
              width={mide[0]}
              height={mide[1]}
              rx={3}
            />
          ))}
          {plano.mandos.map((mando) => {
            const rotulo = rotuloDe(mando);
            const largo = Math.max(MANDO.ancho, 7.2 * Array.from(mando.nombre).length);
            return (
              <g key={mando.id} className="biestable__entrada" {...pieza(mando.id)}>
                {hilo(mando.id)}
                <rect
                  className="biestable__toque"
                  x={rotulo.x - largo / 2}
                  y={rotulo.y - 14}
                  width={largo}
                  height={28}
                />
                <text
                  className="biestable__nombre"
                  data-negada={sinRaya(mando.nombre).negada}
                  x={rotulo.x}
                  y={rotulo.y}
                >
                  {sinRaya(mando.nombre).letra}
                </text>
              </g>
            );
          })}
          {plano.puertas.map(({ id }) => hilo(id))}
          {plano.cajas.map((caja) => {
            const compuerta = <Compuerta caja={caja} plano={plano} estado={estado} anterior={anterior} />;
            if (caja.id === null) return <g key="suelta">{compuerta}</g>;
            return (
              <g key={caja.id} className="biestable__latch" {...pieza(caja.id)}>
                <rect
                  className="biestable__toque"
                  x={caja.en[0]}
                  y={caja.en[1] - 18}
                  width={caja.mide[0]}
                  height={caja.mide[1] + 18}
                />
                {compuerta}
                {puertas(caja.prefijo)}
              </g>
            );
          })}
          {sueltas.map((puerta) => (
            <Puerta
              key={puerta.id}
              puerta={puerta}
              bits={bits}
              pendiente={pendientes.has(puerta.id)}
              pieza={pieza}
            />
          ))}
          {plano.rotulos.map(({ texto, en }) => (
            <text
              key={texto}
              className="biestable__nombre"
              data-negada={sinRaya(texto).negada}
              x={en[0]}
              y={en[1]}
            >
              {sinRaya(texto).letra}
            </text>
          ))}
        </svg>
        {plano.mandos.map((mando) => (
          <Mando
            key={mando.id}
            mando={mando}
            bit={bits[mando.id] ?? 1}
            era={antesDe({ anterior, estado }, mando.id) ?? 1}
            enPapel={medio === 'papel'}
            poner={
              actuar === null
                ? null
                : (valor) => {
                    actuar({ tipo: 'toque', entrada: mando.id, valor });
                  }
            }
          />
        ))}
      </div>
    </div>
  );
}
