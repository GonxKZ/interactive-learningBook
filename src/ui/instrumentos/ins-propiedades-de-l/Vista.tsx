/**
 * Los casos de dos números son puntos de un mapa: se ve dónde se ha buscado y dónde no. Los de uno solo son filas de
 * bits, una por cada vez que se encoge, y se ve cómo se van borrando.
 */
import { useState } from 'react';
import type { KeyboardEvent, MouseEvent } from 'react';
import { mesaDePropiedades } from '#dominio/instrumentos/ins-propiedades-de-l/instrumento.ts';
import { sorteados } from '#dominio/instrumentos/ins-propiedades-de-l/motor.ts';
import type { Hallazgo } from '#dominio/instrumentos/ins-propiedades-de-l/motor.ts';
import type { Caso } from '#dominio/instrumentos/ins-propiedades-de-l/propiedad.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { ConCodigo } from '../comun/ConCodigo.tsx';
import { useSeguir } from '../comun/asomar.ts';
import type { Medidas } from '../formas/comun.ts';
import { abreviar, conOtroBit, elMasCercano, enElEje, losUnos, vecino } from './numeros.ts';

type Props = PropsDeVista<typeof mesaDePropiedades>;

const comoSale = ({ veredicto }: Hallazgo): string => (veredicto === 'cumple' ? 'cumple' : 'falla');

/** Las rayas del mapa. En una página estrecha no caben los rótulos de todas. */
const EN_EL_EJE = [
  ['-9223372036854775808', 'extremo'],
  ['-65536', 'medio'],
  ['-1', 'uno'],
  ['0', 'cero'],
  ['1', 'uno'],
  ['65536', 'medio'],
  ['9223372036854775807', 'extremo'],
] as const;

const sitioDe = ([a = '0', b = '0']: Caso): Medidas => ({ '--x': enElEje(a), '--y': enElEje(b) });

/** Un punto por cada caso, sin repetir los que caen en el mismo sitio. */
const puntosDe = (casos: readonly Caso[]): string => {
  const donde = ([a = '0', b = '0']: Caso): string =>
    `M${Math.round(enElEje(a) * 100)} ${Math.round(enElEje(b) * -100)}h0`;
  return Array.from(new Set(casos.map(donde))).join('');
};

const caminoDe = (casos: readonly Caso[]): string =>
  casos
    .map(([a = '0', b = '0'], i) => {
      const [x, y] = [enElEje(a) * 100, enElEje(b) * -100].map((lugar) => lugar.toFixed(1));
      return `${i === 0 ? 'M' : 'L'}${x} ${y}`;
    })
    .join('');

const FLECHAS: Readonly<Record<string, readonly [lugar: 0 | 1, hacia: -1 | 1]>> = {
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
  ArrowDown: [1, -1],
  ArrowUp: [1, 1],
};

/** Donde espera la cruz, 2³² y 2³²: en medio de una casilla vacía, para que no parezca el origen de los ejes. */
const ESPERA: Caso = ['4294967296', '4294967296'];

function Apuntar({ estado, actuar }: Pick<Props, 'estado'> & Record<'actuar', NonNullable<Props['actuar']>>) {
  const [caso, apuntar] = useState(ESPERA);
  const { nombres } = estado;
  const alMover = (evento: MouseEvent<HTMLButtonElement>): Caso => {
    const caja = evento.currentTarget.getBoundingClientRect();
    return [
      elMasCercano(((evento.clientX - caja.left) / caja.width) * 2 - 1),
      elMasCercano(1 - ((evento.clientY - caja.top) / caja.height) * 2),
    ];
  };
  const conLasFlechas = (evento: KeyboardEvent<HTMLButtonElement>): void => {
    const flecha = FLECHAS[evento.key];
    if (flecha === undefined) return;
    evento.preventDefault();
    evento.stopPropagation();
    const [lugar, hacia] = flecha;
    apuntar(caso.with(lugar, vecino(caso[lugar] ?? '0', hacia)));
  };
  return (
    <button
      type="button"
      className="props__apuntar"
      style={sitioDe(caso)}
      aria-label={`Prueba con ${nombres.map((nombre, i) => `${nombre} = ${caso[i] ?? ''}`).join(', ')}. Las flechas lo cambian.`}
      onPointerMove={(evento) => {
        apuntar(alMover(evento));
      }}
      onKeyDown={conLasFlechas}
      onClick={(evento) => {
        // Con el teclado no hay dedo que diga dónde: vale lo que se haya elegido con las flechas.
        const suyo = evento.detail === 0 ? caso : alMover(evento);
        apuntar(suyo);
        actuar({ tipo: 'propone', caso: suyo });
      }}
    >
      <i className="props__mira" />
      <i data-eje="x">
        <b>{abreviar(caso[0] ?? '0')}</b>
      </i>
      <i data-eje="y">
        <b>{abreviar(caso[1] ?? '0')}</b>
      </i>
    </button>
  );
}

