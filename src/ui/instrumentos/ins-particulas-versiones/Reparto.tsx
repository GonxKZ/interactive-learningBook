import { celdaDelSitio, hiloDe, tocan } from '#dominio/instrumentos/ins-particulas-versiones/reparto.ts';
import type { EstadoDeReparto } from '#dominio/instrumentos/ins-particulas-versiones/reparto.ts';
import type { AtributosDePieza } from '#ui/laboratorio/vista.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';

interface Props {
  readonly estado: EstadoDeReparto;
  readonly pieza: (id: IdPieza) => AtributosDePieza;
}

const FASES = [
  { fase: 'contar', nombre: 'Contar' },
  { fase: 'acumular', nombre: 'Acumular' },
  { fase: 'poner', nombre: 'Dar sitio' },
] as const;

/** La caja en pequeño, con la celda rellena. Dice cuál es sin que haga falta el color. */
const Celda = ({ cual }: { readonly cual: number }) => (
  <i className="reparto-celda" data-celda={cual} aria-hidden />
);

/** Contar, acumular y dar sitio. Arriba las partículas como llegan, en medio las cuentas y abajo el otro array. */
export function Reparto({ estado, pieza }: Props) {
  const lugar = FASES.findIndex(({ fase }) => fase === estado.fase);
  const ahora = new Set(tocan(estado).map(({ particula }) => particula));
  return (
    <div className="reparto" data-hilos={estado.hilos}>
      <p className="reparto-fases" {...pieza('fase')}>
        {FASES.map(({ fase, nombre }, cual) => (
          <span
            key={fase}
            data-ahora={cual === lugar ? '' : undefined}
            data-hecha={lugar === -1 || cual < lugar ? '' : undefined}
          >
            {nombre}
          </span>
        ))}
      </p>
      <div className="reparto-tramo" {...pieza('llegada')}>
        <p>Como llegan</p>
        <div className="reparto-fila">
          {estado.celdas.map((celda, numero) => (
            <span
              key={numero}
              className="reparto-ficha"
              data-celda={celda}
              data-ahora={ahora.has(numero) ? '' : undefined}
              data-pasada={estado.sitios.includes(numero) ? '' : undefined}
              data-otro-hilo={hiloDe(estado, numero) === 1 ? '' : undefined}
              {...pieza(`llegada/p-${numero}`)}
            >
              <b>{numero}</b>
              <Celda cual={celda} />
            </span>
          ))}
        </div>
      </div>
      {estado.cuentas.map((suyas, hilo) => (
        <div key={hilo} className="reparto-cuentas" {...pieza(`cuentas-${hilo}`)}>
          <p>{estado.hilos === 2 ? `Hilo ${hilo}` : 'Cuentas'}</p>
          {suyas.map((cuenta, celda) => (
            <span
              key={celda}
              className="reparto-cuenta"
              data-celda={celda}
              data-sitio={
                estado.fase !== 'contar' && (estado.fase !== 'acumular' || celda < estado.hecho)
                  ? ''
                  : undefined
              }
              {...pieza(`cuentas-${hilo}/celda-${celda}`)}
            >
              <Celda cual={celda} />
              <b data-valor>{cuenta}</b>
            </span>
          ))}
        </div>
      ))}
      <div className="reparto-tramo" {...pieza('repartidas')}>
        <p>Repartidas</p>
        <div className="reparto-fila">
          {estado.sitios.map((una, sitio) => {
            const celda = celdaDelSitio(estado, sitio);
            return (
              <span
                key={sitio}
                className="reparto-sitio"
                data-celda={celda ?? undefined}
                data-lleno={una === null ? undefined : ''}
                {...pieza(`repartidas/sitio-${sitio}`)}
              >
                <b data-valor>{una ?? '·'}</b>
                <small>{sitio}</small>
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
