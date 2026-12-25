/** Los dibujos de la escena, uno por historia, y la película que los lleva de una marca a otra. */
import { Component, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, MouseEvent, PointerEvent, ReactNode, Ref } from 'react';
import { flushSync } from 'react-dom';
import type { Examinador } from '#aplicacion/laboratorio/examen.ts';
import { estadoEn } from '#aplicacion/laboratorio/pista.ts';
import { instantes } from '#aplicacion/laboratorio/reproductor.ts';
import type { Reproduccion } from '#aplicacion/laboratorio/reproductor.ts';
import { Marcado } from '../texto/Marcado.tsx';
import { repartir, sinMarcas } from './atributos.ts';
import type { Atencion } from './atributos.ts';
import { Pelicula } from './pelicula.ts';
import type { Lienzo } from './pelicula.ts';
import { sitioDelRotulo } from './rotulo.ts';
import type { Dibujo } from './vista.ts';

/** Al construir no hay página que medir, y React avisaría de que este efecto no hace nada. */
export const useEfectoDeDibujo = typeof document === 'undefined' ? useEffect : useLayoutEffect;

/**
 * El paso exacto que se ve en un dibujo: 3,5 es a mitad de camino entre el 3 y el 4. Su hoja de estilos lo tiene en
 * `--paso`, para lo que crece poco a poco en vez de moverse.
 */
export const enElPaso = (paso: number): CSSProperties & Readonly<Record<'--paso', number>> => ({
  '--paso': paso,
});

export interface GestosDeLienzo {
  readonly alTocar: (cual: number, evento: MouseEvent<HTMLElement>) => void;
  readonly alPasar: (evento: PointerEvent<HTMLElement>) => void;
  readonly alSalir: () => void;
  readonly alTeclear: (evento: KeyboardEvent<HTMLElement>) => void;
}

/** Si el lector ha cambiado algo, y la historia ya no es la del libro. */
export const esDelLector = ({
  anteriores,
  aMedida,
}: Pick<Reproduccion<unknown, unknown, unknown, unknown>, 'anteriores' | 'aMedida'>): boolean =>
  anteriores.length > 0 || aMedida;

/**
 * Un dibujo puede medir otra cosa en la historia del lector: menos procesos, un programa más largo. Mientras dure, se
 * queda con el alto que tenía en la del libro, para que no se mueva lo que viene detrás.
 */
function guardarElAlto(dibujo: HTMLElement | undefined): void {
  if (dibujo === undefined) return;
  // El navegador lo escribe con seis cifras. Lo que redondea hacia abajo se quedaría 1/64 de píxel corto.
  const alto = Number.parseFloat(getComputedStyle(dibujo).blockSize) + 0.01;
  dibujo.style.setProperty('min-block-size', `${alto}px`);
}

/**
 * Si aun así no cabe, tiene menos sitio, como en una página más baja, y lo que sobra se desliza. Cada dibujo saca su
 * medida de la que se le da: si la primera vez se pasa, a la siguiente se le quita lo que falta. El que va por renglones
 * enteros no encoge hasta que le falta uno, y mientras no encoja se le quita el doble cada vez.
 */
function sinPasarseDelAlto(dibujo: HTMLElement | undefined): void {
  const suyo = dibujo?.firstElementChild;
  if (dibujo === undefined || !(suyo instanceof Element)) return;
  const VECES = 8;
  let [antes, quita] = [0, 0];
  for (let vez = 0; vez < VECES; vez += 1) {
    const mide = Number.parseFloat(getComputedStyle(dibujo).blockSize);
    // Si no se ha guardado ninguno, no hay nada de lo que pasarse.
    const sobra = mide - Number.parseFloat(dibujo.style.minBlockSize);
    if (!(sobra > 0)) return;
    quita = mide === antes ? 2 * quita : sobra;
    antes = mide;
    const dado = dibujo.style.getPropertyValue('--alto-de-dibujo') || getComputedStyle(suyo).blockSize;
    // Un poco más de lo que sobra, porque el navegador mide de 1/64 en 1/64 de píxel.
    dibujo.style.setProperty('--alto-de-dibujo', `${Number.parseFloat(dado) - quita - 0.02}px`);
  }
}

function soltarElAlto(dibujo: HTMLElement | undefined): void {
  dibujo?.style.removeProperty('min-block-size');
  dibujo?.style.removeProperty('--alto-de-dibujo');
}

