/**
 * Una suma, como una fila de fichas de dominó. Cada columna es una ficha con sus dos cifras, una en cada mitad. La que
 * tiene dos unos lleva una cuña debajo y se cae sola. La que tiene un 1 y un 0 se cae si la empujan. La que tiene dos
 * ceros lleva un puntal y aguanta. Una ficha caída es un acarreo que ya ha pasado a la de su izquierda. En los sumadores
 * que lo averiguan por grupos, las de cada grupo van atadas y caen a la vez, menos la que aguanta, que va suelta.
 *
 * Debajo de cada ficha está la cifra que se leería ahora mismo, rayada si no es la buena, y arriba, lo que ha pasado del
 * rato que tarda el peor caso.
 */
import type { KeyboardEvent, MouseEvent } from 'react';
import { mesaDelAcarreo } from '#dominio/instrumentos/ins-carrera-del-acarreo/instrumento.ts';
import {
  columnasDe,
  lecturaDe,
  medidasDelSumador,
  tandaDe,
} from '#dominio/instrumentos/ins-carrera-del-acarreo/motor.ts';
import type { Accion, Columna, Estado } from '#dominio/instrumentos/ins-carrera-del-acarreo/motor.ts';
import type { Medidas } from '#ui/instrumentos/formas/comun.ts';
import { Dibujo } from '#ui/instrumentos/formas/Dibujo.tsx';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';

type Props = PropsDeVista<typeof mesaDelAcarreo>;

const NOMBRES: Readonly<Record<Estado['diseno'], string>> = {
  cascada: 'En cascada',
  bloques: 'Por bloques de cuatro',
  arbol: 'En árbol',
};

/** Cuatro cifras van juntas; a partir de cinco, de tres en tres con un espacio estrecho. */
const miles = (numero: number): string => {
  const cifras = String(numero);
  return cifras.length <= 4 ? cifras : cifras.replaceAll(/\B(?=(?:\d{3})+$)/gu, '\u202f');
};

const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

/** Qué hace una ficha con lo que tiene escrito, sin saber todavía si la van a empujar. */
const claseDe = ({ a, b }: Pick<Columna, 'a' | 'b'>): 'sola' | 'empujada' | 'aguanta' =>
  a !== b ? 'empujada' : a === 1 ? 'sola' : 'aguanta';

const caida = ({ saca }: Columna): number => (saca === '1' ? 1 : 0);

/** Lo que ha pasado de un paso al siguiente, para que se vea a medio camino. */
const entre = (antes: number, ahora: number): string | number =>
  antes === ahora ? ahora : `calc(${antes} + ${ahora - antes} * var(--t))`;

/** En qué filas dobla el acarreo hacia la de arriba: siempre, solo de ocho en ocho o solo de dieciséis en dieciséis. */
const doblaEn = (cifra: number, cuantas: number): number | undefined =>
  cifra === cuantas - 1 ? undefined : [16, 8, 4].find((fila) => (cifra + 1) % fila === 0);

/**
 * El tiempo: lo que se lleva esperado, y hasta dónde hay que esperar siempre, porque el circuito no avisa. Eso último es lo
 * que se le pregunta al lector, y hasta que contesta está tapado.
 */
function Reloj({
  estado,
  anterior,
  porContestar,
  pieza,
}: Pick<Props, 'estado' | 'anterior' | 'pieza'> & { readonly porContestar: boolean }) {
  const { puertas, camino } = medidasDelSumador(estado);
  const medidas: Medidas = {
    '--van': entre(anterior?.puertas ?? estado.puertas, estado.puertas),
    '--peor': camino,
    // La misma para los tres, y así se comparan de un vistazo.
    '--escala': medidasDelSumador({ ...estado, diseno: 'cascada' }).camino,
  };
  return (
    <div className="carrera-reloj" style={medidas} {...pieza('sumador')}>
      <span>
        {NOMBRES[estado.diseno]}, {puertas} puertas
      </span>
      <span className="carrera-regla" data-quieto={si(estado.quieto)} data-tapada={si(porContestar)}>
        <i />
      </span>
      <span>
        Espera: <b data-valor>{estado.puertas}</b>
      </span>
      <span>peor caso: {porContestar ? '…' : camino}</span>
    </div>
  );
}

interface PropsDeFicha {
  readonly columna: Columna;
  readonly antes: Columna;
  readonly cuantas: number;
  /** Si va atada a la de cada lado. */
  readonly atada: { readonly izquierda: boolean; readonly derecha: boolean };
  /** La última que ha caído. Si no cabe todo, es la que tiene que verse. */
  readonly ahora: boolean;
  readonly cambiar: ((accion: Accion) => void) | null;
  readonly pieza: Props['pieza'];
}

