/**
 * La tabla entera, cortada en bloques, y los pocos que caben cerca. Una casilla llena costó un viaje y una con la
 * raya de abajo salió gratis: al acabar, la tabla es el mapa de lo que ha costado recorrerla.
 */
import type { CSSProperties } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { mesaDeLaMemoriaExterna } from '#dominio/instrumentos/ins-memoria-externa/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-memoria-externa/motor.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { acciones, ajustables, ajustes } from './ajustes.ts';
import { conNumeros, huecosDe, tablaDe } from './geometria.ts';
import type { Hueco } from './geometria.ts';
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
}: Pick<Props, 'estado'> & { readonly id: IdPieza; readonly nombre: string }) {
  return (
    <p className="externa-titulo">
      <b>{nombre}</b> <span data-valor>{valorDe(estado, id)}</span>
    </p>
  );
}

function Tabla({ estado, pieza }: DeEstado) {
  const escritos = conNumeros(estado.configuracion);
  return (
    <div className="externa-lejos" {...pieza('lejos')}>
      <Titulo estado={estado} id="lejos" nombre="La memoria lejana" />
      <div className="externa-tabla" data-escritos={puesto(escritos)}>
        {tablaDe(estado).map(({ id, cerca, casillas }) => (
          <div key={id} className="externa-bloque" data-cerca={puesto(cerca)} {...pieza(id)}>
            {casillas.map(({ id: suya, dato, coste, ahora }) => (
              <span
                key={dato}
                className="externa-dato"
                data-coste={coste ?? undefined}
                data-ahora={puesto(ahora)}
                {...pieza(suya)}
              >
                {escritos ? dato : null}
              </span>
            ))}
          </div>
        ))}
      </div>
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
      <Titulo estado={estado} id="cerca" nombre="La de cerca" />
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
      <p>
        <b data-valor>{valorDe(estado, 'cuenta')}</b> <span>{gratis} gratis</span>
      </p>
      <span className="externa-barra" aria-hidden />
    </div>
  );
}

function Vista({ estado, pieza, relacion, medio }: Props) {
  const { filas, columnas, porBloque } = estado.configuracion;
  return (
    <div
      className="externa"
      data-medio={medio}
      data-grande={puesto(!conNumeros(estado.configuracion))}
      style={medidas({ '--filas': filas, '--columnas': columnas, '--por-bloque': porBloque })}
    >
      <Tabla estado={estado} pieza={pieza} />
      <div className="externa-lado">
        <Cerca estado={estado} pieza={pieza} relacion={relacion} />
        <Cuenta estado={estado} pieza={pieza} />
      </div>
    </div>
  );
}

export default registrarVista(mesaDeLaMemoriaExterna, { Vista, viajes, ajustes, ajustables, acciones });
