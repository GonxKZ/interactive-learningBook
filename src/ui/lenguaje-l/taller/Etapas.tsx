/**
 * Las etapas que dejan instrucciones. Hay una abierta, con cada línea explicada, y de las demás se ve un renglón: lo que
 * da el trozo elegido o, si algo ha cambiado, las líneas que han cambiado.
 */
import {
  useCallback,
  useId,
  useMemo,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type Dispatch,
  type ReactElement,
} from 'react';
import { trozoDe } from '#dominio/lenguaje-l/posicion.ts';
import type { Cambio } from '#dominio/lenguaje-l/taller/comparar.ts';
import { extraer, type Renglon } from '#dominio/lenguaje-l/taller/hojas.ts';
import type { EtapaDeCodigo, NombreDeHoja } from '#dominio/lenguaje-l/taller/nombres-de-hojas.ts';
import { Marcado } from '#ui/texto/Marcado.tsx';
import type { AccionDeTaller, EstadoDeTaller } from './estado.ts';
import { Folio } from './Folio.tsx';
import { COMO_SE_LEE, decirCambio, enUnaLinea, TITULOS } from './textos.ts';

/** Las líneas de una etapa cerrada que van en la página por si se imprime o si no hay con qué abrirla. */
const EN_PAPEL = 24;
/** Las que tienen bloques con nombre. En las otras, lo del margen es el sitio que ocupa cada instrucción. */
const CON_BLOQUES: ReadonlySet<EtapaDeCodigo> = new Set(['llvm', 'intermedio', 'procesador'] as const);

interface PropsDeEtapas {
  readonly estado: EstadoDeTaller;
  readonly etapas: readonly EtapaDeCodigo[];
  readonly cambios: ReadonlyMap<NombreDeHoja, Cambio>;
  readonly hacer: Dispatch<AccionDeTaller>;
}

const SIN_CAMBIOS: Cambio = { nuevas: new Set(), quitadas: 0 };

export function Etapas({ estado, etapas, cambios, hacer }: PropsDeEtapas): readonly ReactElement[] {
  return etapas.map((cual) => (
    <Etapa key={cual} cual={cual} estado={estado} cambio={cambios.get(cual) ?? SIN_CAMBIOS} hacer={hacer} />
  ));
}

interface PropsDeEtapa {
  readonly cual: EtapaDeCodigo;
  readonly estado: EstadoDeTaller;
  readonly cambio: Cambio;
  readonly hacer: Dispatch<AccionDeTaller>;
}

