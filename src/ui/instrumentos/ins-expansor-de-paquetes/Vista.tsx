/**
 * Arriba, la expresión como se escribe, con una raya debajo de lo que se repite. Con un juego de puntos dentro de otro hay
 * dos rayas, y cada una llega hasta sus puntos.
 *
 * En medio, el paquete. Debajo, lo que va quedando: las copias que ya se han hecho y, si faltan, el patrón con sus puntos.
 * En un plegado, cada par que se junta queda dentro de su caja, y las cajas se apilan hacia el lado por el que se empezó.
 */
import { Fragment } from 'react';
import { enPartes, PAQUETE, valorDe } from '#dominio/instrumentos/ins-expansor-de-paquetes/arbol.ts';
import type { Argumento, Nodo } from '#dominio/instrumentos/ins-expansor-de-paquetes/arbol.ts';
import { mesaDelExpansor } from '#dominio/instrumentos/ins-expansor-de-paquetes/instrumento.ts';
import { recorrido } from '#dominio/instrumentos/ins-expansor-de-paquetes/motor.ts';
import { porRepartir, quedanPuntos } from '#dominio/instrumentos/ins-expansor-de-paquetes/piezas.ts';
import { idDeElemento } from '#dominio/instrumentos/ins-expansor-de-paquetes/textos.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { ajustes } from './ajustes.ts';

type Props = PropsDeVista<typeof mesaDelExpansor>;

// — Una expresión ————————————————————————————————————————————————————————————————————————————————

const Puntos = () => <b className="paquete__puntos">...</b>;

const Sitio = ({ argumento: { patron, puntos } }: { readonly argumento: Argumento }) =>
  puntos ? (
    <>
      <span className="paquete__patron">
        <Escrita nodo={patron} />
      </span>
      <Puntos />
    </>
  ) : (
    <Escrita nodo={patron} />
  );

function Escrita({ nodo }: { readonly nodo: Nodo }) {
  const nuevo = nodo.nuevo === true ? '' : undefined;
  switch (nodo.clase) {
    case 'nombre':
      return (
        <span data-n={nodo.nombre === PAQUETE ? '' : undefined} data-nuevo={nuevo}>
          {nodo.nombre}
        </span>
      );
    case 'llamada':
      return (
        <span data-nuevo={nuevo}>
          {nodo.nombre}(
          {nodo.argumentos.map((argumento, i) => (
            <Fragment key={i}>
              {i > 0 && ', '}
              <Sitio argumento={argumento} />
            </Fragment>
          ))}
          )
        </span>
      );
    case 'operacion':
      return (
        <span data-nuevo={nuevo}>
          <Escrita nodo={nodo.izquierda} /> {nodo.operador} <Escrita nodo={nodo.derecha} />
        </span>
      );
    case 'parentesis':
      return (
        <span className="paquete__junto" data-nuevo={nuevo}>
          (<Escrita nodo={nodo.dentro} />)
        </span>
      );
    case 'plegado':
      return (
        <span className="paquete__plegado">
          (
          {enPartes(nodo).map((parte, i) => (
            <Fragment key={i}>
              {i > 0 && ' '}
              {typeof parte !== 'string' ? (
                parte === nodo.patron ? (
                  <span className="paquete__patron">
                    <Escrita nodo={parte} />
                  </span>
                ) : (
                  <Escrita nodo={parte} />
                )
              ) : parte === '...' ? (
                <Puntos />
              ) : (
                parte
              )}
            </Fragment>
          ))}
          )
        </span>
      );
  }
}

// — El paquete ———————————————————————————————————————————————————————————————————————————————————

function Paquete({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const faltan = porRepartir(estado);
  return (
    <div className="paquete__elementos" {...pieza('paquete')}>
      <code>n</code>
      {estado.elementos.length === 0 && <small>no hay nada</small>}
      {estado.elementos.map((cual, i) => (
        <code
          key={cual}
          className="paquete__elemento"
          data-repartido={faltan.includes(cual) ? undefined : ''}
          {...pieza(idDeElemento(i))}
        >
          {cual}
        </code>
      ))}
    </div>
  );
}

/** Ocupa siempre lo que ocupe el paso más largo, para que no se mueva lo de debajo. */
function LoQueQueda({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const vale = valorDe(estado.arbol);
  return (
    <div className="paquete__queda" {...pieza('queda')}>
      {recorrido(estado).map((arbol, i) => (
        <code key={i} className="paquete__linea" data-callado aria-hidden>
          <Escrita nodo={arbol} />
        </code>
      ))}
      <code className="paquete__linea" data-roto={estado.roto ? '' : undefined}>
        <Escrita nodo={estado.arbol} />
      </code>
      <small>
        {estado.roto
          ? 'No compila'
          : quedanPuntos(estado)
            ? 'Aún hay puntos'
            : vale === null
              ? 'Ya no hay puntos'
              : `Vale ${vale}`}
      </small>
    </div>
  );
}

function Vista({ estado, configuracion, pieza, paso }: Props) {
  const [escrito] = recorrido(configuracion);
  return (
    <Dibujo paso={paso} mira="[data-nuevo]">
      <div className="paquete">
        <span className="paquete__rotulo">Se escribe</span>
        <code className="paquete__linea" {...pieza('escrito')}>
          {escrito !== undefined && <Escrita nodo={escrito} />}
        </code>
        <Paquete estado={estado} pieza={pieza} />
        <span className="paquete__rotulo">Queda</span>
        <LoQueQueda estado={estado} pieza={pieza} />
      </div>
    </Dibujo>
  );
}

export default registrarVista(mesaDelExpansor, {
  Vista,
  ajustes,
  ajustables: ['tu-patron'],
});
