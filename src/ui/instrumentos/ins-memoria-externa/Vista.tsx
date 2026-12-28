/**
 * La tabla entera, cortada en bloques, y los pocos que caben cerca. Una casilla llena costó un viaje y una con la
 * raya de abajo salió gratis: al acabar, la tabla es el mapa de lo que ha costado recorrerla.
 */
import { useRef } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { mesaDeLaMemoriaExterna } from '#dominio/instrumentos/ins-memoria-externa/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-memoria-externa/motor.ts';
import { useEfectoDeDibujo } from '#ui/laboratorio/Lienzos.tsx';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { acciones, ajustables, ajustes } from './ajustes.ts';
import { cabeEntera, huecosDe, tablaDe } from './geometria.ts';
import type { BloqueDibujado, Hueco } from './geometria.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeLaMemoriaExterna>;
type DeEstado = Pick<Props, 'estado' | 'pieza'>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

const medidas = (suyas: Medidas): Medidas => suyas;
const puesto = (si: boolean): '' | undefined => (si ? '' : undefined);

/** Lo que dice de una pieza su ficha: aquí no se vuelve a calcular nada. */
const valorDe = (estado: Estado, id: IdPieza): string =>
  mesaDeLaMemoriaExterna.motor.examinar(estado, id)?.valor ?? '';

function Titulo({
  estado,
  id,
  nombre,
}: Pick<Props, 'estado'> & { readonly id: IdPieza; readonly nombre: ReactNode }) {
  return (
    <p className="externa-titulo">
      <b>{nombre}</b> <span data-valor>{valorDe(estado, id)}</span>
    </p>
  );
}

type PropsDeTabla = Pick<Props, 'pieza'> & { readonly bloques: readonly BloqueDibujado[] };

/** Las casillas de un bloque, que es lo que se toca. Miden lo que hace falta para acertar con el dedo. */
function Bloque({
  bloque: { id, numero, cerca, casillas },
  conNumero,
  pieza,
}: Pick<Props, 'pieza'> & {
  readonly bloque: BloqueDibujado;
  readonly conNumero: boolean;
}) {
  return (
    <div className="externa-bloque" data-cerca={puesto(cerca)} {...pieza(id)}>
      {conNumero && <b>{numero}</b>}
      {casillas.map(({ id: suya, dato, coste, ahora }) => (
        <span
          key={dato}
          className="externa-dato"
          data-coste={coste ?? undefined}
          data-ahora={puesto(ahora)}
          {...pieza(suya)}
        >
          {dato}
        </span>
      ))}
    </div>
  );
}

/** La tabla entera en pequeño. Se mira y no se toca: para eso están los bloques de al lado. */
function Plano({ bloques }: Pick<PropsDeTabla, 'bloques'>) {
  return (
    <div className="externa-plano" aria-hidden>
      {bloques.flatMap(({ cerca, casillas }) =>
        casillas.map(({ dato, coste, ahora }, lugar) => (
          <i
            key={dato}
            data-coste={coste ?? undefined}
            data-ahora={puesto(ahora)}
            data-cerca={puesto(cerca)}
            data-acaba={puesto(lugar === casillas.length - 1)}
          />
        )),
      )}
    </div>
  );
}

/** Los bloques en fila, con el que se acaba de usar a la vista. Mueve su ventana, y la página no. */
function Bloques({ bloques, pieza }: PropsDeTabla) {
  const ventana = useRef<HTMLDivElement>(null);
  const ultimo = bloques.flatMap(({ casillas }) => casillas).find(({ ahora }) => ahora)?.dato;
  useEfectoDeDibujo(() => {
    const caja = ventana.current;
    const suyo = caja?.querySelector('[data-ahora]')?.parentElement;
    if (caja === null || suyo === null || suyo === undefined) return;
    const [marco, bloque] = [caja.getBoundingClientRect(), suyo.getBoundingClientRect()];
    caja.scrollTop += Math.min(0, bloque.top - marco.top) + Math.max(0, bloque.bottom - marco.bottom);
  }, [ultimo]);
  return (
    <div className="externa-bloques banco__desliza" ref={ventana}>
      {bloques.map((bloque) => (
        <Bloque key={bloque.id} bloque={bloque} conNumero pieza={pieza} />
      ))}
    </div>
  );
}