function Etapa({ cual, estado, cambio, hacer }: PropsDeEtapa): ReactElement {
  const { programa, original, elegido, abierta } = estado;
  const titulo = useId();
  const { renglones, dentroDe } = useMemo(() => extraer(programa, cual, elegido), [programa, cual, elegido]);
  const contenedor = dentroDe === null ? undefined : programa.arbol.get(dentroDe);
  const estaAbierta = abierta === cual;
  const [lista, setLista] = useState<HTMLOListElement | null>(null);
  const lineas = usePaginas(lista, renglones, cambio.nuevas);
  const seHaTocado = programa.texto !== original.texto;
  const cambia = cambio.nuevas.size + cambio.quitadas > 0;
  const seVen = renglones.filter(({ id }) => cambio.nuevas.has(id)).length;
  const pasada: CSSProperties & Readonly<Record<'--pagina', number>> = { '--pagina': lineas.pagina };
  return (
    <div
      className="tl-etapa"
      role="group"
      aria-labelledby={titulo}
      data-hoja={cual}
      data-abierta={estaAbierta}
      data-ajena={contenedor !== undefined}
    >
      <div className="tl-cabeza">
        <button
          type="button"
          className="tl-abre"
          aria-expanded={estaAbierta}
          onClick={() => {
            hacer({ tipo: 'abrir', etapa: cual });
          }}
        >
          <span className="tl-titulo" id={titulo}>
            {TITULOS[cual]}
          </span>
          {estaAbierta && !seHaTocado && <span className="tl-como-se-lee">{COMO_SE_LEE[cual]}</span>}
          {!estaAbierta && (
            <span className="tl-asoma">
              {contenedor === undefined ? (
                <Asoman renglones={renglones} estado={estado} cambio={cambio} />
              ) : (
                <>
                  va dentro de <code>{enUnaLinea(trozoDe(programa.texto, contenedor.nodo.tramo))}</code>
                </>
              )}
            </span>
          )}
          {seHaTocado && (
            <span className="tl-cambia" data-cambia={cambia}>
              {estaAbierta ? decirCambio(cambio, seVen) : cambia ? 'cambia' : 'igual'}
            </span>
          )}
        </button>
        {estaAbierta && (
          <Folio que="Líneas" total={renglones.length} {...lineas.vista} pasar={lineas.pasar} />
        )}
      </div>
      <div className="tl-hoja">
        {contenedor !== undefined && (
          <p className="tl-ajena">
            Aquí no da nada por separado. Va dentro de{' '}
            <code>{enUnaLinea(trozoDe(programa.texto, contenedor.nodo.tramo))}</code>:
          </p>
        )}
        <div className="tl-rollo">
          <ol className="tl-lineas" ref={setLista} style={pasada}>
            {(estaAbierta ? renglones : renglones.slice(0, EN_PAPEL)).map((renglon, lugar) => (
              <Linea
                key={renglon.id}
                renglon={renglon}
                etiqueta={
                  CON_BLOQUES.has(cual) && renglon.margen !== renglones[lugar - 1]?.margen
                    ? renglon.margen
                    : ''
                }
                sitio={CON_BLOQUES.has(cual) ? '' : renglon.margen}
                nueva={cambio.nuevas.has(renglon.id)}
                encendida={estado.senalado?.nodo === renglon.nodo}
                alEnfocar={() => {
                  lineas.irA(lugar);
                }}
                hacer={hacer}
              />
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

/** Lo que se ve de una etapa cerrada: lo que se señala, lo que ha cambiado o, si no hay nada de eso, lo primero. */
function Asoman({
  renglones,
  estado: { senalado },
  cambio: { nuevas },
}: Pick<PropsDeEtapa, 'estado' | 'cambio'> & { readonly renglones: readonly Renglon[] }): ReactElement {
  const senaladas = renglones.filter(({ nodo }) => nodo === senalado?.nodo);
  const cambiadas = renglones.filter(({ id }) => nuevas.has(id));
  const suyas = [senaladas, cambiadas, renglones].find(({ length }) => length > 0) ?? [];
  return <code>{suyas.map(({ texto }) => texto.trim()).join(' · ')}</code>;
}

function Linea({
  renglon: { nodo, texto, glosa },
  etiqueta,
  sitio,
  nueva,
  encendida,
  alEnfocar,
  hacer,
}: Pick<PropsDeEtapa, 'hacer'> & {
  readonly renglon: Renglon;
  /** El nombre del bloque que empieza en ella, si empieza alguno. */
  readonly etiqueta: string;
  /** El byte en el que está, o los suyos. */
  readonly sitio: string;
  readonly nueva: boolean;
  readonly encendida: boolean;
  readonly alEnfocar: () => void;
}): ReactElement {
  // Lo que hace ya se lee a su lado: al señalarla solo se enciende el trozo del que sale.
  const senalar = (): void => {
    hacer({ tipo: 'senalar', que: { nodo, codigo: texto.trim(), glosa: '' } });
  };
  const dejar = (): void => {
    hacer({ tipo: 'senalar', que: null });
  };
  return (
    <li>
      {etiqueta !== '' && <span className="tl-etiqueta">{etiqueta}:</span>}
      <button
        type="button"
        className="tl-linea"
        data-nueva={nueva}
        data-encendida={encendida}
        onPointerEnter={senalar}
        onPointerLeave={dejar}
        onFocus={() => {
          alEnfocar();
          senalar();
        }}
        onBlur={dejar}
        onClick={senalar}
      >
        <code>{texto.trimEnd()}</code>
        <span className="tl-glosa">
          {nueva && <span className="tl-oculto">Nueva. </span>}
          <Marcado texto={glosa} />
        </span>
        {sitio !== '' && <span className="tl-sitio">{sitio}</span>}
      </button>
    </li>
  );
}

interface Paginas {
  readonly pagina: number;
  /** La primera línea que se ve y la última, contando desde 1. */
  readonly vista: { readonly primero: number; readonly ultimo: number };
  readonly pasar: (hacia: 1 | -1) => void;
  /** Pasa a la página en la que está esa línea. */
  readonly irA: (lugar: number) => void;
}

/**
 * Las líneas se reparten en columnas del alto de la hoja, y se ve una columna cada vez. Con otro trozo se empieza por la
 * primera, y si algo ha cambiado, por la que tiene la primera línea nueva.
 */
function usePaginas(
  lista: HTMLElement | null,
  renglones: readonly Renglon[],
  nuevas: ReadonlySet<string>,
): Paginas {
  const reparto = useReparto(lista);
  /** La que ha pedido el lector, y de qué líneas: con otras ya no vale. */
  const [pedida, setPedida] = useState<{
    readonly pagina: number;
    readonly de: readonly Renglon[];
  } | null>(null);
  const primeraNueva = renglones.findIndex(({ id }) => nuevas.has(id));
  const suya = pedida?.de === renglones ? pedida.pagina : (reparto[primeraNueva] ?? 0);
  const pagina = Math.min(suya, reparto.at(-1) ?? 0);
  return {
    pagina,
    vista:
      reparto.length === 0
        ? { primero: 1, ultimo: Infinity }
        : { primero: reparto.indexOf(pagina) + 1, ultimo: reparto.lastIndexOf(pagina) + 1 },
    pasar: (hacia) => {
      setPedida({ pagina: pagina + hacia, de: renglones });
    },
    irA: (lugar) => {
      setPedida({ pagina: reparto[lugar] ?? 0, de: renglones });
    },
  };
}

/** En qué columna cae cada línea. Lo decide el navegador, que es quien sabe cuántos renglones ocupa cada una. */
function useReparto(lista: HTMLElement | null): readonly number[] {
  const alCambiarDeTamano = useCallback(
    (avisar: () => void) => {
      const vigia = new ResizeObserver(avisar);
      if (lista !== null) vigia.observe(lista);
      return () => {
        vigia.disconnect();
      };
    },
    [lista],
  );
  const medido = useSyncExternalStore(
    alCambiarDeTamano,
    () => medir(lista),
    () => '',
  );
  return useMemo(() => (medido === '' ? [] : medido.split(' ').map(Number)), [medido]);
}

/** Las columnas, escritas una detrás de otra: así dos medidas iguales son el mismo texto. Cerrada no mide nada. */
function medir(lista: HTMLElement | null): string {
  if (lista === null || lista.clientWidth === 0) return '';
  const ancho = lista.clientWidth + Number.parseFloat(getComputedStyle(lista).columnGap);
  return Array.from(lista.children, (linea) =>
    linea instanceof HTMLElement ? Math.round(linea.offsetLeft / ancho) : 0,
  ).join(' ');
}
