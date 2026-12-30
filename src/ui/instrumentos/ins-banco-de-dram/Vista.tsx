/**
 * La cola del controlador, el banco y lo que recibe el procesador. Una fila abierta está vacía en su sitio y entera
 * en el búfer, unida a él por un cable: por eso no caben dos. Cada línea recibida es una barra con lo que ha tardado,
 * partida en lo que se ha ido en cada cosa.
 */
import { Fragment as Fragmento } from 'react';
import type { CSSProperties } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { mesaDelBanco } from '#dominio/instrumentos/ins-banco-de-dram/instrumento.ts';
import { comoSeLee, miles } from '#dominio/instrumentos/ins-banco-de-dram/textos.ts';
import type { Estado } from '#dominio/instrumentos/ins-banco-de-dram/tipos.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { acciones, altoDe, bloquesDe, repasoDe, tramosDe } from './geometria.ts';
import type { Bloque, FilaDibujada, Tramo } from './geometria.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDelBanco>;
type DeEstado = Pick<Props, 'estado' | 'pieza'>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

const medidas = (suyas: Medidas): Medidas => suyas;
const puesto = (si: boolean): '' | undefined => (si ? '' : undefined);

/** Lo que dice de una pieza su ficha: aquí no se vuelve a calcular nada. */
const valorDe = (estado: Estado, id: IdPieza): string => mesaDelBanco.motor.examinar(estado, id)?.valor ?? '';

function Titulo({
  estado,
  id,
  nombre,
}: Pick<Props, 'estado'> & { readonly id: IdPieza; readonly nombre: string }) {
  return (
    <p className="dram-titulo">
      <b>{nombre}</b> <span data-valor>{valorDe(estado, id)}</span>
    </p>
  );
}

// — La cola ———————————————————————————————————————————————————————————————————————————————————————

