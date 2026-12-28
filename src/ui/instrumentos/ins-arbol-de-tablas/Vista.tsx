import { useEffect, useLayoutEffect, useRef } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { PISOS, cubreUnaLinea, lineaDe } from '#dominio/instrumentos/ins-arbol-de-tablas/arbol.ts';
import type { Piso } from '#dominio/instrumentos/ins-arbol-de-tablas/arbol.ts';
import type { Estado, Tarea } from '#dominio/instrumentos/ins-arbol-de-tablas/estado.ts';
import {
  LAS_PAGINAS,
  LA_QUE_ENTRA,
  idDeNumero,
  idDePagina,
  idDePiso,
} from '#dominio/instrumentos/ins-arbol-de-tablas/identificadores.ts';
import { mesaDelArbol } from '#dominio/instrumentos/ins-arbol-de-tablas/instrumento.ts';
import { SIGLAS, tamano } from '#dominio/instrumentos/ins-arbol-de-tablas/textos.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import {
  CANTO,
  COLUMNA_DE_DATOS,
  DE_CERCA,
  NUMERO,
  alAcabar,
  columnaDe,
  deCerca,
  dibujar,
  dondeMirar,
  guardadaEn,
} from './geometria.ts';
import type { Franja, Hilo, Hueco, Renglon, TablaDibujada } from './geometria.ts';
import { accionesDelLector, viajes } from './movimiento.ts';

type Props = PropsDeVista<typeof mesaDelArbol>;
type Pieza = Props['pieza'];
type ConVariables = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

const conVariables = (variables: Readonly<Record<`--${string}`, number | string>>): ConVariables => variables;
const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

/** De izquierda a derecha, como se recorren. */
const COLUMNAS = PISOS.toReversed();

/** Al construir el sitio no hay nada que medir. */
const useAlDibujar = typeof document === 'undefined' ? useEffect : useLayoutEffect;

/** La dirección, en trozos: donde no cabe entera se ven las últimas cifras. Lo de delante ya lo dicen los números. */
function Direccion({ pagina }: { readonly pagina: number }) {
  const cifras = (pagina * 4096).toString(16);
  const [corte, final] = [Math.max(0, cifras.length - 8), Math.max(0, cifras.length - 4)];
  return (
    <span className="arb-direccion">
      <span className="arb-principio">{`0x${cifras.slice(0, corte)}`}</span>
      {final > 0 && <span className="arb-sigue">…</span>}
      <span className="arb-medio">{cifras.slice(corte, final)}</span>
      {cifras.slice(final)}
    </span>
  );
}

// ── La cabecera: el nombre de cada columna y, debajo, el número que le toca de la dirección que entra ──

function LaQueEntra({ tarea, pieza }: { readonly tarea: Tarea; readonly pieza: Pieza }) {
  return (
    <div className="arb-entra" {...pieza(LA_QUE_ENTRA)}>
      {COLUMNAS.map((piso) => (
        <span
          key={piso}
          className="arb-numero"
          data-vez={piso === tarea.piso ? 'toca' : piso > tarea.piso ? 'usado' : 'espera'}
          {...pieza(idDeNumero(piso))}
        >
          {lineaDe(tarea.pagina, piso)}
        </span>
      ))}
      <Direccion pagina={tarea.pagina} />
    </div>
  );
}

/** Con pocas, lo que cubre una línea de cada tabla. Con muchas, cuántas hojas hay en cada columna. */
function Debajo({ estado, muchas }: { readonly estado: Estado; readonly muchas: boolean }) {
  const deUn = (piso: Piso): string =>
    muchas ? `× ${estado.tablas.filter((tabla) => tabla.piso === piso).length}` : tamano(cubreUnaLinea(piso));
  return (
    <div className="arb-debajo" data-cuentas={si(muchas)}>
      {COLUMNAS.map((piso) => (
        <span key={piso}>{deUn(piso)}</span>
      ))}
      <span>{muchas ? `× ${estado.paginas.length}` : 'por línea'}</span>
    </div>
  );
}

function Cabecera({
  estado,
  muchas,
  pieza,
}: {
  readonly estado: Estado;
  readonly muchas: boolean;
  readonly pieza: Pieza;
}) {
  const { tarea, tablas, paginas } = estado;
  const varias = (piso: Piso): boolean => tablas.filter((tabla) => tabla.piso === piso).length > 1;
  // Con muchas, lo que se toca es el mazo. Con pocas están sueltas, y juntas se tocan por el nombre.
  const juntas = (id: string, hay: boolean) => (hay && !muchas ? pieza(id) : {});
  return (
    <div className="arb-cabeza">
      <div className="arb-nombres">
        {COLUMNAS.map((piso) => (
          <b key={piso} {...juntas(idDePiso(piso), varias(piso))}>
            {SIGLAS[piso]}
          </b>
        ))}
        <b {...juntas(LAS_PAGINAS, paginas.length > 1)}>datos</b>
      </div>
      {tarea === null ? (
        <Debajo estado={estado} muchas={muchas} />
      ) : (
        <LaQueEntra tarea={tarea} pieza={pieza} />
      )}
    </div>
  );
}

