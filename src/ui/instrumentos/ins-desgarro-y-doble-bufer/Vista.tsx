/**
 * A la izquierda, el monitor, con la marca de la lectura bajando por su borde. A la derecha, la memoria de la
 * tarjeta, línea por línea. Lo que se lee cruza de un lado a otro y se queda en el cristal hasta la vuelta siguiente.
 */
import type { CSSProperties } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { mesaDelHaz } from '#dominio/instrumentos/ins-desgarro-y-doble-bufer/instrumento.ts';
import type { Accion } from '#dominio/instrumentos/ins-desgarro-y-doble-bufer/motor.ts';
import {
  ALTO,
  ANCHO,
  FIGURA,
  MANERAS,
  columnaDe,
  esDeLaFigura,
  usaPaginas,
} from '#dominio/instrumentos/ins-desgarro-y-doble-bufer/pantalla.ts';
import type { Manera } from '#dominio/instrumentos/ins-desgarro-y-doble-bufer/pantalla.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { enElMonitor, enLaPagina, filaDelHaz, recienEscritas, trozoDe, viajes } from './geometria.ts';
import type { Renglon } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDelHaz>;
type DeEstado = Pick<Props, 'estado' | 'pieza'>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

const medidas = (suyas: Medidas): Medidas => suyas;

const valorDe = (estado: Props['estado'], id: IdPieza): string =>
  mesaDelHaz.motor.examinar(estado, id)?.valor ?? '';

const si = (condicion: boolean): '' | undefined => (condicion ? '' : undefined);

/** Lo que cae en una línea de la cometa. Con todas en su sitio encajan, y si una va corrida se nota. */
function Trozo({ linea, columna }: { readonly linea: number; readonly columna: number }) {
  const { arriba, abajo } = trozoDe(linea);
  return (
    <i
      style={medidas({
        '--desde': columna / ANCHO,
        '--mide': FIGURA.ancho / ANCHO,
        '--arriba': arriba,
        '--abajo': abajo,
      })}
      aria-hidden
    />
  );
}

function Linea({
  renglon: { linea, figura, vieja, corte },
  id,
  nueva,
  pieza,
}: Pick<Props, 'pieza'> & {
  readonly renglon: Renglon;
  readonly id: IdPieza;
  readonly nueva: boolean;
}) {
  return (
    <div
      className="haz-linea"
      data-vieja={si(vieja)}
      data-corte={si(corte)}
      data-nueva={si(nueva)}
      style={medidas({ '--linea': linea })}
      {...pieza(id)}
    >
      {figura !== null && <Trozo linea={linea} columna={figura} />}
    </div>
  );
}

function Monitor({ estado, pieza }: DeEstado) {
  const { fila, vuelve } = filaDelHaz(estado);
  return (
    <div className="haz-hoja haz-monitor" {...pieza('pantalla')}>
      <p>Monitor</p>
      <div className="haz-lineas">
        {enElMonitor(estado).map((renglon) => (
          <Linea
            key={renglon.linea}
            renglon={renglon}
            id={`pantalla/linea-${renglon.linea}`}
            nueva={false}
            pieza={pieza}
          />
        ))}
      </div>
      <span
        className="haz-marca"
        data-vuelve={si(vuelve)}
        style={medidas({ '--linea': fila })}
        {...pieza('haz')}
      />
    </div>
  );
}

function Pagina({
  cual,
  estado,
  pieza,
  sucesos,
  anterior,
}: DeEstado & Pick<Props, 'sucesos' | 'anterior'> & { readonly cual: 0 | 1 }) {
  const escritas = recienEscritas(sucesos, anterior);
  const seVe = estado.seVe === cual;
  return (
    <div className="haz-hoja haz-pagina" data-se-ve={si(seVe)} {...pieza(`pagina-${cual}`)}>
      <p>{usaPaginas(estado.manera) ? `Página ${cual}` : 'Memoria'}</p>
      <div className="haz-lineas">
        {enLaPagina(estado, cual).map((renglon) => (
          <Linea
            key={renglon.linea}
            renglon={renglon}
            id={`pagina-${cual}/linea-${renglon.linea}`}
            nueva={
              escritas?.pagina === cual &&
              renglon.linea >= escritas.primera &&
              renglon.linea <= escritas.ultima
            }
            pieza={pieza}
          />
        ))}
      </div>
    </div>
  );
}