interface PropsDeAviso {
  /** Justo antes de que React cambie la página, y justo después. */
  readonly alIrACambiar: () => void;
  readonly alCambiar: () => void;
  readonly children: ReactNode;
}

/** Avisa a cada lado de un cambio de React. Es de clase porque los ganchos solo avisan después. */
class Aviso extends Component<PropsDeAviso> {
  override getSnapshotBeforeUpdate(): null {
    this.props.alIrACambiar();
    return null;
  }

  override componentDidUpdate(): void {
    this.props.alCambiar();
  }

  override render(): ReactNode {
    return this.props.children;
  }
}

/** Lo que hace con el dibujo el dedo que arrastra la línea de tiempo. */
export interface Arrastre {
  readonly mover: (posicion: number) => void;
  readonly soltar: () => void;
}

interface Props<Configuracion, Estado, Accion, Suceso> {
  readonly dibujo: Dibujo<Configuracion, Estado, Accion, Suceso>;
  readonly examinador: Examinador<Estado>;
  readonly reproduccion: Reproduccion<Configuracion, Estado, Accion, Suceso>;
  readonly cerrada: boolean;
  readonly atencion: Atencion;
  readonly gestos: GestosDeLienzo;
  readonly alActuar: (cual: number, accion: Accion) => void;
  readonly alIr: (cual: number, paso: number) => void;
  readonly ref: Ref<Arrastre>;
  readonly alMover: (posicion: number) => void;
}