// ── El árbol ──

/** Los hilos van todos en un dibujo que se estira: de alto un renglón es uno, y de ancho, una columna. */
function Hilos({ hilos, alto }: { readonly hilos: readonly Hilo[]; readonly alto: number }) {
  const trazo = ({ desde: [x, y], hacia: [hasta, hastaY] }: Hilo): string => {
    const medio = (x + hasta) / 2;
    return `M${x} ${y}C${medio} ${y} ${medio} ${hastaY} ${hasta} ${hastaY}`;
  };
  return (
    <svg
      className="arb-hilos"
      viewBox={`0 0 ${COLUMNA_DE_DATOS} ${alto}`}
      preserveAspectRatio="none"
      aria-hidden
      style={conVariables({ '--alto': alto })}
    >
      {[
        ...hilos.filter(({ clase }) => clase === 'puesto'),
        ...hilos.filter(({ clase }) => clase !== 'puesto'),
      ].map((hilo) => (
        <path key={hilo.id} data-clase={hilo.clase} d={trazo(hilo)} />
      ))}
    </svg>
  );
}

function LaTabla({
  dibujada,
  desde,
  pieza,
}: {
  readonly dibujada: TablaDibujada;
  readonly desde: number;
  readonly pieza: Pieza;
}) {
  const { id, columna, rachas, nueva, toca, y } = dibujada;
  const cerca = deCerca(dibujada);
  return (
    <div
      className="arb-tabla"
      data-nueva={si(nueva)}
      data-toca={si(toca !== null)}
      style={conVariables({ '--columna': columna, '--y': y - desde })}
      {...(cerca ? pieza(id) : { 'aria-hidden': true })}
    >
      <span className="arb-hoja" aria-hidden>
        {rachas.map((racha) => (
          <i key={racha.desde} style={conVariables({ '--desde': racha.desde, '--cuantas': racha.cuantas })} />
        ))}
      </span>
    </div>
  );
}

function LaPagina({
  renglon,
  desde,
  pieza,
}: {
  readonly renglon: Renglon;
  readonly desde: number;
  readonly pieza: Pieza;
}) {
  const { pagina, entra, nueva, y } = renglon;
  const cerca = deCerca(renglon);
  return (
    <div
      className="arb-pagina"
      data-entra={si(entra)}
      data-nueva={si(nueva)}
      data-pagina={pagina}
      style={conVariables({ '--y': y - desde })}
      {...(entra || !cerca ? { 'aria-hidden': true } : pieza(idDePagina(pagina)))}
    >
      <span className="arb-hoja" aria-hidden />
      {cerca && <Direccion pagina={pagina} />}
    </div>
  );
}

/** El número de cada línea, pegado a la hoja a la que lleva. */
function Numeros({ tabla, pieza }: { readonly tabla: TablaDibujada; readonly pieza: Pieza }) {
  const { columna, lineas, toca } = tabla;
  return (
    <>
      {lineas.filter(deCerca).map((linea) => (
        <span
          key={linea.id}
          className="arb-linea"
          data-pasada={si(linea.pasada)}
          data-toca={si(toca?.linea === linea.linea)}
          style={conVariables({ '--columna': columna, '--y': linea.y })}
          {...pieza(linea.id)}
        >
          <b data-valor>{linea.linea}</b>
        </span>
      ))}
      {toca?.vacia === true && (
        <span className="arb-linea arb-vacia" style={conVariables({ '--columna': columna, '--y': toca.y })}>
          <b>{toca.linea}</b>
        </span>
      )}
    </>
  );
}

/** Lo que hay entre dos páginas y no se usa, que tampoco cuesta nada. */
function ElHueco({ hueco }: { readonly hueco: Hueco }) {
  return (
    <span className="arb-hueco" style={conVariables({ '--y': hueco.y, '--alto': hueco.alto })}>
      {tamano(hueco.paginas).replace('unos ', '≈ ')}
      <span className="arb-libres"> sin usar</span>
    </span>
  );
}

