/**
 * El programa, impreso y con el lápiz a mano. Lo que se lee es un listado con sus colores; encima hay un campo de
 * texto transparente, así que escribir, seleccionar, deshacer y el teclado del teléfono funcionan como siempre.
 */
import { useEffect, useMemo, useRef, useState, type Dispatch, type ReactElement } from 'react';
import { escribirCorto, sinPasar, valoresPorRenglon } from '#dominio/lenguaje-l/taller/al-margen.ts';
import { enRenglones, type Marca, type Retal } from '#dominio/lenguaje-l/taller/renglones.ts';
import type { AccionDeTaller, EstadoDeTaller } from './estado.ts';
import { Folio } from './Folio.tsx';
import type { Observacion } from './simulacion.ts';

type ClaseDeMarca = 'elegido' | 'senalado' | 'nueva' | 'error' | 'sin-pasar';

function marcasDe(
  { analisis, programa, elegido, senalado }: EstadoDeTaller,
  observacion: Observacion,
  cambiadas: ReadonlySet<string>,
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
    ...programa.fichas.flatMap(({ tramo: { inicio, fin } }, lugar) =>
      cambiadas.has(`ficha-${lugar}`)
        ? [{ clase: 'nueva' as const, desde: inicio.indice, hasta: fin.indice }]
        : [],
    ),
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
  /** Las fichas que no estaban en el programa de partida, por su identificador en la hoja de fichas. */
  readonly cambiadas?: ReadonlySet<string> | undefined;
  readonly hacer: Dispatch<AccionDeTaller>;
  readonly idDeErrores: string;
}

/** Qué renglones caben a la vez y cuál es el primero que se ve. */
interface Vista {
  readonly primero: number;
  readonly caben: number;
  /** Si cabría entero sin el folio. Se mira así para que ponerlo y quitarlo no dependa de que esté puesto. */
  readonly entero: boolean;
}
const NINGUNA: ReadonlySet<string> = new Set();

export function Listado({
  estado,
  observacion,
  cambiadas = NINGUNA,
  hacer,
  idDeErrores,
}: PropsDeListado): ReactElement {
  const { analisis, programa } = estado;
  const { texto, fichas, errores } = analisis;
  const alDia = analisis.comprobado === programa.comprobado;
  const renglones = useMemo(
    () => enRenglones(texto, fichas, marcasDe(estado, observacion, cambiadas)),
    [texto, fichas, estado, observacion, cambiadas],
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
    const papel = suya.parentElement;
    const mirar = (): void => {
      const filas = Array.from(suya.querySelectorAll<HTMLElement>('.tl-renglon'));
      const { scrollTop, clientHeight } = suya;
      const seVe = ({ offsetTop, offsetHeight }: HTMLElement): boolean =>
        offsetTop + offsetHeight / 2 >= scrollTop && offsetTop + offsetHeight / 2 <= scrollTop + clientHeight;
      const primero = Math.max(0, filas.findIndex(seVe));
      const caben = filas.filter(seVe).length;
      const libre = (papel?.clientHeight ?? 0) - 2 * suya.offsetTop;
      const entero = (suya.querySelector('.tl-impreso')?.clientHeight ?? 0) <= libre;
      setVista((antes) =>
        antes?.primero === primero && antes.caben === caben && antes.entero === entero
          ? antes
          : { primero, caben, entero },
      );
    };
    const vigia = new ResizeObserver(mirar);
    vigia.observe(suya);
    for (const otra of [papel, suya.firstElementChild]) if (otra !== null) vigia.observe(otra);
    // Al escribir, el navegador mueve la hoja lo justo para que se vea el cursor. Se deja en un renglón entero.
    const cuadrar = (): void => {
      const alto = Number.parseFloat(getComputedStyle(suya).lineHeight);
      suya.scrollTo({ top: Math.round(suya.scrollTop / alto) * alto });
    };
    suya.addEventListener('scroll', mirar, { passive: true });
    suya.addEventListener('scrollend', cuadrar);
    return () => {
      vigia.disconnect();
      suya.removeEventListener('scroll', mirar);
      suya.removeEventListener('scrollend', cuadrar);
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

  return (
    <div className="tl-listado">
      <div
        className="tl-ventana"
        ref={ventana}
        data-corre=""
        onWheel={(evento) => {
          // La rueda pasa la página del libro. Mientras quede programa por ver, corre el programa.
          const { scrollTop, scrollHeight, clientHeight } = evento.currentTarget;
          const queda = evento.deltaY > 0 ? scrollHeight - clientHeight - scrollTop : scrollTop;
          if (queda > 1) evento.stopPropagation();
        }}
      >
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
            // Hasta que el taller está en marcha, nadie leería lo que se escribiera aquí.
            readOnly={vista === null}
            onChange={({ target }) => {
              hacer({ tipo: 'escribir', texto: target.value, cursor: target.selectionStart });
            }}
            onSelect={({ currentTarget }) => {
              hacer({ tipo: 'elegir-letra', indice: currentTarget.selectionStart });
            }}
          />
        </div>
      </div>
      {vista?.entero === false && (
        <Folio
          que="Renglones"
          primero={vista.primero + 1}
          ultimo={ultimo}
          total={renglones.length}
          pasar={pasar}
        />
      )}
    </div>
  );
}
