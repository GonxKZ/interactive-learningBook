/**
 * La memoria con su programa. Cada celda lleva su dirección, el número que guarda y cómo se leería ese número si fuera
 * una orden, y las de los datos también, porque nada las distingue. Arriba están los registros. Del contador baja una
 * flecha a la orden que toca, y de la dirección de la orden, otra a la celda que nombra. Debajo se cambia un número.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import {
  CELDAS,
  codigoDe,
  desensamblar,
  direccionDe,
  ordenDe,
} from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import { mesaDelProgramaEnNumeros } from '#dominio/instrumentos/ins-programa-en-numeros/instrumento.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Marca, Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { idDeCelda, obedecida, POR_COLUMNA, viajesDe } from './orden.ts';

type Props = PropsDeVista<typeof mesaDelProgramaEnNumeros>;

const CUALES = Array.from({ length: CELDAS }, (_, celda) => celda);
const MAXIMO = 255;

const enSuCelda = (celda: number): Medidas => ({
  '--celda': celda,
  '--fila': celda % POR_COLUMNA,
  '--columna': Math.floor(celda / POR_COLUMNA),
});

/** Un número que no se lee como ninguna orden no tiene nada que decir en su sitio. */
const seLee = (numero: number): string => (ordenDe(numero) === null ? '–' : desensamblar(numero));

/* — Los registros ————————————————————————————————————————————————————————————————— */

function Registros({ estado: { maquina }, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { contador, instruccion, acumulador } = maquina;
  return (
    <>
      <span className="numeros__registro" data-cual="contador" {...pieza('contador')}>
        contador
        <b className="formas-caja" data-valor>
          {contador}
        </b>
      </span>
      <span className="numeros__registro" data-cual="orden" {...pieza('instruccion')}>
        <span>
          orden <b data-valor>{instruccion}</b>
        </span>
        <span className="numeros__mitades">
          <b className="formas-caja" {...pieza('instruccion/codigo')}>
            {codigoDe(instruccion)} {ordenDe(instruccion) ?? '–'}
          </b>
          <b className="formas-caja" {...pieza('instruccion/direccion')}>
            {direccionDe(instruccion)}
          </b>
        </span>
      </span>
      <span className="numeros__registro" data-cual="acumulador" {...pieza('acumulador')}>
        acumulador
        <b className="formas-caja" data-valor>
          {acumulador}
        </b>
      </span>
    </>
  );
}

/** Encima de qué columna de la memoria está cada registro del que sale una flecha. */
const ENCIMA_DE = { contador: 0, 'instruccion/direccion': 1 } as const satisfies Partial<
  Record<IdPieza, number>
>;

/** Una flecha que baja por el margen hasta su celda. Si la celda está en la otra columna, antes corre por arriba. */
const Flecha = ({
  desde,
  celda,
  relacion,
}: Pick<Props, 'relacion'> & {
  readonly desde: keyof typeof ENCIMA_DE;
  readonly celda: number;
}) => (
  <span
    className="numeros__flecha"
    data-de={desde}
    data-cruza={Math.floor(celda / POR_COLUMNA) === ENCIMA_DE[desde] ? undefined : ''}
    style={enSuCelda(celda)}
    aria-hidden
    {...relacion(desde, idDeCelda(celda))}
  >
    <i />
    <i />
  </span>
);

/* — La memoria ———————————————————————————————————————————————————————————————————— */

function Memoria({
  estado,
  anterior,
  sucesos,
  pieza,
}: Pick<Props, 'estado' | 'anterior' | 'sucesos' | 'pieza'>) {
  const { memoria } = estado.maquina;
  const orden = obedecida(sucesos);
  const marcaDe = (celda: number): Marca | undefined => {
    if (anterior !== null && anterior.maquina.memoria[celda] !== memoria[celda]) return 'activa';
    return celda === orden?.celda || celda === orden?.nombra ? 'usada' : undefined;
  };
  return (
    <span className="numeros__memoria" {...pieza('memoria')}>
      {memoria.map((numero, celda) => (
        <span
          key={idDeCelda(celda)}
          className="numeros__celda"
          style={enSuCelda(celda)}
          {...pieza(idDeCelda(celda))}
        >
          <small>{celda}</small>
          <b className="formas-caja" data-marca={marcaDe(celda)} data-valor>
            {numero}
          </b>
          <span>{seLee(numero)}</span>
        </span>
      ))}
      <span className="numeros__pie">La memoria, y cómo se leería cada número</span>
    </span>
  );
}

/** Cambiar un número a mano. Si hay una celda elegida en el dibujo, es la que sale puesta. */
function Corregir({ estado, pieza, actuar }: Pick<Props, 'estado' | 'pieza' | 'actuar'>) {
  const elegida = CUALES.find((celda) => pieza(idDeCelda(celda))['data-elegida'] !== undefined) ?? 0;
  return (
    <form
      key={elegida}
      className="numeros__corregir"
      onSubmit={(evento) => {
        evento.preventDefault();
        const puesto = new FormData(evento.currentTarget);
        actuar?.({
          tipo: 'escribe',
          celda: Number(puesto.get('celda')),
          valor: Number(puesto.get('numero')),
        });
      }}
    >
      <label>
        Celda{' '}
        <select name="celda" defaultValue={elegida} disabled={actuar === null}>
          {CUALES.map((celda) => (
            <option key={celda}>{celda}</option>
          ))}
        </select>
      </label>
      <input
        name="numero"
        type="number"
        min={0}
        max={MAXIMO}
        required
        defaultValue={estado.maquina.memoria[elegida]}
        disabled={actuar === null}
        aria-label={`El número que se le pone, de 0 a ${MAXIMO}`}
      />
      <button type="submit" disabled={actuar === null}>
        Poner
      </button>
    </form>
  );
}

function Vista({ estado, anterior, sucesos, paso, medio, pieza, relacion, actuar }: Props) {
  const nombra = obedecida(sucesos)?.nombra ?? null;
  return (
    <Dibujo paso={paso}>
      <div className="numeros">
        <Registros estado={estado} pieza={pieza} />
        <Memoria estado={estado} anterior={anterior} sucesos={sucesos} pieza={pieza} />
        <Flecha desde="contador" celda={estado.maquina.contador} relacion={relacion} />
        {nombra !== null && <Flecha desde="instruccion/direccion" celda={nombra} relacion={relacion} />}
      </div>
      {medio === 'pantalla' && <Corregir estado={estado} pieza={pieza} actuar={actuar} />}
    </Dibujo>
  );
}

export default registrarVista(mesaDelProgramaEnNumeros, {
  Vista,
  viajes: ({ sucesos }) => viajesDe(sucesos),
});