function Arbol({
  estado,
  sucesos,
  anterior,
  pieza,
}: Pick<Props, 'estado' | 'sucesos' | 'anterior' | 'pieza'>) {
  const { renglones, huecos, tablas, mazos, hilos, alto } = dibujar(estado, sucesos, anterior);
  /** Las hojas de una columna, dentro de su mazo si lo hay. */
  const columna = (cual: number, hojas: (desde: number) => ReactNode): ReactNode => {
    const mazo = mazos.find((uno) => uno.columna === cual);
    if (mazo === undefined) return hojas(0);
    return (
      <div
        className="arb-mazo"
        style={conVariables({ '--columna': cual, ...enFranja(mazo) })}
        {...pieza(mazo.id)}
      >
        {hojas(mazo.y)}
      </div>
    );
  };
  return (
    <div className="arb-arbol">
      <Hilos hilos={hilos} alto={alto} />
      {COLUMNAS.map((piso) => (
        <div key={piso} className="arb-piso">
          {columna(columnaDe(piso), (desde) =>
            tablas
              .filter(({ tabla }) => tabla.piso === piso)
              .map((tabla) => <LaTabla key={tabla.id} dibujada={tabla} desde={desde} pieza={pieza} />),
          )}
        </div>
      ))}
      {tablas.map((tabla) => (
        <Numeros key={tabla.id} tabla={tabla} pieza={pieza} />
      ))}
      {huecos.map((hueco) => (
        <ElHueco key={hueco.y} hueco={hueco} />
      ))}
      {columna(COLUMNA_DE_DATOS, (desde) =>
        renglones.map((renglon) => (
          <LaPagina key={renglon.pagina} renglon={renglon} desde={desde} pieza={pieza} />
        )),
      )}
      {renglones.length === 0 && <span className="arb-ninguna">aún no hay ninguna página</span>}
    </div>
  );
}

const enFranja = ({ y, alto }: Franja) => ({ '--y': y, '--alto': alto });

// ── La cuenta ──

/** Una hoja por cada 4 KiB, a la misma escala: lo que ocupan los datos y lo que ocupan las tablas. */
function Cuentas({
  estado,
  tope,
  pieza,
}: {
  readonly estado: Estado;
  readonly tope: number;
  readonly pieza: Pieza;
}) {
  const { paginas, tablas } = estado;
  const monton = (cuantas: number, clase: string) => (
    <span className="arb-monton" aria-hidden>
      {cuantas > 0 && (
        <i
          className={clase}
          data-juntas={si(tope > 40)}
          style={conVariables({ '--cuantas': cuantas, '--tope': tope })}
        />
      )}
    </span>
  );
  return (
    <div className="arb-cuentas" {...pieza('cuentas')}>
      <span>datos</span>
      {monton(paginas.length, 'arb-de-datos')}
      <span>{tamano(paginas.length)}</span>
      <b>tablas</b>
      {monton(tablas.length, 'arb-de-tablas')}
      <b>{tamano(tablas.length)}</b>
    </div>
  );
}

// ── La lámina ──

/** Si no cabe entera, se corre sola hasta donde está pasando algo. */
function useSeguir(pagina: number | null) {
  const rollo = useRef<HTMLDivElement>(null);
  useAlDibujar(() => {
    const elemento = rollo.current;
    if (elemento === null || pagina === null) return;
    const suya = elemento.querySelector(`[data-pagina="${pagina}"]`);
    if (suya === null) return;
    const marco = elemento.getBoundingClientRect();
    const { top, height } = suya.getBoundingClientRect();
    elemento.scrollTop += top + height / 2 - (marco.top + marco.height / 2);
  }, [pagina]);
  return rollo;
}

/** Con menos, se deja sitio para que el lector ponga alguna más sin que cambie el tamaño de las hojas. */
const POCAS = 4.5;

function Vista({ estado, sucesos, anterior, escena, medio, pieza }: Props) {
  const final = alAcabar(estado);
  const muchas = final.paginas > DE_CERCA;
  const { alto } = dibujar(estado, sucesos, anterior);
  const rollo = useSeguir(dondeMirar(estado, sucesos));
  return (
    <div
      className="arb"
      data-medio={medio}
      data-muchas={si(muchas)}
      data-libre={si(escena === 'libre')}
      style={conVariables({
        '--renglones': Math.max(alto, final.alto, POCAS),
        '--canto': CANTO,
        '--numero': NUMERO,
      })}
    >
      <Cabecera estado={estado} muchas={muchas} pieza={pieza} />
      <div className="arb-rollo banco__desliza" ref={rollo}>
        <Arbol estado={estado} sucesos={sucesos} anterior={anterior} pieza={pieza} />
      </div>
      <Cuentas estado={estado} tope={Math.max(final.paginas, final.tablas, 8)} pieza={pieza} />
    </div>
  );
}

export default registrarVista(mesaDelArbol, {
  Vista,
  viajes,
  acciones: accionesDelLector,
  guardadaEn,
  ajustes,
});
