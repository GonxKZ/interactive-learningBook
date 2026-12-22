/**
 * El programa, impreso y con el lápiz a mano. Lo que se lee es un listado con sus colores; encima hay un campo de
 * texto transparente, así que escribir, seleccionar, deshacer y el teclado del teléfono funcionan como siempre.
 */
import { useEffect, useMemo, useRef, useState, type Dispatch, type ReactElement } from 'react';
import { escribirCorto, sinPasar, valoresPorRenglon } from '#dominio/lenguaje-l/taller/al-margen.ts';
import { enRenglones, type Marca, type Retal } from '#dominio/lenguaje-l/taller/renglones.ts';
import type { AccionDeTaller, EstadoDeTaller } from './estado.ts';
import type { Observacion } from './simulacion.ts';

type ClaseDeMarca = 'elegido' | 'senalado' | 'error' | 'sin-pasar';

function marcasDe(
  { analisis, programa, elegido, senalado }: EstadoDeTaller,
  observacion: Observacion,
): readonly Marca<ClaseDeMarca>[] {
  const errores = analisis.errores.map(({ tramo }) => ({
    clase: 'error' as const,
    desde: tramo.inicio.indice,
    hasta: tramo.fin.indice,
  }));
  if (analisis.comprobado !== programa.comprobado) return errores;
  const deNodo = (clase: ClaseDeMarca, nodo: number): readonly Marca<ClaseDeMarca>[] => {
    const { inicio, fin } = programa.arbol.get(nodo)?.nodo.tramo ?? {};
    return inicio === undefined || fin === undefined
      ? []
      : [{ clase, desde: inicio.indice, hasta: fin.indice }];
  };
  return [
    ...deNodo('elegido', elegido),
    ...(senalado === null ? [] : deNodo('senalado', senalado.nodo)),
    ...sinPasar(programa.arbol, observacion.seguimiento),
  ];
}

function RetalImpreso({ retal }: { readonly retal: Retal<ClaseDeMarca> }): ReactElement {
  const { texto, tinte, marcas } = retal;
  const clases = [`tl-${tinte}`, ...marcas.map((marca) => `tl-${marca}`)];
  // Un error en un hueco no tiene letras: se señala el sitio.
  if (texto === '') clases.push('tl-hueco');
  return <span className={clases.join(' ')}>{texto}</span>;
}

interface PropsDeListado {
  readonly estado: EstadoDeTaller;
  readonly observacion: Observacion;
  readonly hacer: Dispatch<AccionDeTaller>;
  readonly idDeErrores: string;
}

/** Qué renglones caben a la vez y cuál es el primero que se ve. */
interface Vista {
  readonly primero: number;
  readonly caben: number;
}

export function Listado({ estado, observacion, hacer, idDeErrores }: PropsDeListado): ReactElement {
  const { analisis, programa } = estado;
  const { texto, fichas, errores } = analisis;
  const alDia = analisis.comprobado === programa.comprobado;
  const renglones = useMemo(
    () => enRenglones(texto, fichas, marcasDe(estado, observacion)),
    [texto, fichas, estado, observacion],
  );
  const valores = useMemo(
    () => (!alDia ? new Map<number, never>() : valoresPorRenglon(programa.arbol, observacion.seguimiento)),
    [programa, observacion, alDia],
  );

  const ventana = useRef<HTMLDivElement>(null);
  const [vista, setVista] = useState<Vista | null>(null);
  useEffect(() => {
    const suya = ventana.current;
    if (suya === null) return undefined;
    const mirar = (): void => {
      const filas = Array.from(suya.querySelectorAll<HTMLElement>('.tl-renglon'));
      const { scrollTop, clientHeight } = suya;
      const seVe = ({ offsetTop, offsetHeight }: HTMLElement): boolean =>
        offsetTop + offsetHeight / 2 >= scrollTop && offsetTop + offsetHeight / 2 <= scrollTop + clientHeight;
      const primero = Math.max(0, filas.findIndex(seVe));
      const caben = filas.filter(seVe).length;
      setVista((antes) => (antes?.primero === primero && antes.caben === caben ? antes : { primero, caben }));
    };
    const vigia = new ResizeObserver(mirar);
    vigia.observe(suya);
    if (suya.firstElementChild !== null) vigia.observe(suya.firstElementChild);
    suya.addEventListener('scroll', mirar, { passive: true });
    return () => {
      vigia.disconnect();
      suya.removeEventListener('scroll', mirar);
    };
  }, []);

  const pasar = (hacia: 1 | -1): void => {
    const suya = ventana.current;
    if (suya === null || vista === null) return;
    const filas = suya.querySelectorAll<HTMLElement>('.tl-renglon');
    const destino = Math.max(0, Math.min(vista.primero + hacia * vista.caben, filas.length - 1));
    suya.scrollTo({ top: filas[destino]?.offsetTop ?? 0 });
  };
  const ultimo = vista === null ? renglones.length : Math.min(vista.primero + vista.caben, renglones.length);
  const seCorta = vista !== null && vista.caben < renglones.length;

  return (
    <div className="tl-listado">
      <div className="tl-ventana" ref={ventana}>
        <div className="tl-papel">
          <pre className="tl-impreso" aria-hidden="true">
            {renglones.map((retales, lugar) => (
              <span className="tl-renglon" key={lugar}>
                {retales.map((retal, cual) => (
                  <RetalImpreso key={`${retal.desde}-${cual}`} retal={retal} />
                ))}
                {'\n'}
                <span className="tl-valor">
                  {valores
                    .get(lugar + 1)
                    ?.map(({ valor }) => escribirCorto(valor))
                    .join(', ')}
                </span>
              </span>
            ))}
          </pre>
          <textarea
            className="tl-campo"
            value={texto}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            aria-label="Programa en L. Se puede cambiar"
            aria-invalid={errores.length > 0}
            aria-describedby={idDeErrores}
            onChange={({ target }) => {
              hacer({ tipo: 'escribir', texto: target.value, cursor: target.selectionStart });
            }}
            onSelect={({ currentTarget }) => {
              hacer({ tipo: 'elegir-letra', indice: currentTarget.selectionStart });
            }}
          />
        </div>
      </div>
      {seCorta && (
        <div className="tl-folio">
          <button
            type="button"
            className="tl-pasa"
            disabled={vista.primero === 0}
            onClick={() => {
              pasar(-1);
            }}
          >
            <span className="tl-oculto">Renglones anteriores</span>
          </button>
          <span>
            {vista.primero + 1}–{ultimo} de {renglones.length}
          </span>
          <button
            type="button"
            className="tl-pasa tl-pasa--sigue"
            disabled={ultimo >= renglones.length}
            onClick={() => {
              pasar(1);
            }}
          >
            <span className="tl-oculto">Renglones siguientes</span>
          </button>
        </div>
      )}
    </div>
  );
}
