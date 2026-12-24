import type { CSSProperties } from 'react';
import { GRUPOS, UNIVERSO } from '#dominio/instrumentos/ins-arbol-van-emde-boas/arbol.ts';
import { acabada, arbolDe } from '#dominio/instrumentos/ins-arbol-van-emde-boas/estado.ts';
import type { Estado } from '#dominio/instrumentos/ins-arbol-van-emde-boas/estado.ts';
import { mesaDelArbolDeVanEmdeBoas } from '#dominio/instrumentos/ins-arbol-van-emde-boas/instrumento.ts';
import { sitios } from '#dominio/instrumentos/ins-arbol-van-emde-boas/narracion.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import { enBits, grupos, loQueSale, mitades, numeros, puestos, saltos } from './geometria.ts';
import type { Grupo, Numero } from './geometria.ts';
import { accionesDelLector, viajes } from './movimiento.ts';

type Props = PropsDeVista<typeof mesaDelArbolDeVanEmdeBoas>;
type SoloEstado = Pick<Props, 'estado' | 'pieza'>;
type ConVariables = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

const conVariables = (variables: Readonly<Record<`--${string}`, number | string>>): ConVariables => variables;
const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

function Casilla({ de }: { readonly de: Numero }) {
  return (
    <span
      className="veb-numero"
      data-como={de.como}
      data-x={si(de.esX)}
      data-sale={si(de.sale)}
      data-mirada={si(de.mirada)}
    >
      {de.numero}
    </span>
  );
}

/** El puesto de cada parada, en un redondel, para seguir el camino con la vista. */
function Paradas({ estado, id }: Pick<Props, 'estado'> & { readonly id: string }) {
  return (
    <span className="veb-paradas">
      {puestos(estado, id).map((puesto) => (
        <i key={puesto}>{puesto}</i>
      ))}
    </span>
  );
}

function Raiz({ estado, pieza }: SoloEstado) {
  const arbol = arbolDe(estado);
  const [alto, bajo] = mitades(estado.x);
  const sale = loQueSale(estado);
  return (
    <div className="veb-raiz" data-pasa={si(puestos(estado, 'raiz').length > 0)} {...pieza('raiz')}>
      <Paradas estado={estado} id="raiz" />
      <span>
        menor{' '}
        <b data-valor data-sale={si(sale !== null && sale === arbol?.menor)}>
          {arbol?.menor ?? 'ninguno'}
        </b>
      </span>
      <span>
        mayor <b>{arbol?.mayor ?? 'ninguno'}</b>
      </span>
      <span className="veb-mitades">
        {`${estado.x} = `}
        <code>{alto}</code>
        <code>{bajo}</code>
      </span>
    </div>
  );
}

function ElGrupo({ grupo, estado, pieza }: SoloEstado & { readonly grupo: Grupo }) {
  return (
    <div className="veb-grupo" data-pasa={si(puestos(estado, grupo.id).length > 0)} {...pieza(grupo.id)}>
      <span className="veb-nombre">
        <span>{grupo.cual}</span>
        <Paradas estado={estado} id={grupo.id} />
      </span>
      {grupo.numeros.map((numero) => (
        <Casilla key={numero.numero} de={numero} />
      ))}
    </div>
  );
}

function Arbol({ estado, pieza }: SoloEstado) {
  const losGrupos = grupos(estado);
  return (
    <div className="veb-arbol">
      <Raiz estado={estado} pieza={pieza} />
      <span className="veb-rotulo">
        resumen <Paradas estado={estado} id="resumen" />
      </span>
      <div
        className="veb-resumen"
        data-pasa={si(puestos(estado, 'resumen').length > 0)}
        {...pieza('resumen')}
      >
        {losGrupos.map(({ cual, conAlgo, elegido }) => (
          <span key={cual} data-con-algo={si(conAlgo)} data-elegido={si(elegido)}>
            <code>{enBits(cual)}</code>
            <span>{conAlgo ? 'algo' : 'nada'}</span>
          </span>
        ))}
      </div>
      <span className="veb-rotulo">grupos</span>
      <div className="veb-grupos">
        {losGrupos.map((grupo) => (
          <ElGrupo key={grupo.cual} grupo={grupo} estado={estado} pieza={pieza} />
        ))}
        <span className="veb-dentro" aria-hidden="true">
          {Array.from({ length: GRUPOS }, (_, fila) => (
            <code key={fila}>{enBits(fila)}</code>
          ))}
        </span>
      </div>
    </div>
  );
}

/** Los saltos van por encima de las casillas, en un dibujo de dieciséis de ancho. */
const ALTO_DEL_SALTO = 2.4;

function Array16({ estado, pieza }: SoloEstado) {
  return (
    <div className="veb-array" {...pieza('array')}>
      <svg viewBox={`0 0 ${UNIVERSO} ${ALTO_DEL_SALTO}`} aria-hidden="true">
        {saltos(estado).map(([desde, hasta]) => (
          <path
            key={hasta}
            d={`M${desde + 0.5} ${ALTO_DEL_SALTO}Q${(desde + hasta + 1) / 2} ${-ALTO_DEL_SALTO / 2} ${hasta + 0.5} ${ALTO_DEL_SALTO}`}
          />
        ))}
      </svg>
      <span className="veb-casillas" style={conVariables({ '--cuantas': UNIVERSO })}>
        {numeros(estado).map((numero) => (
          <Casilla key={numero.numero} de={numero} />
        ))}
      </span>
    </div>
  );
}

const respuesta = (estado: Estado): string => {
  if (!acabada(estado)) return '…';
  return estado.sale === null ? 'ninguno' : `el ${estado.sale}`;
};

function Vista({ estado, pieza }: Props) {
  const { forma, x, hechas } = estado;
  return (
    <div className="veb banco__desliza" data-forma={forma}>
      {forma === 'arbol' ? (
        <Arbol estado={estado} pieza={pieza} />
      ) : (
        <Array16 estado={estado} pieza={pieza} />
      )}
      <div className="veb-cuenta" {...pieza('cuenta')}>
        <span>
          {`detrás del ${x} va `}
          <b>{respuesta(estado)}</b>
        </span>
        <span className="veb-hechas">
          <b data-valor>{sitios(forma, hechas)}</b>
          <span className="veb-rayitas" aria-hidden="true">
            {Array.from({ length: hechas }, (_, i) => (
              <i key={i} />
            ))}
          </span>
        </span>
      </div>
    </div>
  );
}

export default registrarVista(mesaDelArbolDeVanEmdeBoas, {
  Vista,
  viajes,
  ajustes,
  acciones: accionesDelLector,
});
