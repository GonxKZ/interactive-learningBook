/**
 * Una fotografía de varios destellos. Cada mirada tiene su calle, y en ella se ve dónde está el cuerpo, dónde estaba y
 * el trozo de en medio que no ha mirado nadie. La pared cruza todas las calles, y se ve en cuál cae en ese trozo.
 */
import type { CSSProperties } from 'react';
import { mesaDelTunelizado } from '#dominio/instrumentos/ins-tunelizado/instrumento.ts';
import { cifra, medida } from '#dominio/instrumentos/ins-tunelizado/palabras.ts';
import { huecosSinMirar } from '#dominio/instrumentos/ins-tunelizado/piezas.ts';
import { haAcabado } from '#dominio/instrumentos/ins-tunelizado/simulacion.ts';
import { cuantasAtraviesan, SALIDAS } from '#dominio/instrumentos/ins-tunelizado/trayecto.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import { adondeIba, calleDelCuerpo, callesDe, caminoDe, porDondeSale, rachasDe } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDelTunelizado>;
type Suyo = Pick<Props, 'estado' | 'pieza'>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;

const medidas = (suyas: Medidas): Medidas => suyas;
const siEs = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

function Pared({ estado, pieza }: Suyo) {
  const { configuracion, fase } = estado;
  const camino = caminoDe(configuracion);
  const tocada = fase.tipo === 'parado' ? fase.cara : null;
  return (
    <>
      <div
        className="tunel-pared"
        data-rota={siEs(camino.rota)}
        style={medidas({ '--x': 0, '--mide': camino.pared })}
        {...pieza('pared')}
      >
        <b>{medida(configuracion, configuracion.grosor)}</b>
      </div>
      {configuracion.pared === 'dos-caras' &&
        ([1, 2] as const).map((cual) => (
          <i
            key={cual}
            className="tunel-cara"
            data-cual={cual}
            data-tocada={siEs(tocada === cual)}
            style={medidas({ '--x': cual === 1 ? 0 : configuracion.grosor })}
            {...pieza(`pared/${cual}`)}
          />
        ))}
    </>
  );
}

function Calles({ estado, pieza }: Suyo) {
  const { radio } = estado.configuracion;
  const huecos = huecosSinMirar(estado);
  return callesDe(estado).map(({ mirada, x, antes }) => {
    const hueco = huecos.find((uno) => uno.mirada === mirada);
    return (
      <div
        key={mirada}
        className="tunel-calle"
        style={medidas({ '--calle': mirada })}
        {...pieza(`mirada/${mirada}`)}
      >
        <span className="tunel-nombre">{mirada === 0 ? 'sale' : mirada}</span>
        {antes !== null && (
          <i className="tunel-bola" data-antes="" style={medidas({ '--x': antes - radio })} aria-hidden />
        )}
        <i className="tunel-bola" style={medidas({ '--x': x - radio })} aria-hidden />
        {hueco !== undefined && (
          <span
            className="tunel-sin-mirar"
            style={medidas({ '--x': hueco.desde, '--mide': hueco.hasta - hueco.desde })}
            {...pieza(hueco.id)}
          >
            <b>{cifra(hueco.hasta - hueco.desde)}</b>
          </span>
        )}
      </div>
    );
  });
}

/** Metida en el suelo, lo que hay que moverla por cada lado. Va en la calle a la que pasará. */
function PorDondeSale({ estado }: Pick<Props, 'estado'>) {
  return porDondeSale(estado).map(({ hacia, desde, mide, escrito, elegida }) => (
    <span
      key={hacia}
      className="tunel-salida"
      data-hacia={hacia}
      data-corta={siEs(elegida)}
      style={medidas({ '--calle': estado.miradas.length, '--x': desde, '--mide': mide })}
      aria-hidden
    >
      <b>{escrito}</b>
    </span>
  ));
}

function Cuerpo({ estado, anterior, pieza }: Suyo & Pick<Props, 'anterior'>) {
  const { configuracion, x } = estado;
  const venia = anterior ?? estado;
  const iba = adondeIba(estado);
  const calle = calleDelCuerpo(estado);
  return (
    <>
      {iba !== null && (
        <i
          className="tunel-bola tunel-iba"
          data-antes=""
          style={medidas({ '--calle': calle, '--x': iba - configuracion.radio })}
          aria-hidden
        />
      )}
      <div
        className="tunel-cuerpo"
        style={medidas({
          '--x': x - configuracion.radio,
          '--venia': venia.x - configuracion.radio,
          '--calle': calle,
          '--de-calle': calleDelCuerpo(venia),
        })}
        {...pieza('cuerpo')}
      />
    </>
  );
}

function CienSalidas({ estado, pieza }: Suyo) {
  const { configuracion } = estado;
  const pasan = cuantasAtraviesan(configuracion);
  return (
    <div className="tunel-cien" {...pieza('salidas')}>
      <p>
        {haAcabado(estado) ? (
          <>
            <b data-valor>
              {pasan} de {SALIDAS}
            </b>{' '}
            {pasan === 1 ? 'atraviesa' : 'atraviesan'}
          </>
        ) : (
          <>
            Sale de la <b>{configuracion.salida + 1}</b> de {SALIDAS}
          </>
        )}
      </p>
      <div className="tunel-fila" style={medidas({ '--salida': (configuracion.salida + 0.5) / SALIDAS })}>
        {rachasDe(estado).map(({ atraviesan, cuantas }, lugar) => (
          <i key={lugar} data-atraviesan={siEs(atraviesan)} style={{ flexGrow: cuantas }} />
        ))}
      </div>
    </div>
  );
}

function Vista({ estado, anterior, paso, pasos, pieza }: Props) {
  const { configuracion } = estado;
  const { desde, largo } = caminoDe(configuracion);
  return (
    <div
      className="tunel banco__desliza"
      data-cae={siEs(configuracion.pared === 'maciza')}
      style={medidas({
        '--este-paso': paso,
        '--desde': desde,
        '--largo': largo,
        '--ancho': 2 * configuracion.radio,
        '--calles': pasos + 1,
      })}
    >
      <div className="tunel-mundo">
        <Pared estado={estado} pieza={pieza} />
        <Calles estado={estado} pieza={pieza} />
        <PorDondeSale estado={estado} />
        <Cuerpo estado={estado} anterior={anterior} pieza={pieza} />
      </div>
      <CienSalidas estado={estado} pieza={pieza} />
    </div>
  );
}

export default registrarVista(mesaDelTunelizado, { Vista, ajustes });