/** La imagen entera, preparada donde nadie la lee. Es una sola pieza: lo que se copia sale en la tarjeta. */
function Ram({ estado, pieza }: DeEstado) {
  const columna = columnaDe(estado.tarea === 'escribe' ? estado.prepara : estado.prepara - 1);
  return (
    <div className="haz-hoja haz-ram" {...pieza('ram')}>
      <p>RAM</p>
      <div className="haz-lineas" aria-hidden>
        {Array.from({ length: ALTO }, (_, linea) => (
          <div key={linea} className="haz-linea">
            {esDeLaFigura(linea) && <Trozo linea={linea} columna={columna} />}
          </div>
        ))}
      </div>
    </div>
  );
}

function Cuenta({ id, rotulo, estado, pieza }: DeEstado & { readonly id: IdPieza; readonly rotulo: string }) {
  return (
    <p className="haz-cuenta" {...pieza(id)}>
      <span>{rotulo}</span> <b data-valor>{valorDe(estado, id)}</b>
    </p>
  );
}

function Vista({ estado, pieza, sucesos, anterior, medio }: Props) {
  const comun = { estado, pieza };
  const { manera, tarea } = estado;
  return (
    <div className="haz" data-medio={medio} data-hojas={manera === 'directo' ? 2 : 3}>
      <p className="haz-programa" data-tarea={tarea} {...pieza('programa')}>
        <span>Programa</span> <b data-valor>{valorDe(estado, 'programa')}</b>
      </p>
      <div className="haz-hojas">
        <Monitor {...comun} />
        <Pagina {...comun} cual={0} sucesos={sucesos} anterior={anterior} />
        {usaPaginas(manera) && <Pagina {...comun} cual={1} sucesos={sucesos} anterior={anterior} />}
        {manera === 'sucios' && <Ram {...comun} />}
      </div>
      <div className="haz-cuentas">
        <Cuenta {...comun} id="partidas" rotulo="Partidas" />
        <Cuenta {...comun} id="bytes" rotulo="Escrito" />
        <Cuenta {...comun} id="parado" rotulo="Esperando" />
      </div>
    </div>
  );
}

const TODAS: readonly Manera[] = ['directo', 'paginas-sin-esperar', 'paginas', 'sucios'];

export default registrarVista(mesaDelHaz, {
  Vista,
  viajes,
  altoFijo: true,
  acciones: (): readonly Accion[] => [{ tipo: 'imagen' }],
  ajustes: [
    {
      clase: 'elegir',
      id: 'manera',
      rotulo: 'Cómo dibuja',
      opciones: TODAS.map((valor) => ({ valor, rotulo: MANERAS[valor].titulo })),
      leer: ({ manera }) => manera,
      poner: (configuracion, valor) => ({
        ...configuracion,
        manera: TODAS.find((una) => una === valor) ?? configuracion.manera,
      }),
    },
    {
      clase: 'numero',
      id: 'rapidez',
      rotulo: 'Rapidez al escribir',
      minimo: 1,
      maximo: 6,
      escribir: (lineas) => (lineas === 1 ? '1 línea por turno' : `${lineas} líneas por turno`),
      leer: ({ rapidez }) => rapidez,
      poner: (configuracion, rapidez) => ({ ...configuracion, rapidez }),
    },
    {
      clase: 'numero',
      id: 'cuentas',
      rotulo: 'Cuentas del juego',
      ayuda: 'Lo que tarda antes de ponerse a dibujar cada imagen.',
      minimo: 0,
      maximo: 14,
      escribir: (turnos) => (turnos === 1 ? '1 turno' : `${turnos} turnos`),
      leer: ({ cuentas }) => cuentas,
      poner: (configuracion, cuentas) => ({ ...configuracion, cuentas }),
    },
  ],
});
