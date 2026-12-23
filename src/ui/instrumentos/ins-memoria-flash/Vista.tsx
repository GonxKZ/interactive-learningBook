/**
 * Un SSD por dentro. Arriba, las páginas que ve el ordenador, con sus números de siempre; abajo, los bloques de la
 * flash. De cada una sale una pista hasta el sitio donde está de verdad, y con cada escritura la pista cambia.
 */
import { useState } from 'react';
import type { CSSProperties } from 'react';
import {
  enEspera,
  enPeligro,
  paginasDelBloque,
} from '#dominio/instrumentos/ins-memoria-flash/controlador.ts';
import type {
  Celda,
  Configuracion,
  Estado,
  Pedido,
} from '#dominio/instrumentos/ins-memoria-flash/controlador.ts';
import { instrumento } from '#dominio/instrumentos/ins-memoria-flash/instrumento.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import { altoDelTablero, pistaDe } from './geometria.ts';

type Props = PropsDeVista<typeof instrumento>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;

/** Los pedidos que se ven esperando. De los demás se dice cuántos son. Con la letra al doble caben en dos filas. */
const A_LA_VISTA = 5;

const LAPIZ = 'M2 10L2.6 7.4 8.6 1.4 10.6 3.4 4.6 9.4ZM7.4 2.6L9.4 4.6';
const GOMA = 'M1.5 7.5L6.5 2.5 10.5 6 6 10.5H3.5ZM4 5L8 8.5';

const Icono = ({ de }: { readonly de: Pedido['tipo'] }) => (
  <svg className="flash__icono" viewBox="0 0 12 12" aria-hidden="true">
    <path d={de === 'escribir' ? LAPIZ : GOMA} />
  </svg>
);

// — Lo que pide el ordenador —————————————————————————————————————————————————————————————————————