function Lejos({ estado, pieza }: DeEstado) {
  const bloques = tablaDe(estado);
  return (
    <div className="externa-lejos" {...pieza('lejos')}>
      <Titulo estado={estado} id="lejos" nombre="La memoria lejana" />
      {cabeEntera(estado.configuracion) ? (
        <div className="externa-tabla">
          {bloques.map((bloque) => (
            <Bloque key={bloque.id} bloque={bloque} conNumero={false} pieza={pieza} />
          ))}
        </div>
      ) : (
        <div className="externa-lupa">
          <Plano bloques={bloques} />
          <Bloques bloques={bloques} pieza={pieza} />
        </div>
      )}
    </div>
  );
}

function HuecoDibujado({
  hueco: { bloque, siguienteEnIrse, leido },
  porBloque,
  pieza,
  relacion,
}: Pick<Props, 'pieza' | 'relacion'> & { readonly hueco: Hueco; readonly porBloque: number }) {
  if (bloque === null) return <span className="externa-hueco" />;
  return (
    <span
      className="externa-hueco"
      data-irse={puesto(siguienteEnIrse)}
      data-lleno
      {...pieza(`cerca/${bloque}`)}
    >
      <b>{bloque}</b>
      <span className="externa-copia" {...relacion(`cerca/${bloque}`, `lejos/${bloque}`)}>
        {Array.from({ length: porBloque }, (_, dato) => (
          <i key={dato} data-leido={puesto(dato === leido)} />
        ))}
      </span>
    </span>
  );
}

function Cerca({ estado, pieza, relacion }: DeEstado & Pick<Props, 'relacion'>) {
  return (
    <div className="externa-cerca" {...pieza('cerca')}>
      <Titulo
        estado={estado}
        id="cerca"
        nombre={
          <>
            <i className="externa-la">La de </i>cerca
          </>
        }
      />
      <div className="externa-huecos banco__desliza">
        {huecosDe(estado).map((hueco, lugar) => (
          <HuecoDibujado
            key={hueco.bloque ?? `libre-${lugar}`}
            hueco={hueco}
            porBloque={estado.configuracion.porBloque}
            pieza={pieza}
            relacion={relacion}
          />
        ))}
      </div>
      <p className="externa-clave">
        <span data-signo="irse">el que se olvidará</span>
      </p>
    </div>
  );
}

function Cuenta({ estado, pieza }: DeEstado) {
  const { viajes: hechos, gratis, orden } = estado;
  return (
    <div
      className="externa-cuenta"
      style={medidas({ '--viajes': hechos / orden.length, '--gratis': gratis / orden.length })}
      {...pieza('cuenta')}
    >
      <b data-valor>{valorDe(estado, 'cuenta')}</b>
      <span className="externa-barra" aria-hidden />
      <span>{gratis} gratis</span>
    </div>
  );
}

function Vista({ estado, pieza, relacion, medio }: Props) {
  const { filas, columnas, porBloque } = estado.configuracion;
  return (
    <div
      className="externa"
      data-medio={medio}
      data-grande={puesto(!cabeEntera(estado.configuracion))}
      style={medidas({ '--filas': filas, '--columnas': columnas, '--por-bloque': porBloque })}
    >
      <Lejos estado={estado} pieza={pieza} />
      <div className="externa-lado">
        <Cerca estado={estado} pieza={pieza} relacion={relacion} />
        <Cuenta estado={estado} pieza={pieza} />
      </div>
    </div>
  );
}

export default registrarVista(mesaDeLaMemoriaExterna, { Vista, viajes, ajustes, ajustables, acciones });
