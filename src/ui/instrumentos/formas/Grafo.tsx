/**
 * Nodos puestos donde diga la vista y las aristas que los unen: un grafo, un protocolo, una máquina de estados. La
 * que va de un nodo a sí mismo da la vuelta por fuera: por encima en la mitad de arriba y por debajo en la de abajo.
 */
import { Fragment } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { siSeToca } from './comun.ts';
import type { Marca, Medidas, Reparte, Une } from './comun.ts';

export interface Nodo {
  readonly id: IdPieza;
  readonly texto: string;
  /** De 0 a 1, desde la izquierda y desde arriba. En los extremos el nodo toca el borde, sin salirse. */
  readonly x: number;
  readonly y: number;
  readonly marca?: Marca | undefined;
}

export interface Arista {
  /** Dos en el mismo sentido entre los mismos nodos caen una encima de otra: haz una con los dos textos. */
  readonly desde: IdPieza;
  readonly hacia: IdPieza;
  /** Lo que cuesta, lo que lleva escrito. En la vuelta de un nodo del borde, no más largo que el propio nodo. */
  readonly texto?: string | undefined;
  readonly marca?: Marca | undefined;
  /** Con punta de flecha, en medio de la línea: ahí se ve midan lo que midan los nodos. */
  readonly dirigida?: boolean;
}

/** A qué altura de la línea va lo que lleva escrito. Lejos de la punta, y cada una cerca de donde sale. */
const DONDE_SE_ESCRIBE = 0.3;

const cuelga = ({ y }: Nodo): boolean => y > 0.5;

export function Grafo({
  nodos,
  aristas,
  cifras,
  proporcion = 1.6,
  pieza,
  relacion,
}: {
  readonly nodos: readonly Nodo[];
  readonly aristas: readonly Arista[];
  /** Las letras que caben en cada nodo. Con seis o siete, tres nodos en fila caben también con la letra al doble. */
  readonly cifras: number;
  /** Cuántas veces más ancho que alto. */
  readonly proporcion?: number;
  readonly pieza: Reparte;
  readonly relacion?: Une;
}) {
  const porId = new Map(nodos.map((nodo) => [nodo.id, nodo]));
  const unidas = aristas.flatMap((arista) => {
    const [desde, hacia] = [porId.get(arista.desde), porId.get(arista.hacia)];
    return desde === undefined || hacia === undefined ? [] : [{ arista, desde, hacia }];
  });
  const vueltas = unidas.filter(({ desde, hacia }) => desde === hacia);
  const lineas = unidas
    .filter(({ desde, hacia }) => desde !== hacia)
    .map(({ arista, desde, hacia }) => ({
      arista,
      deVuelta: aristas.some((otra) => otra.desde === arista.hacia && otra.hacia === arista.desde),
      ...{ x: desde.x, y: desde.y, dx: hacia.x - desde.x, dy: hacia.y - desde.y },
    }));
  const medidas: Medidas = {
    '--cifras': cifras,
    '--proporcion': proporcion,
    // Con la letra al doble no basta la proporción: cada altura distinta pide su sitio.
    '--filas': new Set(nodos.map(({ y }) => y)).size,
    '--sitio-arriba': vueltas.some(({ desde }) => !cuelga(desde)) ? 1 : 0,
    '--sitio-abajo': vueltas.some(({ desde }) => cuelga(desde)) ? 1 : 0,
  };
  return (
    <div className="formas-grafo" style={medidas}>
      <div className="formas-grafo__dentro">
        {lineas.map(({ arista, deVuelta, x, y, dx, dy }) => {
          const suSitio: Medidas = { '--x': x, '--y': y, '--dx': dx, '--dy': dy };
          return (
            <i
              key={`${arista.desde} ${arista.hacia}`}
              className="formas-arista"
              data-marca={arista.marca}
              data-dirigida={arista.dirigida === true ? '' : undefined}
              data-de-vuelta={deVuelta ? '' : undefined}
              style={suSitio}
              {...relacion?.(arista.desde, arista.hacia)}
            />
          );
        })}
        {vueltas.map(({ arista, desde }) => {
          const suSitio: Medidas = { '--x': desde.x, '--y': desde.y };
          const abajo = cuelga(desde) ? '' : undefined;
          return (
            <Fragment key={`${arista.desde} ${arista.hacia}`}>
              <i
                className="formas-vuelta"
                data-marca={arista.marca}
                data-dirigida={arista.dirigida === true ? '' : undefined}
                data-abajo={abajo}
                style={suSitio}
              />
              {arista.texto !== undefined && (
                <small className="formas-vuelta__texto" data-abajo={abajo} style={suSitio}>
                  {arista.texto}
                </small>
              )}
            </Fragment>
          );
        })}
        {lineas.map(({ arista, x, y, dx, dy }) => {
          if (arista.texto === undefined) return null;
          const parte = arista.dirigida === true ? DONDE_SE_ESCRIBE : 0.5;
          const suSitio: Medidas = { '--x': x + dx * parte, '--y': y + dy * parte };
          return (
            <small key={`${arista.desde} ${arista.hacia}`} style={suSitio}>
              {arista.texto}
            </small>
          );
        })}
        {nodos.map(({ id, texto, x, y, marca }) => {
          const suSitio: Medidas = { '--x': x, '--y': y };
          return (
            <span
              key={id}
              className="formas-nodo-suelto formas-caja"
              data-marca={marca}
              style={suSitio}
              {...siSeToca(pieza, id)}
            >
              <b data-valor>{texto}</b>
            </span>
          );
        })}
      </div>
    </div>
  );
}
