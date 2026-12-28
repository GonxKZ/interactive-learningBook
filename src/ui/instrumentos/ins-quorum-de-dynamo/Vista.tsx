/**
 * Seis máquinas alrededor de quien pide. Las tres del carrito están unidas por una cadena gruesa. Cada una enseña su carrito con
 * los libros que tiene, y en una nota aparte, lo que guarda para otra. Las que han contestado a lo último llevan una banda y una
 * línea hasta el centro.
 *
 * El botón de cada una la apaga y la enciende. Debajo están las tres cosas que se pueden pedir.
 */
import type { ReactNode } from 'react';
import { MAQUINAS, porDevolver, SUYAS } from '#dominio/instrumentos/ins-quorum-de-dynamo/almacen.ts';
import type { Id, Maquina } from '#dominio/instrumentos/ins-quorum-de-dynamo/almacen.ts';
import {
  enLibros,
  enLista,
  mesaDelQuorum,
  NOMBRE,
} from '#dominio/instrumentos/ins-quorum-de-dynamo/instrumento.ts';
import type {
  Configuracion,
  Estado,
  Pedido,
  Suceso,
} from '#dominio/instrumentos/ins-quorum-de-dynamo/instrumento.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import './vista.css';

type Props = PropsDeVista<typeof mesaDelQuorum>;
type Con<Claves extends keyof Props> = Pick<Props, Claves>;

/* — El círculo —————————————————————————————————————————————————————————————————— */

/** El centro de cada una, en tercios de ancho y sextos de alto. Van como las horas de un reloj, con la A arriba. */
const SITIO: Readonly<Record<Id, readonly [x: number, y: number]>> = {
  a: [150, 100],
  b: [250, 200],
  c: [250, 400],
  d: [150, 500],
  e: [50, 400],
  f: [50, 200],
};
const CENTRO = [150, 300] as const;

/**
 * Por dónde vuelve una nota. Va por los pasillos que hay entre las máquinas, y así se ve entera. `PASILLO` es el de la izquierda y
 * el de la derecha, y `ARRIBA` y `ABAJO`, los que hay por encima y por debajo de quien pide.
 */
const PASILLO = [97.7, 202.3] as const;
const [ARRIBA, ABAJO] = [204, 396] as const;
function porLosPasillos(de: Id, para: Id): string {
  const [x, y] = SITIO[de];
  const [hastaX, hastaY] = SITIO[para];
  /** La altura a la que entra en la suya: por el pasillo si está al otro lado, y por debajo de la cadena si es la de arriba. */
  const entra = hastaY === 100 ? 170 : hastaY === 200 ? ARRIBA : ABAJO;
  if (x === 150) {
    const sale = hastaY === 400 ? 425 : 450;
    return `M${x} ${sale}H${PASILLO[1]}V${hastaY === 400 ? 425 : entra}H${hastaX}`;
  }
  const sale = y === 200 && hastaY === 200 ? ARRIBA : y === 400 && hastaY === 400 ? ABAJO : y;
  return `M${x} ${sale}H${PASILLO[0]}V${entra}H${hastaX}`;
}
/** Las que han contestado a lo último que se ha pedido. */
function lasQueContestan(pedido: Pedido | null): readonly Id[] {
  switch (pedido?.tipo) {
    case 'escribe':
      return pedido.en.map(({ id }) => id);
    case 'lee':
      return pedido.de;
    case 'devuelve':
    case undefined:
      return [];
  }
}

function LasLineas({ estado: { pedido } }: Con<'estado'>) {
  const contestan = lasQueContestan(pedido);
  const punto = (id: Id): string => SITIO[id].join(' ');
  return (
    <svg className="copias-lineas" viewBox="0 0 300 600" preserveAspectRatio="none" aria-hidden="true">
      <path className="copias-circulo" d={`M${MAQUINAS.map(punto).join('L')}Z`} />
      <path className="copias-suyas" d={`M${SUYAS.map(punto).join('L')}`} />
      {contestan.map((id) => (
        <path
          key={id}
          className="copias-contesta"
          data-pedido={pedido?.tipo}
          d={`M${CENTRO.join(' ')}L${punto(id)}`}
        />
      ))}
      {pedido?.tipo === 'devuelve' &&
        pedido.notas.map(({ de, para }) => (
          <path key={`${de} ${para}`} className="copias-devuelve" d={porLosPasillos(de, para)} />
        ))}
    </svg>
  );
}

