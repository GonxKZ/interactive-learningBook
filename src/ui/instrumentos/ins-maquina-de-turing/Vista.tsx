/**
 * La máquina de Turing, de papel. La cinta corre por la ranura de la cabeza, que está quieta en el centro, y
 * debajo está la tabla impresa. Para escribir en la cinta se coge una letra del cajetín y se deja en una casilla.
 */
import type { CSSProperties, KeyboardEvent } from 'react';
import { ajustarNumero, mesaDeTuring } from '#dominio/instrumentos/ins-maquina-de-turing/instrumento.ts';
import { BLANCO, mirar, SE_PARA } from '#dominio/instrumentos/ins-maquina-de-turing/maquina.ts';
import type { Ejecucion, Orden } from '#dominio/instrumentos/ins-maquina-de-turing/maquina.ts';
import {
  aLaVista,
  filaQueToca,
  idDeCasilla,
  idDeFila,
} from '#dominio/instrumentos/ins-maquina-de-turing/piezas.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { useAsomar, useCentrar } from '../comun/asomar.ts';
import { useLetras } from './letras.ts';

type Props = PropsDeVista<typeof mesaDeTuring>;
type Medidas<Nombre extends `--${string}`> = CSSProperties & Readonly<Record<Nombre, number>>;

/** Las casillas que hay: todas las que ha pisado la cabeza y unas cuantas en blanco a cada lado. */
function casillasDe(ejecucion: Ejecucion): readonly number[] {
  const [primera, ultima] = aLaVista(ejecucion);
  return Array.from({ length: ultima - primera + 1 }, (_, lugar) => primera + lugar);
}

/**
 * La cinta entera, que corre por debajo de la ventana. La cabeza va sobre su casilla, y la tira se desplaza para que
 * esté siempre en el centro: lo que se ve moverse es el papel. Con el dedo se puede correr hasta lo que ya se ha escrito.
 */
function Maquina({ estado, pieza, medio }: Pick<Props, 'estado' | 'pieza' | 'medio'>) {
  const { cinta, cabeza } = estado;
  const ventana = useCentrar<HTMLDivElement>('.turing__cabeza', cabeza);
  const casillas = casillasDe(estado);
  const rollo: Medidas<'--hay' | '--debajo'> = {
    '--hay': casillas.length,
    '--debajo': casillas.indexOf(cabeza),
  };
  const suya = <Cabeza estado={estado} pieza={pieza} />;
  return (
    <div className="turing__maquina banco__desliza" data-medio={medio} ref={ventana}>
      <div className="turing__rollo" style={rollo}>
        <div
          className="turing__cinta"
          data-auditoria="permite-tapado: en el centro de la cinta está la cabeza, y se toca ella antes"
          {...pieza('cinta')}
        >
          {casillas.map((casilla) => {
            const simbolo = mirar(cinta, casilla);
            return (
              <div
                key={casilla}
                className="turing__casilla"
                data-casilla={casilla}
                {...pieza(idDeCasilla(casilla))}
              >
                {/* Primero el número, como en el nombre de la casilla. El espacio los separa al leerlos. */}
                <span className="turing__numero" aria-hidden="true">
                  {casilla < 0 ? `−${-casilla}` : casilla}
                </span>{' '}
                <span className="turing__simbolo" data-valor>
                  {simbolo === BLANCO ? '\u00a0' : simbolo}
                </span>
                {/* En papel la cinta se parte en renglones, y la cabeza va en el de su casilla. */}
                {medio === 'papel' && casilla === cabeza && suya}
              </div>
            );
          })}
        </div>
        {medio === 'pantalla' && suya}
      </div>
    </div>
  );
}

