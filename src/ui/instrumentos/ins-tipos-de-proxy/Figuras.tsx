/**
 * Las figuras de quien llama, del proxy y de lo que tiene detrás. Todas caben en el mismo marco, para que al cambiar de
 * una escena a otra las llamadas sigan en su sitio.
 */
import type { ReactNode } from 'react';
import type { Mochila } from '#dominio/instrumentos/ins-tipos-de-proxy/mochila.ts';
import { A_LA_VISTA, RETRATOS } from '#dominio/instrumentos/ins-tipos-de-proxy/retratos.ts';
import type { Retratos } from '#dominio/instrumentos/ins-tipos-de-proxy/retratos.ts';
import { PERDIDAS } from '#dominio/instrumentos/ins-tipos-de-proxy/tienda.ts';
import type { Tienda } from '#dominio/instrumentos/ins-tipos-de-proxy/tienda.ts';
import type { Medidas } from '../formas/comun.ts';

const Marco = ({ children }: { readonly children: ReactNode }) => (
  <svg className="proxy__dibujo" viewBox="0 0 64 52" aria-hidden="true" focusable="false">
    {children}
  </svg>
);
const los = (cuantos: number): readonly number[] => Array.from({ length: cuantos }, (_, i) => i);

/* — Los retratos ———————————————————————————————————————————————————————————————————— */

/** Ocho colores que se reparten entre los cien. */
const COLORES = 8;
const colorDe = (cual: number): Medidas => ({ '--tono': 25 + (cual % COLORES) * 137.5 });

/** Una ventana con cuatro sitios. En cada uno sale una cara cuando se dibuja. */
const Menu = ({ dibujados }: Retratos) => (
  <Marco>
    <rect x="1.5" y="2" width="61" height="48" rx="3" />
    <path d="M1.5 11h61M6 6.5h.01M10 6.5h.01M14 6.5h.01" />
    {los(A_LA_VISTA).map((cual) => (
      <g key={cual} transform={`translate(${4.5 + 14.2 * cual} 16)`}>
        <rect width="12.4" height="28" rx="1" data-hueco={dibujados.includes(cual) ? undefined : ''} />
        {dibujados.includes(cual) && (
          <path
            className="proxy__cara"
            style={colorDe(cual)}
            d="M6.2 6a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM1 27.5Q1 17 6.2 17t5.2 10.5z"
          />
        )}
      </g>
    ))}
  </Marco>
);

/** Diez filas de diez. */
const cuadritos = (cuales: readonly number[]): string =>
  cuales.map((i) => `M${8 + 5 * (i % 10)} ${2 + 5 * Math.floor(i / 10)}h3.5v3.5h-3.5z`).join('');
/** Los que están en la memoria, cada uno con su color. */
const Llenos = ({ cargados }: Pick<Retratos, 'cargados'>) => (
  <>
    {los(COLORES).map((color) => (
      <path
        key={color}
        className="proxy__cara"
        style={colorDe(color)}
        d={cuadritos(cargados.filter((cual) => cual % COLORES === color))}
      />
    ))}
  </>
);
const CienProxies = ({ abierto, cargados }: Retratos) => (
  <Marco>
    <path className="proxy__fino" d={abierto ? cuadritos(los(RETRATOS)) : ''} />
    <Llenos cargados={cargados} />
  </Marco>
);
const EnLaMemoria = ({ cargados }: Retratos) => (
  <Marco>
    <rect className="proxy__fondo" x="5" y="0.75" width="54" height="50.5" rx="2" />
    <Llenos cargados={cargados} />
  </Marco>
);

/* — La mochila —————————————————————————————————————————————————————————————————————— */

const COSAS: Readonly<Record<string, string>> = {
  'una llave': 'M4.5 4.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM7.5 7.5H14v3M11 7.5V10',
  'una cuerda':
    'M7.5 2.5c3.8 0 6 1.3 6 3.2s-2.2 3.2-6 3.2-6-1.3-6-3.2 2.2-3.2 6-3.2zM1.5 5.7v3.6c0 1.9 2.2 3.2 6 3.2s6-1.3 6-3.2V5.7M5.3 5.7q2.2-1.5 4.4 0-2.2 1.5-4.4 0',
  'un farol': 'M5 4h5M7.5 1.5V4M4 6h7l1 7H3zM7.5 8v2.5',
};
/** El dibujo de una cosa, que la lleva un hilo o está en la mochila. */
export const Cosa = ({ cual }: { readonly cual: string }) => (
  <svg className="proxy__cosa" viewBox="0 0 15 15" aria-hidden="true" focusable="false">
    <path d={COSAS[cual] ?? ''} />
  </svg>
);

