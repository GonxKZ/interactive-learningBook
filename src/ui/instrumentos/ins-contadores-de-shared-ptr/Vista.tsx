/**
 * Arriba, las variables. De cada una baja un hilo al bloque: macizo si es dueña y de puntos si solo mira. En el bloque
 * están los dos contadores, y debajo el objeto.
 *
 * Cada marco es una petición de memoria. Con `make_shared` hay uno para el bloque y el objeto, y con `new`, uno para cada
 * uno. Al devolverse se queda en el filete. En el ciclo, cada nodo lleva dentro un puntero que va al bloque del otro.
 */
import type { ReactNode } from 'react';
import {
  bytesDelBloque,
  bytesDelObjeto,
  cuentasDe,
  pedido,
  perdida,
} from '#dominio/instrumentos/ins-contadores-de-shared-ptr/cuentas.ts';
import type {
  Configuracion,
  Nodo,
  Puntero,
} from '#dominio/instrumentos/ins-contadores-de-shared-ptr/estado.ts';
import { mesaDeContadores } from '#dominio/instrumentos/ins-contadores-de-shared-ptr/instrumento.ts';
import {
  idDeBloque,
  idDeObjeto,
  idDePuntero,
} from '#dominio/instrumentos/ins-contadores-de-shared-ptr/textos.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeContadores>;
type ConPieza = Pick<Props, 'pieza'>;

/** Una argolla para quien tiene y un ojo para quien mira. */
const Icono = ({ clase }: { readonly clase: Puntero['clase'] }) => (
  <svg className="cuenta__icono" viewBox="0 0 16 12" aria-hidden>
    {clase === 'dueno' ? (
      <>
        <circle cx="8" cy="7.5" r="3.5" />
        <path d="M8 4V1" />
      </>
    ) : (
      <>
        <path d="M1 6Q8-1 15 6 8 13 1 6Z" />
        <circle className="cuenta__pupila" cx="8" cy="6" r="1.75" />
      </>
    )}
  </svg>
);

function PunteroDibujado({ uno, pieza }: { readonly uno: Puntero } & ConPieza) {
  const { id, nombre, clase, lleva } = uno;
  return (
    <span
      className="cuenta__puntero"
      data-clase={clase}
      data-vacio={lleva === null ? '' : undefined}
      {...pieza(idDePuntero(id))}
    >
      <Icono clase={clase} />
      <code>{nombre}</code>
      <b data-valor>{lleva === null ? 'vacío' : clase === 'dueno' ? 'dueño' : 'mira'}</b>
    </span>
  );
}

// — Las variables ————————————————————————————————————————————————————————————————————————————————