export function Lienzos<Configuracion, Estado, Accion, Suceso>({
  dibujo,
  examinador,
  reproduccion,
  cerrada,
  atencion,
  gestos,
  alActuar,
  alIr,
  ref,
  alMover,
}: Props<Configuracion, Estado, Accion, Suceso>) {
  const { marca, marcas, pistas, escena } = reproduccion;
  /** La marca dibujada, que mientras algo se mueve va por detrás o por delante de la elegida. */
  const [pintada, pintar] = useState(marca);
  /** Con qué paso se escribió cada dibujo. Desde ahí lo lleva la película, sin pasar por React. */
  const [alPrincipio] = useState(() => marcas[marca] ?? []);
  const visible = Math.min(pintada, marcas.length - 1);
  const vistas = instantes({ ...reproduccion, marca: visible });
  const rotulos = escena.comparar?.rotulos;
  const { Vista, viajes } = dibujo;

  const pelicula = useRef<Pelicula | null>(null);
  const arrastrando = useRef(false);
  const historias = useRef<HTMLDivElement>(null);
  const lienzos = useRef<(Lienzo | null)[]>([]);
  /** Lo último que se ha dibujado, para la película, que vive fuera de React. */
  const actual = useRef({ reproduccion, alMover, viajes });

  useEfectoDeDibujo(() => {
    const nueva = new Pelicula(
      {
        pintar: (hasta) => {
          flushSync(() => {
            pintar(hasta);
          });
        },
        lienzos: () => lienzos.current.filter((lienzo) => lienzo !== null),
        alMover: (posicion) => {
          const { marcas: suyas } = actual.current.reproduccion;
          lienzos.current.forEach((lienzo, cual) => {
            // Entre dos marcas puede avanzar una historia y la otra esperar.
            const antes = suyas[Math.floor(posicion)]?.[cual] ?? 0;
            const despues = suyas[Math.ceil(posicion)]?.[cual] ?? antes;
            const paso = antes + (despues - antes) * (posicion % 1);
            lienzo?.dibujo.style.setProperty('--paso', String(paso));
          });
          actual.current.alMover(posicion);
        },
        viajes: (hasta, cual) => {
          const { reproduccion: ahora } = actual.current;
          const instante = instantes({ ...ahora, marca: hasta })[cual];
          const seMueve = ahora.marcas[hasta]?.[cual] !== ahora.marcas[hasta - 1]?.[cual];
          if (!seMueve || instante === undefined || instante.anterior === null) return [];
          const { sucesos, anterior, estado } = instante;
          return actual.current.viajes?.({ sucesos, anterior, estado }) ?? [];
        },
      },
      actual.current.reproduccion.marca,
    );
    pelicula.current = nueva;
    return () => {
      nueva.parar();
      pelicula.current = null;
    };
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      mover: (posicion) => {
        arrastrando.current = true;
        pelicula.current?.arrastrar(posicion);
      },
      soltar: () => {
        arrastrando.current = false;
        pelicula.current?.irA(actual.current.reproduccion.marca);
      },
    }),
    [],
  );

  // Al cambiar el ancho de la página, lo guardado ya no vale: el dibujo mide otra cosa.
  useEfectoDeDibujo(() => {
    const suyas = historias.current;
    if (suyas === null) return undefined;
    let ancho = suyas.clientWidth;
    const observador = new ResizeObserver(() => {
      if (suyas.clientWidth === ancho) return;
      ancho = suyas.clientWidth;
      for (const lienzo of lienzos.current) {
        soltarElAlto(lienzo?.dibujo);
        // Con su historia empezada se guarda el que tenga ahora, para que siga sin moverse nada.
        if (esDelLector(actual.current.reproduccion)) guardarElAlto(lienzo?.dibujo);
      }
    });
    observador.observe(suyas);
    return () => {
      observador.disconnect();
    };
  }, []);

  const alCambiar = (): void => {
    const antes = actual.current.reproduccion;
    actual.current = { reproduccion, alMover, viajes };
    if (esDelLector(reproduccion)) for (const lienzo of lienzos.current) sinPasarseDelAlto(lienzo?.dibujo);
    // Si lo dibujado sigue siendo parte de la historia, se llega a la marca nueva sin cortes.
    const continua =
      antes.escena === escena &&
      antes.pistas.every((pista, cual) => {
        const suya = pistas[cual];
        const [paso, elMismo] = [antes.marcas[pintada]?.[cual], marcas[pintada]?.[cual]];
        return (
          suya !== undefined &&
          paso !== undefined &&
          paso === elMismo &&
          estadoEn(pista, paso) === estadoEn(suya, paso)
        );
      });
    if (!continua) {
      pelicula.current?.cortar(marca);
      pintar(marca);
      return;
    }
    pelicula.current?.retomar();
    if (!arrastrando.current) pelicula.current?.irA(marca);
  };

  return (
    <Aviso
      alIrACambiar={() => {
        pelicula.current?.soltar();
        // Justo antes de que empiece la historia del lector, y al volver a la del libro.
        const deElla = esDelLector(reproduccion);
        if (deElla === esDelLector(actual.current.reproduccion)) return;
        for (const lienzo of lienzos.current) (deElla ? guardarElAlto : soltarElAlto)(lienzo?.dibujo);
      }}
      alCambiar={alCambiar}
    >
      <div
        ref={historias}
        className="banco__historias"
        data-dos={pistas.length > 1 ? '' : undefined}
        style={rotulos === undefined ? undefined : sitioDelRotulo(rotulos)}
      >
        {vistas.map((instante, cual) => {
          const { pieza, relacion } = repartir(examinador, instante, atencion, 'pantalla');
          const rotulo = rotulos?.[cual];
          return (
            <div key={cual} className="banco__historia">
              {rotulo !== undefined && (
                <p className="banco__rotulo">
                  <Marcado texto={rotulo} />
                </p>
              )}
              <div
                className="banco__dibujo"
                role="group"
                tabIndex={0}
                aria-label={`Dibujo${rotulo === undefined ? '' : ` de «${sinMarcas(rotulo)}»`}. Con las flechas se va a la pieza de al lado; con Av Pág y Re Pág se recorren todas.`}
                data-cerrado={cerrada ? '' : undefined}
                style={enElPaso(alPrincipio[cual] ?? 0)}
                ref={(elemento) => {
                  const encima = elemento?.lastElementChild;
                  lienzos.current[cual] =
                    elemento !== null && encima instanceof HTMLElement ? { dibujo: elemento, encima } : null;
                }}
                onClick={(evento) => {
                  gestos.alTocar(cual, evento);
                }}
                onPointerOver={gestos.alPasar}
                onPointerLeave={gestos.alSalir}
                onKeyDown={gestos.alTeclear}
              >
                <Vista
                  estado={instante.estado}
                  configuracion={instante.configuracion}
                  sucesos={instante.sucesos}
                  anterior={instante.anterior}
                  escena={escena.id}
                  paso={instante.paso}
                  pasos={instante.pasos}
                  medio="pantalla"
                  pieza={pieza}
                  relacion={relacion}
                  actuar={
                    cerrada
                      ? null
                      : (accion) => {
                          alActuar(cual, accion);
                        }
                  }
                  irA={
                    cerrada
                      ? null
                      : (paso) => {
                          alIr(cual, paso);
                        }
                  }
                />
                <div className="banco__encima" aria-hidden="true" />
              </div>
            </div>
          );
        })}
      </div>
    </Aviso>
  );
}