function Ficha({ columna, antes, cuantas, atada, ahora, cambiar, pieza }: PropsDeFicha) {
  const { cifra, a, b, llega, sale, buena } = columna;
  const cambia = (numero: string | null): boolean => {
    if (cambiar === null || (numero !== 'a' && numero !== 'b')) return false;
    cambiar({ tipo: 'cambia', numero, cifra });
    return true;
  };
  const alTocar = (evento: MouseEvent<HTMLElement>): void => {
    const mitad = evento.target instanceof Element ? evento.target.closest('[data-numero]') : null;
    // Con eso basta: que no se abra además la nota.
    if (cambia(mitad?.getAttribute('data-numero') ?? null)) evento.preventDefault();
  };
  const alTeclear = (evento: KeyboardEvent<HTMLElement>): void => {
    if (evento.ctrlKey || evento.altKey || evento.metaKey) return;
    if (cambia(evento.key)) evento.preventDefault();
  };
  const medidas: Medidas = { '--cae': entre(caida(antes), caida(columna)) };
  return (
    <span
      className="carrera-columna"
      data-clase={claseDe(columna)}
      data-ahora={si(ahora)}
      data-dobla={doblaEn(cifra, cuantas)}
      data-pasa={si(columna.saca === '1')}
      style={medidas}
      {...pieza(`cifra-${cifra}`)}
      {...(cambiar !== null && { onClick: alTocar, onKeyDown: alTeclear, 'aria-keyshortcuts': 'a b' })}
    >
      <i className="carrera-llega">{llega === '1' ? '1' : '\u00a0'}</i>
      <span className="carrera-sitio">
        <span className="carrera-ficha">
          <span>{a}</span>
          <span>{b}</span>
        </span>
        {(atada.izquierda || atada.derecha) && (
          <span className="carrera-vara">
            <i data-izquierda={si(atada.izquierda)} data-derecha={si(atada.derecha)} />
          </span>
        )}
        {cambiar !== null && (
          <>
            <i className="carrera-mitad" data-numero="a" />
            <i className="carrera-mitad" data-numero="b" />
          </>
        )}
      </span>
      <b className="carrera-sale" data-mal={si(!buena)} data-nueva={si(antes.sale !== sale)} data-valor>
        {sale}
      </b>
      <small>{cifra}</small>
    </span>
  );
}

const LEYENDA = [
  { a: 1, b: 1, dice: 'cae sola' },
  { a: 1, b: 0, dice: 'si la empujan' },
  { a: 0, b: 0, dice: 'aguanta' },
] as const;
const Leyenda = () => (
  <ul className="carrera-leyenda">
    {LEYENDA.map(({ a, b, dice }) => (
      <li key={dice} data-clase={claseDe({ a, b })}>
        <span className="carrera-sitio">
          <span className="carrera-ficha">
            <span>{a}</span>
            <span>{b}</span>
          </span>
        </span>
        {dice}
      </li>
    ))}
  </ul>
);

function Lectura({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { ahora, suma } = lecturaDe(estado);
  return (
    <div className="carrera-lectura">
      <p {...pieza('resultado')}>
        <span>
          Se lee <b data-valor>{miles(ahora)}</b>
        </span>{' '}
        <span>{ahora === suma ? 'y es la suma' : `y la suma es ${miles(suma)}`}</span>
      </p>
      <p {...pieza('acarreo-final')}>
        <span>Acarreo</span>{' '}
        <span>
          final <b data-valor>{columnasDe(estado)[0]?.saca}</b>
        </span>
      </p>
    </div>
  );
}

/** En estas dos se pueden cambiar las cifras. En las otras no cabe el dedo en media ficha. */
const SE_CAMBIAN = ['peor-caso', 'segun-los-numeros'];

function Vista({ estado, anterior, escena, paso, medio, pieza, actuar }: Props) {
  const columnas = columnasDe(estado);
  const antes = anterior === null ? columnas : columnasDe(anterior);
  /** Si averiguan a la vez su acarreo y pueden caer las dos. */
  const vanAtadas = (una: Columna, otra: Columna | undefined): boolean =>
    otra !== undefined &&
    claseDe(una) !== 'aguanta' &&
    claseDe(otra) !== 'aguanta' &&
    tandaDe(estado.diseno, una.cifra, columnas.length) ===
      tandaDe(estado.diseno, otra.cifra, columnas.length);
  const ultima = columnas.find(({ saca }) => saca === '1')?.cifra ?? 0;
  const medidas: Medidas = {
    '--columnas': columnas.length,
    '--t': `clamp(0, calc(var(--paso, ${paso}) - ${Math.max(0, paso - 1)}), 1)`,
  };
  return (
    <Dibujo paso={paso} mira="[data-ahora]">
      <div className="carrera" style={medidas}>
        <Reloj
          estado={estado}
          anterior={anterior}
          porContestar={actuar === null && medio === 'pantalla'}
          pieza={pieza}
        />
        <div className="carrera-fichas" data-se-cambian={si(SE_CAMBIAN.includes(escena))}>
          {columnas.map((columna, lugar) => (
            <Ficha
              key={columna.cifra}
              columna={columna}
              antes={antes[lugar] ?? columna}
              cuantas={columnas.length}
              atada={{
                izquierda: vanAtadas(columna, columnas[lugar - 1]),
                derecha: vanAtadas(columna, columnas[lugar + 1]),
              }}
              ahora={columna.cifra === ultima}
              cambiar={SE_CAMBIAN.includes(escena) ? actuar : null}
              pieza={pieza}
            />
          ))}
        </div>
        {escena === 'peor-caso' && <Leyenda />}
        <Lectura estado={estado} pieza={pieza} />
      </div>
    </Dibujo>
  );
}

export default registrarVista(mesaDelAcarreo, { Vista });