function Pedidos({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { pendientes } = estado;
  const resto = pendientes.length - A_LA_VISTA;
  return (
    <div className="flash__pedidos" {...pieza('pedidos')}>
      <span className="flash__rotulo">Pide</span>
      {pendientes.slice(0, A_LA_VISTA).map(({ tipo, pagina }, lugar) => (
        <span key={pendientes.length - lugar} className="flash__pedido">
          <Icono de={tipo} />
          {pagina}
        </span>
      ))}
      {resto > 0 && <span className="flash__resto">y {resto} más</span>}
      {pendientes.length === 0 && <span className="flash__resto">nada más</span>}
    </div>
  );
}

/** El lápiz y la goma. Trabajan con la última página que se ha tocado en el mapa. */
function Mandos({ estado, actuar, pieza }: Pick<Props, 'estado' | 'actuar' | 'pieza'>) {
  const [pagina, elegir] = useState(0);
  const tocada = estado.mapa.findIndex((_, cual) => pieza(`mapa/pagina-${cual}`)['data-elegida'] === '');
  if (tocada >= 0 && tocada !== pagina) elegir(tocada);
  if (actuar === null) return null;
  const mando = (tipo: Pedido['tipo'], que: string) => (
    <button
      type="button"
      className="flash__mando"
      aria-label={que}
      onClick={() => {
        actuar({ tipo: 'pedir', pedido: { tipo, pagina } });
      }}
    >
      <Icono de={tipo} />
      {pagina}
    </button>
  );
  return (
    <div className="flash__mandos">
      {mando('escribir', `Pedir que se escriba la página ${pagina}`)}
      {mando('olvidar', `Avisar de que la página ${pagina} ya no hace falta`)}
    </div>
  );
}

// — El mapa y sus pistas —————————————————————————————————————————————————————————————————————————

function Pistas({ estado, anterior, relacion }: Pick<Props, 'estado' | 'anterior' | 'relacion'>) {
  const { configuracion, mapa } = estado;
  return (
    <svg
      className="flash__pistas"
      viewBox={`0 0 1000 ${altoDelTablero(configuracion)}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {mapa.map((fisica, pagina) => {
        if (fisica === null) return null;
        const recien = anterior !== null && anterior.mapa[pagina] !== fisica;
        return (
          <path
            key={pagina}
            className={recien ? 'flash__recien' : undefined}
            pathLength={1}
            d={pistaDe(configuracion, pagina, fisica)}
            {...relacion(`mapa/pagina-${pagina}`, `pagina-${fisica}`)}
          />
        );
      })}
    </svg>
  );
}

function Mapa({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  return (
    <div className="flash__mapa" {...pieza('mapa')}>
      {estado.mapa.map((fisica, pagina) => (
        <span
          key={pagina}
          className="flash__casilla"
          data-vacia={fisica === null ? '' : undefined}
          {...pieza(`mapa/pagina-${pagina}`)}
        >
          {pagina}
        </span>
      ))}
    </div>
  );
}

// — La flash —————————————————————————————————————————————————————————————————————————————————————

/** Una raya por cada borrado, de cinco en cinco. */
function Palotes({ cuantos }: { readonly cuantos: number }) {
  const grupos = Array.from({ length: Math.ceil(cuantos / 5) }, (_, grupo) =>
    Math.min(5, cuantos - 5 * grupo),
  );
  return (
    <span className="flash__palotes" aria-hidden="true">
      {grupos.map((palotes, grupo) => (
        <svg key={grupo} viewBox="0 0 16 10">
          <path
            d={`${Array.from({ length: Math.min(4, palotes) }, (_, palote) => `M${2 + 3.4 * palote} 1L${1.6 + 3.4 * palote} 9`).join('')}${palotes === 5 ? 'M0 7.6L15 2.4' : ''}`}
          />
        </svg>
      ))}
    </span>
  );
}

const textoDe = (celda: Celda): string => (celda.clase === 'borrada' ? '·' : celda.valor);

function Pagina({
  fisica,
  celda,
  antes,
  pieza,
}: Pick<Props, 'pieza'> & {
  readonly fisica: number;
  readonly celda: Celda;
  readonly antes: Celda | undefined;
}) {
  const envejece = celda.clase === 'vieja' && antes !== undefined && antes.clase !== 'vieja';
  return (
    <span className="flash__pagina" data-clase={celda.clase} {...pieza(`pagina-${fisica}`)}>
      <span className="flash__numero">{fisica}</span>
      <span data-valor>{textoDe(celda)}</span>
      {celda.clase === 'vieja' && (
        <svg
          className={envejece ? 'flash__tachon flash__ahora' : 'flash__tachon'}
          viewBox="0 0 40 12"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M2 10L38 2M2 3L38 9.5" />
        </svg>
      )}
    </span>
  );
}

const seBorra = ({ sucesos }: Pick<Props, 'sucesos'>): number | null =>
  sucesos.flatMap((suceso) => (suceso.tipo === 'borra' ? [suceso.bloque] : []))[0] ?? null;

function Bloques({
  estado,
  anterior,
  sucesos,
  pieza,
}: Pick<Props, 'estado' | 'anterior' | 'sucesos' | 'pieza'>) {
  return (
    <div className="flash__bloques">
      {estado.borrados.map((veces, bloque) => (
        <div
          key={bloque}
          className="flash__bloque"
          data-se-borra={seBorra({ sucesos }) === bloque ? '' : undefined}
          {...pieza(`bloque-${bloque}`)}
        >
          <span className="flash__cabecera">
            <span>bloque {bloque}</span>
            <Palotes cuantos={veces} />
          </span>
          {paginasDelBloque(estado, bloque).map(({ fisica, celda }) => (
            <Pagina
              key={fisica}
              fisica={fisica}
              celda={celda}
              antes={anterior?.celdas[fisica]}
              pieza={pieza}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

// — La memoria del controlador y las cuentas —————————————————————————————————————————————————————

function Memoria({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const expuestas = new Set(enPeligro(estado).map(({ pagina }) => pagina));
  const guardadas = enEspera(estado);
  return (
    <div
      className="flash__memoria"
      data-en-peligro={expuestas.size > 0 ? '' : undefined}
      {...pieza('memoria')}
    >
      <span className="flash__rotulo">Su memoria</span>
      <span className="flash__guardadas">
        {guardadas.map(({ pagina, valor }) => (
          <span key={pagina} data-expuesta={expuestas.has(pagina) ? '' : undefined}>
            {valor}
          </span>
        ))}
        {guardadas.length === 0 && 'vacía'}
      </span>
      {expuestas.size > 0 && <span className="flash__aviso">solo está aquí</span>}
    </div>
  );
}

function Cuentas({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { pedidas, programadas } = estado.cuentas;
  const largo = Math.max(20, programadas);
  const barra = (cuantas: number): CSSProperties => ({ inlineSize: `${(100 * cuantas) / largo}%` });
  return (
    <div className="flash__cuentas" {...pieza('cuentas')}>
      <span>pedidas</span>
      <i style={barra(pedidas)} />
      <b>{pedidas}</b>
      <span>programadas</span>
      <i style={barra(programadas)} />
      <b>{programadas}</b>
    </div>
  );
}

function Vista(props: Props) {
  const { estado, configuracion, paso } = props;
  const { logicas, bloques, paginasPorBloque } = configuracion;
  const medidas: Medidas = {
    '--este': paso,
    '--logicas': logicas,
    '--bloques': bloques,
    '--paginas': paginasPorBloque,
  };
  return (
    <div className="flash banco__desliza" style={medidas}>
      <div className="flash__arriba">
        <Pedidos {...props} />
        <Mandos {...props} />
      </div>
      <div className="flash__tablero">
        <Mapa {...props} />
        <Bloques {...props} />
        <Pistas {...props} />
      </div>
      <div className="flash__abajo">
        <Memoria estado={estado} pieza={props.pieza} />
        <Cuentas estado={estado} pieza={props.pieza} />
      </div>
    </div>
  );
}

// — Lo que viaja —————————————————————————————————————————————————————————————————————————————————

const pagina = (fisica: number): string => `pagina-${fisica}`;

/** Lo que va de un sitio a otro en un paso. Un pedido entra por su número del ordenador y sale por el de la flash. */
function viajes({
  sucesos,
  anterior,
  estado,
}: {
  readonly sucesos: Props['sucesos'];
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] {
  const pide = sucesos.find((suceso) => suceso.tipo === 'pide');
  const conPedido = pide !== undefined;
  const enMemoria = new Set(enEspera(anterior).map((una) => una.pagina));
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    switch (suceso.tipo) {
      case 'pide':
        return [
          { desde: 'pedidos', hacia: `mapa/pagina-${suceso.pagina}`, que: suceso.valor, tramo: [0, 0.4] },
          // Si no se puede programar todavía, espera en la memoria.
          ...(enEspera(estado).some((una) => una.valor === suceso.valor)
            ? [
                {
                  desde: `mapa/pagina-${suceso.pagina}`,
                  hacia: 'memoria',
                  que: suceso.valor,
                  tramo: [0.4, 0.65],
                } as const,
              ]
            : []),
        ];
      case 'salva':
        return enEspera(estado)
          .filter(({ motivo }) => motivo === 'copia')
          .map(({ fisica, valor }) => ({
            desde: pagina(fisica),
            hacia: 'memoria',
            que: valor,
            tramo: [0.55, 0.9],
          }));
      case 'programa': {
        const tramo = conPedido ? ([0.45, 0.9] as const) : ([0, 0.9] as const);
        const desde =
          suceso.motivo === 'copia' && suceso.deja !== null && suceso.deja.fisica !== suceso.fisica
            ? pagina(suceso.deja.fisica)
            : enMemoria.has(suceso.pagina)
              ? 'memoria'
              : `mapa/pagina-${suceso.pagina}`;
        return [{ desde, hacia: pagina(suceso.fisica), que: suceso.valor, tramo }];
      }
      case 'borra':
      case 'recoge':
      case 'olvida':
      case 'encola':
      case 'no-existe':
      case 'parado':
        return [];
    }
  });
}

export default registrarVista(instrumento, {
  Vista,
  viajes,
  ajustables: ['sin-sitio', 'desgaste'],
  ajustes: [
    {
      clase: 'elegir',
      id: 'politica',
      rotulo: 'Dónde guarda la versión nueva',
      opciones: [
        { valor: 'por-registro', rotulo: 'En la siguiente página libre' },
        { valor: 'en-su-sitio', rotulo: 'En la misma página de siempre' },
      ],
      leer: ({ politica }) => politica,
      poner: (configuracion, valor) => {
        const politica: Configuracion['politica'] = valor === 'en-su-sitio' ? valor : 'por-registro';
        return { ...configuracion, politica };
      },
    },
  ],
});
