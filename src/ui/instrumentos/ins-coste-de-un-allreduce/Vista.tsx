/**
 * Las tarjetas, en un anillo de dos filas, y los mensajes que van de una a otra. Cada barra de una tarjeta es un trozo
 * del vector y sube con cada tarjeta que lleva sumada. Debajo, el tiempo, partido en lo que es fijo y lo que tardan en
 * pasar los bytes. En la escena libre, además, lo que tardarían las tres maneras con cualquier tamaño.
 */
import type { CSSProperties } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { enTiempo } from '#dominio/instrumentos/ins-coste-de-un-allreduce/cuenta.ts';
import { mesaDelAllreduce } from '#dominio/instrumentos/ins-coste-de-un-allreduce/instrumento.ts';
import { idDeTarjeta } from '#dominio/instrumentos/ins-coste-de-un-allreduce/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-coste-de-un-allreduce/motor.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import {
  GRAFICA,
  LAMINA,
  MARGENES,
  enlacesDe,
  flechaEntre,
  graficaDe,
  lugarDe,
  reglaDe,
  tarjetasDe,
  trozosDe,
  viajesDe,
} from './geometria.ts';

type Props = PropsDeVista<typeof mesaDelAllreduce>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

const medidas = (suyas: Medidas): Medidas => suyas;

/** Lo que dice de una pieza su ficha: aquí no se vuelve a calcular nada. */
const valorDe = (estado: Estado, id: IdPieza): string =>
  mesaDelAllreduce.motor.examinar(estado, id)?.valor ?? '';