/* — Las máquinas ————————————————————————————————————————————————————————————————— */

/** Los lomos que caben de pie. Con más libros se ve el número. */
const CABEN = 4;
const Libros = ({ cuantos }: { readonly cuantos: number }): ReactNode => (
  <span className="copias-libros">
    {Array.from({ length: Math.min(cuantos, CABEN) }, (_, i) => (
      <i key={i} />
    ))}
    <b>{cuantos}</b>
  </span>
);

function UnaMaquina({
  estado,
  maquina,
  pieza,
  actuar,
  medio,
}: { readonly maquina: Maquina } & Con<'estado' | 'pieza' | 'actuar' | 'medio'>) {
  const { id, viva, libros, notas } = maquina;
  const nombre = NOMBRE(id);
  return (
    <div
      className="copias-maquina"
      data-cual={id}
      data-apagada={viva ? undefined : ''}
      data-suya={SUYAS.includes(id) ? '' : undefined}
      data-contesta={lasQueContestan(estado.pedido).includes(id) ? '' : undefined}
    >
      <span className="copias-dentro" {...pieza(id)}>
        <span>
          <i className="copias-luz" />
          <b>{nombre}</b>
        </span>
        {libros === 0 ? (
          <small>nada</small>
        ) : (
          <span data-vieja={libros < estado.ultimo ? '' : undefined}>
            <Libros cuantos={libros} />
          </span>
        )}
      </span>
      {medio === 'pantalla' && (
        <button
          type="button"
          disabled={actuar === null}
          aria-label={`${viva ? 'Apaga' : 'Enciende'} ${nombre}`}
          onClick={() => actuar?.({ tipo: 'cambia', cual: id })}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 6a8 8 0 1 0 8 0M12 3v9" />
          </svg>
        </button>
      )}
      <span className="copias-nota" data-hay={notas.length > 0 ? '' : undefined}>
        {notas.map(({ para, libros: suyos }) => (
          <span key={para}>
            <span>para {NOMBRE(para)}</span>
            <Libros cuantos={suyos} />
          </span>
        ))}
      </span>
    </div>
  );
}

/* — Quien pide ——————————————————————————————————————————————————————————————————— */

/** Lo que se lee en el centro: qué se ha pedido, qué ha salido y quién ha contestado. */
function loDelCentro({
  pedido,
  ultimo,
  w,
  r,
}: Estado): readonly [que: string, sale: string, nota: string | null] {
  switch (pedido?.tipo) {
    case 'escribe':
      return pedido.hecha
        ? ['escrito', enLibros(pedido.libros), `en ${enLista(pedido.en.map(({ id }) => id))}`]
        : ['escribir', 'no se puede', `${pedido.en.length} de ${w}`];
    case 'lee':
      if (!pedido.hecha) return ['leer', 'no se puede', `${pedido.de.length} de ${r}`];
      return [
        'leído',
        enLibros(pedido.ve),
        pedido.ve < pedido.habia ? `y había ${pedido.habia}` : `de ${enLista(pedido.de)}`,
      ];
    case 'devuelve':
      return pedido.notas.length === 0
        ? ['devolver', 'nada', null]
        : ['devuelto', `para ${enLista(pedido.notas.map(({ para }) => para))}`, null];
    case undefined:
      return ['lo último', enLibros(ultimo), null];
  }
}
function ElCliente({ estado, pieza }: Con<'estado' | 'pieza'>) {
  const [que, sale, nota] = loDelCentro(estado);
  const { pedido } = estado;
  const mal = pedido?.tipo === 'lee' && pedido.hecha && pedido.ve < pedido.habia;
  return (
    <p className="copias-cliente" data-actual data-mal={mal ? '' : undefined} {...pieza('cliente')}>
      <small>{que}</small>
      <b data-valor>{sale}</b>
      {nota !== null && <small>{nota}</small>}
    </p>
  );
}

