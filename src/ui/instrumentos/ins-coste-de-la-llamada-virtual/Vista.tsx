/**
 * Arriba, la lista: cada ficha es un objeto, y la trama dice de qué clase es, así que los turnos y los montones se ven de un
 * vistazo. Debajo está lo que recuerda el procesador. Abajo, las cuatro funciones. Una bandera señala la que cree que toca, y
 * si se equivoca, lo que había empezado se tacha.
 */
import type { MouseEvent } from 'react';
import { claveDe, CLASES, TODAS } from '#dominio/instrumentos/ins-coste-de-la-llamada-virtual/apostar.ts';
import type { Clase } from '#dominio/instrumentos/ins-coste-de-la-llamada-virtual/apostar.ts';
import {
  apuestaDe,
  fallosDe,
  idDeFuncion,
  idDeObjeto,
  llamadaVirtual,
} from '#dominio/instrumentos/ins-coste-de-la-llamada-virtual/instrumento.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import type { Medidas } from '../formas/comun.ts';
import { ajustes } from './ajustes.ts';

type Props = PropsDeVista<typeof llamadaVirtual>;
const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

/** Lo que devuelve su función, sobre la trama de su clase. */
const Trama = ({ clase }: { readonly clase: Clase }) => (
  <code className="virtual-trama" data-clase={clase}>
    <b>{CLASES[clase].hace}</b>
  </code>
);

/** En la lista del lector, al tocar un objeto que aún no se ha llamado pasa a ser de la clase siguiente. */
function LaLista({ estado, escena, pieza, actuar }: Pick<Props, 'estado' | 'escena' | 'pieza' | 'actuar'>) {
  const { fila, llamadas } = estado;
  const cambiar = escena === 'libre' ? actuar : null;
  return (
    <div className="virtual-lista" {...pieza('lista')}>
      {fila.map((clase, lugar) => {
        const llamada = llamadas[lugar];
        return (
          <span
            key={lugar}
            className="virtual-objeto"
            data-actual={si(lugar === llamadas.length - 1)}
            data-ha-ido={llamada === undefined ? undefined : llamada.acierta ? 'bien' : 'mal'}
            {...pieza(idDeObjeto(lugar))}
            onClick={
              cambiar === null || llamada !== undefined
                ? undefined
                : (evento: MouseEvent) => {
                    evento.preventDefault();
                    cambiar({ tipo: 'cambiar', lugar });
                  }
            }
          >
            <Trama clase={clase} />
            <i aria-hidden>{llamada === undefined ? '' : llamada.acierta ? '✓' : '✗'}</i>
          </span>
        );
      })}
    </div>
  );
}

/** Una casilla por cada pareja de saltos: en las filas, el de hace dos, y en las columnas, el último. */
function Parejas({ estado }: Pick<Props, 'estado'>) {
  const { recuerdo, llamadas, fila } = estado;
  const ahora =
    llamadas.length < fila.length && recuerdo.ultimos.length === 2 ? claveDe(recuerdo.ultimos) : null;
  return (
    <span className="virtual-parejas">
      <span className="virtual-esquina" />
      {TODAS.map((clase) => (
        <span key={clase} className="virtual-cabecera">
          <Trama clase={clase} />
        </span>
      ))}
      {TODAS.flatMap((una) => [
        <span key={una} className="virtual-cabecera">
          <Trama clase={una} />
        </span>,
        ...TODAS.map((otra) => {
          const clave = claveDe([una, otra]);
          const despues = recuerdo.trasCada[clave];
          return (
            <span key={clave} data-ahora={si(clave === ahora)}>
              {despues !== undefined && <Trama clase={despues} />}
            </span>
          );
        }),
      ])}
    </span>
  );
}

function LoQueRecuerda({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const ultima = estado.recuerdo.ultimos.at(-1);
  return (
    <div className="virtual-recuerdo" {...pieza('recuerdo')}>
      <small>{estado.apuesta === 'por-historia' ? 'Después de cada pareja' : 'El último salto'}</small>
      {estado.apuesta === 'por-historia' ? (
        <Parejas estado={estado} />
      ) : (
        <span className="virtual-ultima">{ultima !== undefined && <Trama clase={ultima} />}</span>
      )}
    </div>
  );
}

/** En qué columna va cada cosa de la fila de funciones. */
const enLaColumna = (columna: number | string): Medidas => ({ '--columna': columna });

function LasFunciones({ estado, sucesos, pieza }: Pick<Props, 'estado' | 'sucesos' | 'pieza'>) {
  const apuesta = apuestaDe(estado);
  const [ahora] = sucesos;
  const llamada = ahora?.tipo === 'llamada' ? ahora : null;
  return (
    <div className="virtual-funciones">
      <span
        className="virtual-bandera"
        data-clavada={si(apuesta !== null)}
        style={enLaColumna(apuesta === null ? '1 / -1' : apuesta + 1)}
        {...pieza('apuesta')}
      >
        {apuesta === null ? (
          'no apuesta'
        ) : (
          <>
            apuesta <i>por {CLASES[apuesta].nombre}</i>
          </>
        )}
      </span>
      {TODAS.map((clase) => (
        <span
          key={clase}
          className="virtual-funcion"
          data-marca={llamada?.clase === clase ? 'activa' : undefined}
          data-tirada={si(llamada !== null && !llamada.acierta && llamada.apostaba === clase)}
          style={enLaColumna(clase + 1)}
          {...pieza(idDeFuncion(clase))}
        >
          <small>{CLASES[clase].nombre}</small>
          <Trama clase={clase} />
        </span>
      ))}
    </div>
  );
}

const Vista = ({ estado, sucesos, escena, paso, pieza, actuar }: Props) => (
  <Dibujo paso={paso} mira="[data-actual]">
    <LaLista estado={estado} escena={escena} pieza={pieza} actuar={actuar} />
    <div className="virtual-procesador" data-guarda-sitio={si(escena === 'libre')}>
      <LoQueRecuerda estado={estado} pieza={pieza} />
      <p className="virtual-fallos" {...pieza('fallos')}>
        <small>Fallos</small>
        <b data-valor>
          {fallosDe(estado)} de {estado.llamadas.length}
        </b>
      </p>
    </div>
    <LasFunciones estado={estado} sucesos={sucesos} pieza={pieza} />
  </Dibujo>
);

const ORDENES = ['juntas', 'por-turno', 'al-azar'] as const;
/** Solo los órdenes que cambian algo. */
const ordenar = (estado: Props['estado']) =>
  ORDENES.map((orden) => ({ tipo: 'ordenar', orden }) as const).filter((accion) =>
    llamadaVirtual.motor
      .reducir(estado, accion)
      .sucesos.some((suceso) => suceso.tipo === 'ordenado' && suceso.movidos.length > 0),
  );

export default registrarVista(llamadaVirtual, { Vista, ajustes, acciones: ordenar });