function Tarjetas({
  estado,
  anterior,
  pieza,
  relacion,
}: Pick<Props, 'estado' | 'anterior' | 'pieza' | 'relacion'>) {
  const { configuracion, ultimos } = estado;
  const { tarjetas: cuantas } = configuracion;
  return (
    <div className="suma-lamina" data-cuantas={cuantas}>
      <svg viewBox={`0 0 ${String(LAMINA.ancho)} ${String(LAMINA.alto)}`} aria-hidden focusable="false">
        {enlacesDe(configuracion).map((enlace) => (
          <path key={enlace.de} className="suma-enlace" d={flechaEntre(enlace, cuantas).camino} />
        ))}
        {ultimos.map((mensaje) => {
          const { camino, punta } = flechaEntre(mensaje, cuantas);
          return (
            <g key={`${String(mensaje.de)} ${String(mensaje.a)}`} className="suma-mensaje">
              <path d={camino} {...relacion(idDeTarjeta(mensaje.de), idDeTarjeta(mensaje.a))} />
              <path className="suma-punta" d={punta} />
            </g>
          );
        })}
      </svg>
      {tarjetasDe(estado).map(({ numero, id }) => {
        const { x, y, ancho, alto } = lugarDe(numero, cuantas);
        const trozos = trozosDe(estado, anterior, numero);
        return (
          <div
            key={id}
            className="suma-tarjeta"
            style={medidas({
              '--x': `${String(x - ancho / 2)}%`,
              '--y': `${String((100 * (y - alto / 2)) / LAMINA.alto)}%`,
              '--ancho': `${String(ancho)}%`,
              '--alto': `${String((100 * alto) / LAMINA.alto)}%`,
            })}
            data-acabada={trozos.every(({ lleva }) => lleva === cuantas) ? '' : undefined}
            {...pieza(id)}
          >
            <b>
              <span className="suma-que">tarjeta </span>
              {numero}
            </b>
            <span className="suma-trozos">
              {trozos.map(({ numero: trozo, lleva, llevaba, llega }) => (
                <span
                  key={trozo}
                  className="suma-trozo"
                  data-acabado={lleva === cuantas ? '' : undefined}
                  data-llega={llega ? '' : undefined}
                  style={medidas({
                    '--llevaba': llevaba / cuantas,
                    '--lleva': lleva / cuantas,
                  })}
                >
                  <i />
                  <small>{trozo}</small>
                </span>
              ))}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function Tiempo({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { mide, fijo, pasar } = reglaDe(estado.configuracion);
  return (
    <div className="suma-tiempo" {...pieza('tiempo')}>
      <p className="suma-total">
        <span>
          {estado.rondas} {estado.rondas === 1 ? 'ronda' : 'rondas'}
        </span>
        <b data-valor>{valorDe(estado, 'tiempo')}</b>
      </p>
      <span className="suma-regla" style={medidas({ '--fijo': fijo, '--pasar': pasar })} aria-hidden>
        <i data-que="fijo" />
        <i data-que="pasar" />
      </span>
      <p className="suma-extremos" aria-hidden>
        <span>0</span>
        <span>{enTiempo(mide)}</span>
      </p>
      <p className="suma-parte" data-que="fijo" {...pieza('tiempo-fijo')}>
        <span>fijo</span>
        <b data-valor>{valorDe(estado, 'tiempo-fijo')}</b>
      </p>
      <p className="suma-parte" data-que="pasar" {...pieza('tiempo-de-pasar')}>
        <span>pasar los bytes</span>
        <b data-valor>{valorDe(estado, 'tiempo-de-pasar')}</b>
      </p>
    </div>
  );
}

const enParte = (donde: number, de: number): string => `${String((100 * donde) / de)}%`;

/** Cada nombre, donde acaba su curva o debajo del anterior si se pisan. Cuánto es un renglón solo lo sabe la hoja de estilos. */
function sinPisarse(acaban: readonly number[]): readonly string[] {
  const puestos: string[] = [];
  for (const acaba of acaban) {
    const anterior = puestos.at(-1);
    const suyo = enParte(acaba, GRAFICA.alto);
    puestos.push(anterior === undefined ? suyo : `max(${suyo}, ${anterior} + 1.15em)`);
  }
  return puestos;
}

function Tamanos({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { curvas, tiempos, tamanos, ahora, cruce } = graficaDe(estado.configuracion);
  const { izquierda, derecha, arriba, abajo } = MARGENES;
  const altos = sinPisarse(curvas.map(({ acaba }) => acaba));
  return (
    <div className="suma-grafica" {...pieza('otros-tamanos')}>
      <svg viewBox={`0 0 ${String(GRAFICA.ancho)} ${String(GRAFICA.alto)}`} aria-hidden focusable="false">
        {tiempos.map(({ donde }) => (
          <path
            key={donde}
            className="suma-guia"
            d={`M${String(izquierda)} ${String(donde)}H${String(derecha)}`}
          />
        ))}
        <path className="suma-ahora" d={`M${String(ahora.donde)} ${String(arriba)}V${String(abajo)}`} />
        {curvas.map(({ manera, suya, d }) => (
          <path
            key={manera}
            className="suma-curva"
            data-manera={manera}
            data-suya={suya ? '' : undefined}
            d={d}
          />
        ))}
        {cruce !== null && <circle className="suma-cruce" cx={cruce.x} cy={cruce.y} r="1.6" />}
        {curvas.map(({ manera, suya, ahora: alto }) => (
          <circle
            key={manera}
            className="suma-punto"
            data-suya={suya ? '' : undefined}
            cx={ahora.donde}
            cy={alto}
            r={suya ? 1.5 : 0.9}
          />
        ))}
      </svg>
      {tiempos.map(({ donde, rotulo }) => (
        <span
          key={rotulo}
          className="suma-marca"
          data-eje="tiempo"
          style={medidas({ '--y': enParte(donde, GRAFICA.alto), '--x': enParte(izquierda, GRAFICA.ancho) })}
        >
          {rotulo}
        </span>
      ))}
      {tamanos.map(({ donde, rotulo }) => (
        <span
          key={rotulo}
          className="suma-marca"
          data-eje="tamano"
          style={medidas({ '--x': enParte(donde, GRAFICA.ancho), '--y': enParte(abajo, GRAFICA.alto) })}
        >
          {rotulo}
        </span>
      ))}
      {curvas.map(({ manera, nombre, suya }, lugar) => (
        <span
          key={manera}
          className="suma-marca"
          data-eje="nombre"
          data-suya={suya ? '' : undefined}
          style={medidas({ '--y': altos[lugar] ?? 0, '--x': enParte(derecha, GRAFICA.ancho) })}
        >
          {nombre}
        </span>
      ))}
    </div>
  );
}

function Vista({ estado, anterior, pieza, relacion, paso, medio }: Props) {
  return (
    <div
      className="suma"
      data-medio={medio}
      data-con-grafica={estado.configuracion.conOtrosTamanos ? '' : undefined}
    >
      <div className="suma-hoja" style={medidas({ '--este-paso': paso, '--rondas': estado.rondas })}>
        <Tarjetas estado={estado} anterior={anterior} pieza={pieza} relacion={relacion} />
        <Tiempo estado={estado} pieza={pieza} />
        {estado.configuracion.conOtrosTamanos && <Tamanos estado={estado} pieza={pieza} />}
      </div>
    </div>
  );
}

export default registrarVista(mesaDelAllreduce, {
  Vista,
  viajes: ({ sucesos, estado }) => (sucesos.some(({ tipo }) => tipo === 'ronda') ? viajesDe(estado) : []),
  ajustes,
});
