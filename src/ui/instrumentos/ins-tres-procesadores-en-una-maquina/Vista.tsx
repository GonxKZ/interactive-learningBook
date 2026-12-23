/**
 * Los 64 hilos, en casillas, con una raya alrededor de cada subgrupo. Cada casilla dice cuántos números lleva sumados,
 * y se pinta cuando el suyo ha llegado al primero de su subgrupo, que es el único que toca el total.
 */
import type { CSSProperties } from 'react';
import { mesaDeLosSubgrupos } from '#dominio/instrumentos/ins-tres-procesadores-en-una-maquina/instrumento.ts';
import { HILOS } from '#dominio/instrumentos/ins-tres-procesadores-en-una-maquina/motor.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import { subgruposDe, viajesDe, vueltasDe } from './geometria.ts';
import type { Casilla } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDeLosSubgrupos>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

const medidas = (suyas: Medidas): Medidas => suyas;

const si = (condicion: boolean): '' | undefined => (condicion ? '' : undefined);

function Bucle({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  return (
    <p className="filas-bucle" {...pieza('bucle')}>
      <span>distancia</span>
      {vueltasDe(estado).map(({ distancia, cuando, enVano }) => (
        <b key={distancia} data-cuando={cuando} data-en-vano={si(enVano)}>
          {distancia}
        </b>
      ))}
    </p>
  );
}

function Hilo({ hilo, pieza }: { readonly hilo: Casilla } & Pick<Props, 'pieza'>) {
  const { id, lleva, primero, recogido, yaRecogido, sinRespuesta, perdido } = hilo;
  return (
    <span
      className="filas-hilo"
      data-primero={si(primero)}
      data-recogido={si(recogido)}
      data-llega={si(recogido && !yaRecogido)}
      data-sin-respuesta={si(sinRespuesta)}
      data-perdido={si(perdido)}
      {...pieza(id)}
    >
      <span data-valor>{lleva}</span>
    </span>
  );
}

function Vista({ estado, anterior, pieza, paso, medio }: Props) {
  const { configuracion, total } = estado;
  return (
    <div className="filas" data-medio={medio} data-ancho={configuracion.ancho}>
      <div className="filas-hoja" style={medidas({ '--este-paso': paso })}>
        <Bucle estado={estado} pieza={pieza} />
        <div className="filas-hilos">
          {subgruposDe(estado, anterior).map((hilos) => (
            <div key={hilos[0]?.id} className="filas-subgrupo">
              {hilos.map((hilo) => (
                <Hilo key={hilo.id} hilo={hilo} pieza={pieza} />
              ))}
            </div>
          ))}
        </div>
        <div
          className="filas-total"
          style={medidas({ '--hay': (total?.length ?? 0) / HILOS })}
          {...pieza('total')}
        >
          <span>total</span>
          <i aria-hidden />
          <b data-valor>{total === null ? 'sin sumar' : `${String(total.length)} de ${String(HILOS)}`}</b>
        </div>
      </div>
    </div>
  );
}

export default registrarVista(mesaDeLosSubgrupos, {
  Vista,
  viajes: ({ sucesos, anterior, estado }) =>
    sucesos.some(({ tipo }) => tipo !== 'acabado') ? viajesDe(estado, anterior) : [],
  ajustes,
});