function Variables({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const variables = estado.punteros.filter(({ en }) => en === null);
  return variables.map((uno, i) => {
    const sitio: Medidas = { gridColumn: i + 1 };
    return (
      <span key={uno.id} className="cuenta__variable" style={sitio}>
        {uno.lleva !== null && (
          <i
            className="cuenta__hilo"
            data-clase={uno.clase}
            aria-hidden
            {...relacion(idDePuntero(uno.id), idDeBloque(uno.lleva))}
          />
        )}
        <PunteroDibujado uno={uno} pieza={pieza} />
      </span>
    );
  });
}

// — Lo que hay al otro lado ——————————————————————————————————————————————————————————————————————

/** Una petición de memoria. Devuelta, queda el hueco. */
const Peticion = ({
  sigue,
  bytes,
  children,
}: {
  readonly sigue: boolean;
  readonly bytes: number;
  readonly children: ReactNode;
}) => (
  <div className="cuenta__peticion" data-devuelta={sigue ? undefined : ''}>
    {children}
    <small>{sigue ? `${bytes} bytes` : `devueltos ${bytes}`}</small>
  </div>
);

function Bloque({ estado, nodo, pieza }: Pick<Props, 'estado' | 'pieza'> & { readonly nodo: Nodo }) {
  const { duenos, observadores, memoria } = cuentasDe(estado, nodo.id);
  return (
    <div
      className="cuenta__bloque"
      data-devuelto={nodo.bloque ? undefined : ''}
      {...pieza(idDeBloque(nodo.id))}
    >
      {nodo.id === 'textura' && <span className="cuenta__rotulo">bloque</span>}
      <span className="cuenta__contador" data-cero={duenos === 0 ? '' : undefined}>
        <b>{duenos}</b>
        <small>dueños</small>
      </span>
      <span className="cuenta__contador" data-cero={memoria === 0 ? '' : undefined}>
        <b>{memoria}</b>
        <small>miran{memoria > observadores ? ' +1' : ''}</small>
      </span>
    </div>
  );
}

function Objeto({ estado, nodo, pieza }: Pick<Props, 'estado' | 'pieza'> & { readonly nodo: Nodo }) {
  const miembro = estado.punteros.find(({ en }) => en === nodo.id);
  return (
    <div
      className="cuenta__objeto"
      data-muerto={nodo.vive ? undefined : ''}
      data-devuelto={nodo.objeto ? undefined : ''}
      {...pieza(idDeObjeto(nodo.id))}
    >
      <span className="cuenta__rotulo">
        {nodo.id === 'textura' ? <span>textura</span> : <code>{nodo.id}</code>}
        <b data-valor>
          {nodo.vive
            ? miembro === undefined
              ? 'viva'
              : 'vivo'
            : miembro === undefined
              ? 'muerta'
              : 'muerto'}
        </b>
      </span>
      {miembro !== undefined && <PunteroDibujado uno={miembro} pieza={pieza} />}
    </div>
  );
}

function NodoDibujado({
  estado,
  nodo,
  columna,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly nodo: Nodo; readonly columna: string }) {
  const sitio: Medidas = { gridColumn: columna };
  const bloque = <Bloque estado={estado} nodo={nodo} pieza={pieza} />;
  const objeto = <Objeto estado={estado} nodo={nodo} pieza={pieza} />;
  const [delBloque, delObjeto] = [bytesDelBloque(estado), bytesDelObjeto(nodo.id)];
  return (
    <div className="cuenta__nodo" style={sitio}>
      {estado.pedida === 'junta' ? (
        <Peticion sigue={nodo.bloque} bytes={delBloque + delObjeto}>
          {bloque}
          {objeto}
        </Peticion>
      ) : (
        <>
          <Peticion sigue={nodo.bloque} bytes={delBloque}>
            {bloque}
          </Peticion>
          <Peticion sigue={nodo.objeto} bytes={delObjeto}>
            {objeto}
          </Peticion>
        </>
      )}
    </div>
  );
}

/** Del miembro de cada nodo al bloque del otro. Se cruzan en medio. */
function Cruzados({ estado, relacion }: Pick<Props, 'estado' | 'relacion'>) {
  const miembros = estado.punteros.filter(({ en }) => en !== null);
  if (miembros.length === 0) return null;
  return (
    <span className="cuenta__cruzados" aria-hidden>
      <svg viewBox="0 0 1 100" preserveAspectRatio="none">
        {miembros.map(({ id, en, clase, lleva }) =>
          lleva === null ? null : (
            <path
              key={id}
              d={en === 'a' ? 'M0 72L1 22' : 'M1 72L0 22'}
              data-clase={clase}
              {...relacion(idDePuntero(id), idDeBloque(lleva))}
            />
          ),
        )}
      </svg>
      {miembros.map(({ id, en, lleva }) =>
        lleva === null ? null : <i key={id} data-hacia={en === 'a' ? 'b' : 'a'} />,
      )}
    </span>
  );
}

function Memoria({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const sinNadie = perdida(estado) > 0;
  const quedan = pedido(estado);
  return (
    <p className="cuenta__memoria" data-perdida={sinNadie ? '' : undefined} {...pieza('memoria')}>
      Pedido: <b data-valor>{quedan} bytes</b>
      <span data-callado={sinNadie ? undefined : ''}>, y nadie los va a devolver</span>
    </p>
  );
}

function Vista({ estado, pieza, relacion, paso }: Props) {
  const enCiclo = estado.montaje === 'ciclo';
  const medidas: Medidas = { '--columnas': enCiclo ? 2 : 3 };
  return (
    <Dibujo paso={paso} mira="[data-cambiada]">
      <div className="cuenta" style={medidas} data-montaje={estado.montaje}>
        <Variables estado={estado} pieza={pieza} relacion={relacion} />
        {estado.nodos.map((nodo, i) => (
          <NodoDibujado
            key={nodo.id}
            estado={estado}
            nodo={nodo}
            columna={enCiclo ? String(i + 1) : '1 / -1'}
            pieza={pieza}
          />
        ))}
        <Cruzados estado={estado} relacion={relacion} />
        <Memoria estado={estado} pieza={pieza} />
      </div>
    </Dibujo>
  );
}

const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'pedida',
    rotulo: 'La textura se crea con',
    opciones: [
      { valor: 'junta', rotulo: '`make_shared`' },
      { valor: 'aparte', rotulo: '`new`' },
    ],
    leer: ({ pedida }) => pedida,
    poner: (configuracion, valor) => ({
      ...configuracion,
      pedida: valor === 'aparte' ? 'aparte' : 'junta',
    }),
  },
];

export default registrarVista(mesaDeContadores, { Vista, viajes, ajustes, ajustables: ['a-tu-manera'] });