/** Cerrado, es del color del hilo que lo tiene. */
const Candado = ({ cerrojo }: Mochila) => (
  <Marco>
    <path
      className="proxy__grueso"
      d={cerrojo === null ? 'M22 25V12a10 10 0 0 1 20 0v3' : 'M22 25V16a10 10 0 0 1 20 0v9'}
    />
    <rect x="14" y="25" width="36" height="25" rx="4" data-hilo={cerrojo ?? undefined} />
    <path className="proxy__ojo" data-hilo={cerrojo ?? undefined} d="M32 34.5v6M32 34.5h.01" />
  </Marco>
);

/** Dos huecos. Lo que se mete de más asoma por arriba. */
const SITIOS = ['translate(15.5 29)', 'translate(33.5 29)', 'translate(45 1) rotate(14)'] as const;
const Bolsa = ({ cosas }: Mochila) => (
  <Marco>
    <path d="M25 12V6q0-4 4-4h6q4 0 4 4v6" />
    <path className="proxy__fondo" d="M11 26Q11 10 32 10t21 16v18q0 6-6 6H17q-6 0-6-6z" />
    <path d="M11.5 23q20.5 6 41 0" />
    {SITIOS.map((donde, i) => {
      const cosa = cosas[i];
      if (i > 1 && cosa === undefined) return null;
      return (
        <g key={donde} transform={donde}>
          <rect
            width="15"
            height="15"
            rx="1.5"
            data-hueco={cosa === undefined ? '' : undefined}
            data-de-mas={i > 1 ? '' : undefined}
          />
          {cosa !== undefined && <path d={COSAS[cosa] ?? ''} />}
        </g>
      );
    })}
  </Marco>
);

/* — La tienda ——————————————————————————————————————————————————————————————————————— */

const POCION = 'M3 0h4M3.7 0v4L.6 9.5Q-.5 13 2.5 13h5q3 0 1.9-3.5L6.3 4V0';

/** Una consola. En la pantalla está la lista de precios, o la poción cuando se sabe que se tiene. */
const Consola = ({ que, precios, sabidos, acabado }: Tienda) => (
  <Marco>
    <rect className="proxy__fondo" x="1" y="7" width="62" height="38" rx="10" />
    <path d="M8 22.5v7M4.5 26h7M54 23h.01M58 28h.01" />
    <rect x="15" y="11" width="34" height="30" rx="1" />
    {que === 'catalogo' ? (
      los(precios).map((cual) => {
        const y = 11 + (30 * (cual + 0.5)) / precios;
        return (
          <path
            key={cual}
            className="proxy__renglon"
            data-sabido={cual < (sabidos ?? 0) ? '' : undefined}
            d={`M19 ${y}h15M39 ${y}h6`}
          />
        );
      })
    ) : (
      <path
        className="proxy__pocion"
        data-falta={acabado ? undefined : ''}
        transform="translate(23 14) scale(1.8)"
        d={POCION}
      />
    )}
  </Marco>
);

/** Una caja con dos antenas. Las ondas se encienden mientras hay algo de camino. */
const Antenas = ({ deCamino }: Tienda) => (
  <Marco>
    <path d="M18 34 12 14M46 34l6-20" />
    <rect x="9" y="34" width="46" height="14" rx="3" />
    <path d="M17 41h.01M23 41h.01M29 41h.01" />
    <path
      className="proxy__ondas"
      data-de-camino={deCamino ? '' : undefined}
      d="M28 26q4-4 8 0M24.5 20.5q7.5-7 15 0M21 15q11-10 22 0"
    />
  </Marco>
);

/** Un toldo a rayas y un estante. Con cada compra falta otra poción. */
const Puesto = ({ compras }: Tienda) => (
  <Marco>
    <path className="proxy__fondo" d="M7 20v30h50V20" />
    <path className="proxy__toldo" d="M8 3h48l6 14H2z" />
    <path className="proxy__rayas" d="M17.6 3h9.6l-1.2 14H14zM36.8 3h9.6l3.6 14H38z" />
    <path
      className="proxy__toldo"
      d="M2 17a6 4 0 0 0 12 0 6 4 0 0 0 12 0 6 4 0 0 0 12 0 6 4 0 0 0 12 0 6 4 0 0 0 12 0z"
    />
    <path d="M10 44.5h44" />
    {los(PERDIDAS + 1).map((cual) => (
      <path
        key={cual}
        className="proxy__pocion"
        data-falta={cual < compras ? '' : undefined}
        transform={`translate(${11.5 + 11 * cual} 29.5) scale(1.05)`}
        d={POCION}
      />
    ))}
  </Marco>
);

/** La de cada columna, en cada uno de los tres sitios. */
export const DE_LOS_RETRATOS = { quien: Menu, proxy: CienProxies, deVerdad: EnLaMemoria } as const;
export const DE_LA_MOCHILA = { proxy: Candado, deVerdad: Bolsa } as const;
export const DE_LA_TIENDA = { quien: Consola, proxy: Antenas, deVerdad: Puesto } as const;