function Cabeza({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const parada = estado.estado === SE_PARA;
  return (
    <div
      className="turing__cabeza"
      data-parada={estado.fin === null ? undefined : ''}
      data-auditoria="permite-solape: la cabeza va montada encima de la casilla que lee, y por su hueco se toca la casilla"
      {...pieza('cabeza')}
    >
      <span className="turing__estado" {...pieza('cabeza/estado')}>
        <span data-valor>{parada ? 'parada' : estado.estado}</span>
      </span>
    </div>
  );
}

/** La fila de la que habla el texto: la que se acaba de seguir y, antes del primer paso, la que toca. */
function filaQueSeCuenta(ejecucion: Ejecucion): number | null {
  const { fin, ultima } = ejecucion;
  if (fin?.tipo === 'se-para' && fin.porque === 'sin-fila') return null;
  return ultima ?? filaQueToca(ejecucion);
}

const enTabla = (simbolo: string): string => (simbolo === BLANCO ? 'nada' : simbolo);

/** Con más filas, la tabla se dobla en dos columnas donde el papel es ancho y bajo. */
const FILAS_SEGUIDAS = 6;

function Fila({
  orden,
  numero,
  seCuenta,
  mitad,
  pieza,
}: Pick<Props, 'pieza'> & {
  readonly orden: Orden;
  readonly numero: number;
  readonly seCuenta: boolean;
  /** Cuántas filas van en la primera columna si la tabla se dobla. */
  readonly mitad: number;
}) {
  const lugar: Medidas<'--fila'> = { '--fila': ((numero - 1) % mitad) + 2 };
  return (
    <div
      className="turing__fila"
      data-mitad={numero > mitad ? 'segunda' : 'primera'}
      data-se-cuenta={seCuenta ? '' : undefined}
      style={lugar}
    >
      <b className="turing__entera" {...pieza(idDeFila(numero))}>
        {orden.estado}
      </b>
      <span>{enTabla(orden.lee)}</span>
      <span data-igual={orden.escribe === orden.lee ? '' : undefined}>{enTabla(orden.escribe)}</span>
      <svg viewBox="0 0 24 12" aria-hidden="true" data-hacia={orden.mueve === 1 ? 'derecha' : 'izquierda'}>
        <path d="M2 6.3C8 5.6 14 6.4 21 6M16.4 2.2C18 4 19.6 5.2 21.4 6 19.4 7 17.8 8.2 16.8 10" />
      </svg>
      <b>{orden.sigue === SE_PARA ? 'se para' : orden.sigue}</b>
    </div>
  );
}

function Cabecera({ mitad }: { readonly mitad: 'primera' | 'segunda' }) {
  return (
    <div className="turing__cabecera" data-mitad={mitad} data-fijo aria-hidden="true">
      <span>estado</span>
      <span>lee</span>
      <span>escribe</span>
      <span>va a la</span>
      <span>pasa a</span>
    </div>
  );
}

function Tabla({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const contada = filaQueSeCuenta(estado);
  const lista = useAsomar<HTMLDivElement>('[data-se-cuenta]', contada);
  const { length } = estado.maquina.tabla;
  const doble = length > FILAS_SEGUIDAS;
  const mitad = doble ? Math.ceil(length / 2) : length;
  return (
    <div
      className="turing__tabla banco__desliza"
      ref={lista}
      data-doble={doble ? '' : undefined}
      {...pieza('tabla')}
    >
      <Cabecera mitad="primera" />
      {doble && <Cabecera mitad="segunda" />}
      {estado.maquina.tabla.map((orden, lugar) => (
        <Fila
          key={`${orden.estado} ${orden.lee}`}
          orden={orden}
          numero={lugar + 1}
          seCuenta={contada === lugar}
          mitad={mitad}
          pieza={pieza}
        />
      ))}
    </div>
  );
}

function Vista({ estado, pieza, actuar, medio }: Props) {
  const simbolos = [...new Set(estado.maquina.tabla.flatMap(({ lee, escribe }) => [lee, escribe]))]
    .filter((simbolo) => simbolo !== BLANCO)
    .toSorted();
  const mano = useLetras(actuar, estado.cabeza);
  /** Con el foco en una casilla se escribe tecleando. */
  const alTeclear = (evento: KeyboardEvent<HTMLDivElement>): void => {
    const { target, key, ctrlKey, altKey, metaKey } = evento;
    const casilla =
      target instanceof Element
        ? target.closest<HTMLElement>('[data-casilla]')?.dataset['casilla']
        : undefined;
    if (actuar === null || casilla === undefined || ctrlKey || altKey || metaKey) return;
    const simbolo = key === 'Backspace' || key === 'Delete' ? BLANCO : key;
    if (simbolo !== BLANCO && !simbolos.includes(simbolo)) return;
    actuar({ tipo: 'escribir', casilla: Number(casilla), simbolo });
    evento.preventDefault();
    evento.stopPropagation();
  };
  return (
    <div className="turing banco__desliza" onKeyDown={alTeclear} {...mano}>
      <Maquina estado={estado} pieza={pieza} medio={medio} />
      {actuar !== null && (
        <div className="turing__cajetin">
          {simbolos.map((simbolo) => (
            <span key={simbolo} className="turing__letra" data-letra={simbolo}>
              {simbolo}
            </span>
          ))}
          <span className="turing__letra turing__letra--goma" data-letra={BLANCO}>
            goma
          </span>
        </div>
      )}
      <Tabla estado={estado} pieza={pieza} />
    </div>
  );
}

export default registrarVista(mesaDeTuring, {
  Vista,
  viajes: ({ sucesos }) =>
    sucesos.flatMap((suceso) =>
      suceso.tipo === 'sigue' && suceso.orden.escribe !== suceso.orden.lee
        ? [
            {
              desde: idDeFila(suceso.fila),
              hacia: idDeCasilla(suceso.casilla),
              que: enTabla(suceso.orden.escribe),
              tramo: [0, 0.5],
            },
          ]
        : [],
    ),
  ajustables: ['sumar-uno'],
  ajustes: [
    {
      clase: 'texto',
      id: 'numero',
      rotulo: 'El número',
      renglones: 1,
      leer: ({ entrada }) => entrada,
      poner: (_, numero) => ajustarNumero(numero),
    },
  ],
});