function LosPedidos({ estado, actuar, medio }: Con<'estado' | 'actuar' | 'medio'>) {
  const { w, r, maquinas } = estado;
  const notas = porDevolver(maquinas).length;
  /** Las que tienen algo guardado en otra y siguen apagadas. */
  const faltan = [
    ...new Set(maquinas.flatMap((una) => (una.viva ? una.notas.map(({ para }) => para) : []))),
  ].filter((para) => maquinas.some(({ id, viva }) => id === para && !viva));
  if (medio === 'papel') return null;
  return (
    <div className="copias-pedidos">
      <button type="button" disabled={actuar === null} onClick={() => actuar?.({ tipo: 'escribe' })}>
        <b>escribe</b>
        <small>W = {w}</small>
      </button>
      <button type="button" disabled={actuar === null} onClick={() => actuar?.({ tipo: 'lee' })}>
        <b>lee</b>
        <small>R = {r}</small>
      </button>
      <button
        type="button"
        disabled={actuar === null || notas === 0}
        onClick={() => actuar?.({ tipo: 'devuelve' })}
      >
        <b>devuelven</b>
        <small>
          {notas === 0 && faltan.length > 0
            ? `${faltan.length === 1 ? 'falta' : 'faltan'} ${enLista(faltan)}`
            : notas === 1
              ? '1 nota'
              : `${notas} notas`}
        </small>
      </button>
    </div>
  );
}

const Vista = ({ estado, paso, pieza, actuar, medio }: Props) => (
  <Dibujo paso={paso} mira="[data-actual]">
    <div className="copias-ancho banco__desliza">
      <div className="copias-mesa">
        <LasLineas estado={estado} />
        {estado.maquinas.map((maquina) => (
          <UnaMaquina
            key={maquina.id}
            estado={estado}
            maquina={maquina}
            pieza={pieza}
            actuar={actuar}
            medio={medio}
          />
        ))}
        <ElCliente estado={estado} pieza={pieza} />
      </div>
    </div>
    <LosPedidos estado={estado} actuar={actuar} medio={medio} />
  </Dibujo>
);

/** Al escribir salen libros del centro, al leer vuelven y al devolver van de una a otra. */
const viajes = ({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'pedido') return [];
    const { pedido } = suceso;
    switch (pedido.tipo) {
      case 'escribe':
        return pedido.hecha
          ? pedido.en.map(({ id }) => ({ desde: 'cliente', hacia: id, que: String(pedido.libros) }))
          : [];
      case 'lee':
        return pedido.hecha ? pedido.de.map((id) => ({ desde: id, hacia: 'cliente', que: 'contesta' })) : [];
      case 'devuelve':
        return pedido.notas.map(({ de, para, libros }) => ({ desde: de, hacia: para, que: String(libros) }));
    }
  });

const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    id: 'relajado',
    rotulo: 'Quórum relajado',
    clase: 'activar',
    leer: ({ relajado }) => relajado,
    poner: (configuracion, relajado) => ({ ...configuracion, relajado }),
  },
  {
    id: 'w',
    rotulo: 'W, las que tienen que confirmar',
    clase: 'numero',
    minimo: 1,
    maximo: 3,
    leer: ({ w }) => w,
    poner: (configuracion, w) => ({ ...configuracion, w }),
  },
  {
    id: 'r',
    rotulo: 'R, las que tienen que contestar al leer',
    clase: 'numero',
    minimo: 1,
    maximo: 3,
    leer: ({ r }) => r,
    poner: (configuracion, r) => ({ ...configuracion, r }),
  },
];

export default registrarVista(mesaDelQuorum, {
  Vista,
  viajes,
  ajustes,
  ajustables: ['una-apagada', 'dejarselo-al-vecino'],
});