/** Las peticiones que esperan, por la fila que quieren. Al tocar una, pasa a ser la primera; en papel no se toca. */
function Cola({ estado, pieza, actuar, medio }: DeEstado & Pick<Props, 'actuar' | 'medio'>) {
  return (
    <div className="dram-cola" {...pieza('controlador')}>
      <Titulo estado={estado} id="controlador" nombre="Controlador" />
      <div className="dram-fichas banco__desliza">
        {estado.pendientes.map(({ numero, fila }, lugar) => {
          const ficha = {
            className: 'dram-ficha',
            'data-primera': puesto(lugar === 0),
            'data-en-marcha': puesto(lugar === 0 && estado.encargo !== null),
            ...pieza(`peticion-${numero}`),
          };
          if (medio === 'papel') {
            return (
              <span key={numero} {...ficha}>
                {miles(fila)}
              </span>
            );
          }
          return (
            <button
              key={numero}
              type="button"
              {...ficha}
              onClick={() => {
                if (lugar > 0) actuar?.({ tipo: 'adelantar', peticion: numero });
              }}
            >
              {miles(fila)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// — El banco ——————————————————————————————————————————————————————————————————————————————————————

const CELDAS = 16;
/** La celda que pierde su bit se dibuja siempre en el mismo sitio: el motor sabe la fila, y no cuál es. */
const LA_ROTA = 10;

function Celdas({ rota = false }: { readonly rota?: boolean }) {
  return (
    <span className="dram-celdas" aria-hidden>
      {Array.from({ length: CELDAS }, (_, celda) => (
        <i key={celda} data-rota={puesto(rota && celda === LA_ROTA)} />
      ))}
    </span>
  );
}

function Fila({
  fila: suya,
  linea,
  estado,
  pieza,
}: DeEstado & { readonly fila: FilaDibujada; readonly linea: number }) {
  const { id, fila, abierta, golpea, golpes, rota } = suya;
  return (
    <div
      className="dram-fila"
      data-abierta={puesto(abierta)}
      data-golpea={puesto(golpea)}
      data-rota={puesto(rota)}
      style={medidas({ gridRow: linea, '--golpes': golpes ?? 0 })}
      {...pieza(id)}
    >
      <b>{miles(fila)}</b>
      <Celdas rota={rota} />
      <span data-valor>{valorDe(estado, id)}</span>
      {golpes !== null && <span className="dram-golpes" aria-hidden />}
    </div>
  );
}

/** Unas filas y su búfer. Los renglones de la rejilla son cortes y filas; el último, el búfer. */
function BloqueDibujado({
  bloque: { bufer, llena, filas, corte },
  estado,
  pieza,
  relacion,
}: DeEstado & Pick<Props, 'relacion'> & { readonly bloque: Bloque }) {
  const lineas = filas.map(
    (_, lugar) => 1 + filas.slice(0, lugar + 1).filter((una) => una.corte).length + lugar,
  );
  const ultima = (lineas.at(-1) ?? 0) + (corte ? 2 : 1);
  return (
    <div className="dram-bloque">
      {filas.map((fila, lugar) => {
        const linea = lineas[lugar] ?? 0;
        return (
          <Fragmento key={fila.id}>
            {fila.corte && <span className="dram-corte" style={medidas({ gridRow: linea - 1 })} />}
            <Fila fila={fila} linea={linea} estado={estado} pieza={pieza} />
            {fila.abierta && (
              <span
                className="dram-cable"
                style={medidas({ gridRow: `${linea} / ${ultima + 1}` })}
                {...relacion(fila.id, bufer)}
              />
            )}
          </Fragmento>
        );
      })}
      {corte && <span className="dram-corte" style={medidas({ gridRow: ultima - 1 })} />}
      <div
        className="dram-bufer"
        data-llena={puesto(llena)}
        style={medidas({ gridRow: ultima })}
        {...pieza(bufer)}
      >
        <b>búfer</b>
        <Celdas />
        <span data-valor>{valorDe(estado, bufer)}</span>
      </div>
    </div>
  );
}

function Repaso({ estado }: Pick<Props, 'estado'>) {
  const repaso = repasoDe(estado);
  return repaso === null ? null : (
    <p className="dram-repaso" style={medidas({ '--pasado': repaso.pasado })}>
      <span>
        {estado.repasos} {estado.repasos === 1 ? 'repaso' : 'repasos'}
      </span>
      <span className="dram-reloj" aria-hidden />
      <span>el próximo, en {comoSeLee(repaso.falta)}</span>
    </p>
  );
}

function Banco({ estado, pieza, relacion }: DeEstado & Pick<Props, 'relacion'>) {
  return (
    <div className="dram-banco" {...pieza('banco')}>
      <Titulo estado={estado} id="banco" nombre="El banco" />
      <div className="dram-bloques banco__desliza">
        {bloquesDe(estado).map((bloque) => (
          <BloqueDibujado
            key={bloque.bufer}
            bloque={bloque}
            estado={estado}
            pieza={pieza}
            relacion={relacion}
          />
        ))}
      </div>
      <Repaso estado={estado} />
    </div>
  );
}

// — Lo recibido ———————————————————————————————————————————————————————————————————————————————————

const TRAMOS: readonly Tramo['que'][] = ['espera', 'cierra', 'abre', 'lee'];

/** Si no caben todas se ve la última que ha llegado, y para eso el navegador las quiere al revés. En papel caben. */
function Recibidas({ estado, pieza, medio }: DeEstado & Pick<Props, 'medio'>) {
  const suyas = medio === 'papel' ? estado.atendidas : estado.atendidas.toReversed();
  return (
    <div className="dram-recibidas" {...pieza('procesador')}>
      <Titulo estado={estado} id="procesador" nombre="El procesador" />
      <p className="dram-clave">
        {TRAMOS.map((que) => (
          <span key={que}>
            <i data-que={que} aria-hidden /> {que}
          </span>
        ))}
      </p>
      <div className="dram-barras banco__desliza">
        {suyas.map((atendida) => (
          <span key={atendida.numero} className="dram-recibida" {...pieza(`peticion-${atendida.numero}`)}>
            <span data-valor>{atendida.tardo}</span>
            <span className="dram-barra" style={medidas({ '--alto': altoDe(estado, atendida) })} aria-hidden>
              {tramosDe(estado, atendida).map(({ que, ns }) => (
                <i key={que} data-que={que} style={medidas({ '--ns': ns })} />
              ))}
            </span>
            <b>{miles(atendida.fila)}</b>
          </span>
        ))}
      </div>
    </div>
  );
}

// — La lámina —————————————————————————————————————————————————————————————————————————————————————

function Vista({ estado, configuracion, pieza, relacion, actuar, medio }: Props) {
  const conCola = configuracion.cola.length > 0;
  return (
    <div className="dram" data-medio={medio} data-golpeo={puesto(!conCola)}>
      <Cola estado={estado} pieza={pieza} actuar={actuar} medio={medio} />
      <Banco estado={estado} pieza={pieza} relacion={relacion} />
      <Recibidas estado={estado} pieza={pieza} medio={medio} />
    </div>
  );
}

export default registrarVista(mesaDelBanco, { Vista, viajes, acciones });
