import type { CSSProperties } from 'react';
import { mesaDelVectorizador } from '#dominio/instrumentos/ins-vectorizador/instrumento.ts';
import {
  ANCHOS,
  equivocado,
  equivocados,
  final,
  loQueLee,
} from '#dominio/instrumentos/ins-vectorizador/motor.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import { viajesDe } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDelVectorizador>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

/** Un sitio del array. Lleva una raya arriba si lo está leyendo el registro, y otra abajo si le toca escribirse. */
function Sitio({ estado, sitio, pieza }: { readonly sitio: number } & Pick<Props, 'estado' | 'pieza'>) {
  const mal = equivocado(estado, sitio);
  const leido = estado.registro.find(({ de }) => de === sitio);
  const seEscribe = sitio >= estado.i && sitio < estado.i + estado.registro.length;
  return (
    <span
      className="vector-sitio"
      data-escrito={sitio < estado.i ? '' : undefined}
      data-mal={mal ? '' : undefined}
      data-lee={leido === undefined ? undefined : leido.pronto ? 'pronto' : 'bien'}
      data-toca={seEscribe ? '' : undefined}
      {...pieza(`array/${sitio}`)}
    >
      <b data-valor>{estado.valores[sitio]}</b>
      {mal && <i aria-hidden>≠{estado.bien[sitio] ?? 0}</i>}
      <small>{sitio}</small>
    </span>
  );
}

function Vista({ estado, escena, pieza, paso, medio }: Props) {
  const estePaso: Medidas = { '--este-paso': paso };
  // Donde se elige cuántos hay, los que falten para el más ancho tienen su sitio: con ellos hay otra fila.
  const guardados = escena === 'libre' && medio === 'pantalla' ? Math.max(...ANCHOS) - estado.carriles : 0;
  const mal = equivocados(estado).length;
  return (
    <div
      className="vector"
      data-medio={medio}
      data-dos-cifras={estado.distancia > 0 && Math.max(...estado.bien) > 9 ? '' : undefined}
      style={estePaso}
    >
      <p className="vector-bucle" {...pieza('bucle')}>
        <code>a[i] = {loQueLee(estado)} + 1</code>
        <b data-valor>{estado.i < final(estado) ? `i = ${estado.i}` : 'ha acabado'}</b>
      </p>
      <div className="vector-array" {...pieza('array')}>
        {estado.valores.map((_, sitio) => (
          <Sitio key={sitio} estado={estado} sitio={sitio} pieza={pieza} />
        ))}
      </div>
      <div className="vector-registro" {...pieza('registro')}>
        <p>{estado.carriles === 1 ? 'Un carril' : `El registro, con ${estado.carriles} carriles`}</p>
        <div>
          {Array.from({ length: estado.carriles }, (_, carril) => {
            const suyo = estado.registro[carril];
            return (
              <span
                key={carril}
                className="vector-carril"
                data-lleno={suyo === undefined ? undefined : ''}
                data-pronto={suyo?.pronto === true ? '' : undefined}
                {...pieza(`registro/${carril}`)}
              >
                <b data-valor>{suyo?.valor ?? '·'}</b>
                <i aria-hidden>{suyo === undefined ? '' : '+1'}</i>
              </span>
            );
          })}
          {Array.from({ length: guardados }, (_, sitio) => (
            <span key={`guardado-${sitio}`} className="vector-carril" data-guardado aria-hidden />
          ))}
        </div>
      </div>
      <p className="vector-mal" {...pieza('mal')}>
        <span>Números equivocados</span>
        <b data-valor>{mal}</b>
      </p>
    </div>
  );
}

export default registrarVista(mesaDelVectorizador, { Vista, ajustes, viajes: viajesDe });