/** Qué se puede hacer con el mapa y, cuando ya se ha tocado, qué ha salido. */
function Propuesto({ propuesto }: { readonly propuesto: Hallazgo | undefined }) {
  return (
    <p className="props__pista">
      {propuesto === undefined ? (
        <>
          <i className="props__mira" />
          <span>Toca el mapa y prueba ese caso</span>
        </>
      ) : (
        <>
          <i className="props__propuesto" data-falla={propuesto.veredicto !== 'cumple'} />
          <span>
            <b>{propuesto.caso.map(abreviar).join(' y ')}</b>, {comoSale(propuesto)}
          </span>
        </>
      )}
    </p>
  );
}

function Mapa({ estado, anterior, actuar }: Props) {
  const { nombres, ultimo, menor, camino, propuestos } = estado;
  const casos = sorteados(estado);
  const viejos = anterior === null ? 0 : sorteados(anterior).length;
  return (
    <div className="props__mapa">
      <div className="props__plano">
        <svg viewBox="-100 -100 200 200" preserveAspectRatio="none" aria-hidden="true">
          {EN_EL_EJE.map(([texto, cual]) => {
            const lugar = enElEje(texto) * 100;
            const raya = `M${lugar}-100v200M-100 ${lugar}h200`;
            return <path key={texto} className="props__raya" data-cual={cual} d={raya} />;
          })}
          <path className="props__puntos" d={puntosDe(casos.slice(0, viejos))} />
          <path className="props__puntos" data-nuevos="" d={puntosDe(casos.slice(viejos))} />
          <path className="props__camino" d={caminoDe(camino)} />
        </svg>
        {propuestos.map(({ caso, veredicto }, lugar) => (
          <i
            key={lugar}
            className="props__propuesto"
            data-falla={veredicto !== 'cumple'}
            style={sitioDe(caso)}
          />
        ))}
        {menor !== null && <i className="props__marca" style={sitioDe(menor.caso)} />}
        {ultimo !== null && <i className="props__ultimo" style={sitioDe(ultimo.caso)} />}
        {actuar !== null && <Apuntar estado={estado} actuar={actuar} />}
      </div>
      {actuar !== null && <Propuesto propuesto={propuestos.at(-1)} />}
      {[0, 1].map((eje) => (
        <span key={eje} className="props__eje" data-eje={eje === 0 ? 'x' : 'y'} aria-hidden="true">
          <code>{nombres[eje]}</code>
          {EN_EL_EJE.map(([texto, cual]) => (
            <small key={texto} data-cual={cual} style={sitioDe([texto, texto])}>
              {abreviar(texto).replace(' − 1', '')}
            </small>
          ))}
        </span>
      ))}
    </div>
  );
}

const BITS = 64;
const enLaColumna = (bit: number): Medidas => ({ '--columna': BITS - 1 - bit });

/** Cada fila, un trazo por cada racha de unos seguidos. */
const tramaDe = (caso: Caso, fila: number): string => {
  const unos = losUnos(caso[0] ?? '0');
  return unos
    .filter((bit, i) => unos[i - 1] !== bit + 1)
    .map((desde) => {
      let hasta = desde;
      while (unos.includes(hasta - 1)) hasta -= 1;
      return `M${BITS - 1 - desde} ${fila}h${desde - hasta + 1}v1h-${desde - hasta + 1}z`;
    })
    .join('');
};

/** Se corre una columna sobre los bits, y se prueba con ese bit al revés. */
function Trama({ estado, pasos, actuar }: Props) {
  const [bit, elegir] = useState(0);
  const { camino, propuestos, menor } = estado;
  const filas = Math.max(pasos, camino.length, 1);
  const caso = actuar === null ? undefined : menor?.caso[0];
  const propuesto = propuestos.at(-1);
  return (
    <div className="props__tira">
      <div className="props__trama">
        <svg viewBox={`0 0 ${BITS} ${filas}`} preserveAspectRatio="none" aria-hidden="true">
          <path d={camino.slice(0, -1).map(tramaDe).join('')} />
          <path
            data-nuevos=""
            d={camino
              .slice(-1)
              .map((este) => tramaDe(este, camino.length - 1))
              .join('')}
          />
        </svg>
        {caso !== undefined && (
          <input
            type="range"
            min={0}
            max={BITS - 2}
            value={BITS - 2 - bit}
            aria-label="Qué bit se cambia"
            aria-valuetext={`el bit ${bit}`}
            onKeyDown={(evento) => {
              if (/^(?:Arrow|Home|End|Page)/u.test(evento.key)) evento.stopPropagation();
            }}
            onChange={(evento) => {
              elegir(BITS - 2 - evento.target.valueAsNumber);
            }}
          />
        )}
        <span aria-hidden="true">
          {[60, 50, 40, 30, 20, 10, 0].map((este) => (
            <small key={este} style={enLaColumna(este)}>
              {este === 60 && <i>bit </i>}
              {este}
            </small>
          ))}
        </span>
      </div>
      {actuar !== null && caso !== undefined && (
        <p className="props__probar">
          <button
            type="button"
            className="toque"
            onClick={() => {
              actuar({ tipo: 'propone', caso: [conOtroBit(caso, bit)] });
            }}
          >
            Pon el bit {bit} a {losUnos(caso).includes(bit) ? 'cero' : 'uno'}
          </button>
          {propuesto !== undefined && (
            <span>
              <b>{propuesto.caso.join()}</b> {comoSale(propuesto)}
            </span>
          )}
        </p>
      )}
    </div>
  );
}

function Fallo({ estado: { menor, primero, nombres, intentos }, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  return (
    <div className="props__fallo" {...pieza('fallo')}>
      <p>
        <b>{menor === null ? 'Ninguno falla' : 'Falla con'}</b>
        {menor !== null && nombres.length === 2 && <i className="props__cruz" aria-hidden="true" />}
        {menor !== null && (
          <span {...pieza('fallo/intentos')}>
            <b data-valor>{numeroEscrito(intentos)}</b> {intentos === 1 ? 'intento' : 'intentos'} de encogerlo
          </span>
        )}
      </p>
      <div className="props__numeros">
        {nombres.map((nombre, lugar) => {
          const numero = menor?.caso[lugar];
          if (numero === undefined)
            return (
              <p key={nombre} className="props__numero">
                <code>{nombre}</code>
                <i />
              </p>
            );
          const corto = abreviar(numero);
          return (
            <p key={nombre} className="props__numero" {...pieza(`fallo/${nombre}`)}>
              <code>{nombre}</code>
              <b data-valor>{numero}</b>
              {corto.replace('−', '-') !== numero && <small>{corto}</small>}
            </p>
          );
        })}
      </div>
      {primero !== null && (
        <p className="props__primero" {...pieza('fallo/primero')}>
          Al azar salió <b data-valor>{primero.caso.join(' y ')}</b>
        </p>
      )}
    </div>
  );
}

function Vista(props: Props) {
  const { estado, medio, paso, pieza, relacion } = props;
  const { funcion, dicho, generador, nombres, menor, probados } = estado;
  const entero = useSeguir<HTMLDivElement>(menor === null ? '.props__puntos' : '.props__fallo', paso);
  return (
    <div
      ref={entero}
      className="props banco__desliza"
      data-en-papel={medio === 'papel' ? '' : undefined}
      data-numeros={nombres.length}
    >
      <div className="props__funcion" {...pieza('funcion')}>
        {funcion.split('\n').map((renglon, lugar) => (
          <code key={lugar}>{renglon}</code>
        ))}
      </div>
      <p className="props__regla">
        <i {...relacion('regla', 'funcion')} />
        <span {...pieza('regla')}>
          Regla: <ConCodigo>{dicho}</ConCodigo>
        </span>
      </p>
      <p className="props__origen">
        <span {...pieza('generador')}>
          {generador === 'parejo' ? 'Al azar, por igual' : 'Al azar, con bordes'}
        </span>
        <i {...relacion('generador', 'casos')} />
        <span {...pieza('casos')}>
          <b data-valor>{numeroEscrito(probados)}</b> {probados === 1 ? 'caso' : 'casos'}
        </span>
      </p>
      {nombres.length === 2 ? <Mapa {...props} /> : <Trama {...props} />}
      <Fallo estado={estado} pieza={pieza} />
      <i className="props__manda" {...relacion('regla', 'fallo')} />
    </div>
  );
}

export default registrarVista(mesaDePropiedades, { Vista });
