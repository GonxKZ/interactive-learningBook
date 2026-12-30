/**
 * Los servidores en círculo y una línea por cada pareja, más gruesa cuantos más clientes tiene. Barajadas, todos están unidos con
 * todos por hilos finos. Fijas, hay unas pocas sogas. Al caer los del malo se ve qué líneas se quedan sin ninguna punta, cuáles
 * con una y cuáles no se enteran, y debajo, cuántos clientes hay en cada caso.
 */
import {
  cuantosEnCada,
  laCuenta,
  losCaidos,
  mesaDeParticiones,
  suPareja,
} from '#dominio/instrumentos/ins-particiones-barajadas/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-particiones-barajadas/instrumento.ts';
import { mismaPareja } from '#dominio/instrumentos/ins-particiones-barajadas/parejas.ts';
import type { Manera } from '#dominio/instrumentos/ins-particiones-barajadas/parejas.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import './vista.css';

type Props = PropsDeVista<typeof mesaDeParticiones>;
type Con<Claves extends keyof Props> = Pick<Props, Claves>;

/* — El círculo —————————————————————————————————————————————————————————————————— */

/** El 0 está arriba, y van como las horas de un reloj. */
const anguloDe = (servidor: number, servidores: number): number =>
  (2 * Math.PI * servidor) / servidores - Math.PI / 2;
const enElCirculo = (servidor: number, servidores: number): Medidas => {
  const angulo = anguloDe(servidor, servidores);
  return { '--x': Math.cos(angulo).toFixed(4), '--y': Math.sin(angulo).toFixed(4) };
};
const punto = (servidor: number, servidores: number): string => {
  const angulo = anguloDe(servidor, servidores);
  return `${(100 * Math.cos(angulo)).toFixed(1)} ${(100 * Math.sin(angulo)).toFixed(1)}`;
};
/** Lo gruesa que es una línea, en píxeles. */
const grosor = (clientes: number): number => (clientes === 0 ? 0 : Math.max(0.75, clientes * 0.065));

function LasParejas({ estado, pieza }: Con<'estado' | 'pieza'>) {
  const { servidores, manera } = estado;
  const caidos = losCaidos(estado);
  const suya = suPareja(estado, estado.malo);
  const lineas = cuantosEnCada(estado).map(({ pareja, clientes }) => ({
    pareja,
    clientes,
    // La del malo ya está sin ninguna aunque solo haya caído uno: es la que se señala.
    como: pareja.filter((servidor) => caidos.includes(servidor)).length,
    esSuya: caidos.length > 0 && mismaPareja(pareja, suya),
  }));
  return (
    <div className="parejas-lineas" data-manera={manera} {...pieza('parejas')}>
      <svg viewBox="-100 -100 200 200" aria-hidden="true">
        {/* Las que han perdido algo, encima. */}
        {[...lineas]
          .sort((una, otra) => una.como - otra.como)
          .map(({ pareja: [uno, otro], clientes, como, esSuya }) => (
            <path
              key={`${uno} ${otro}`}
              d={`M${punto(uno, servidores)}L${punto(otro, servidores)}`}
              strokeWidth={grosor(clientes)}
              data-quedan={2 - como}
              data-la-suya={esSuya ? '' : undefined}
            />
          ))}
      </svg>
    </div>
  );
}

function ElCirculo({ estado, pieza }: Con<'estado' | 'pieza'>) {
  const { servidores, malo } = estado;
  const caidos = losCaidos(estado);
  const suya = suPareja(estado, malo);
  return (
    <div className="parejas-circulo" data-cuantos={servidores}>
      <LasParejas estado={estado} pieza={pieza} />
      {Array.from({ length: servidores }, (_, servidor) => (
        <span
          key={servidor}
          className="parejas-servidor"
          style={enElCirculo(servidor, servidores)}
          data-caido={caidos.includes(servidor) ? '' : undefined}
          data-del-malo={caidos.length > 0 && suya.includes(servidor) ? '' : undefined}
          {...pieza(`servidor/${servidor}`)}
        >
          {servidor}
        </span>
      ))}
    </div>
  );
}

/* — A cuántos les pasa cada cosa ————————————————————————————————————————————————————— */

function LasCuentas({ estado, pieza }: Con<'estado' | 'pieza'>) {
  const { sinNadie, conUno, enteros } = laCuenta(estado);
  const casos = [
    { id: 'sin-nadie', quedan: 0, clientes: sinNadie, dice: 'sin ninguno' },
    { id: 'con-uno', quedan: 1, clientes: conUno, dice: 'con uno' },
    { id: 'enteros', quedan: 2, clientes: enteros, dice: 'con los dos' },
  ] as const;
  return (
    <div className="parejas-cuentas">
      {casos.map(({ id, quedan, clientes, dice }) => (
        <p key={id} {...pieza(id)}>
          <i data-quedan={quedan} />
          <b data-valor>{clientes}</b>
          <small>{dice}</small>
        </p>
      ))}
    </div>
  );
}

const MANERAS = [
  { manera: 'barajadas', dice: 'barajadas' },
  { manera: 'fijas', dice: 'fijas' },
] as const satisfies readonly { readonly manera: Manera; readonly dice: string }[];

function LosBotones({ estado, actuar, medio }: Con<'estado' | 'actuar' | 'medio'>) {
  if (medio === 'papel') return null;
  return (
    <div className="parejas-botones">
      {MANERAS.map(({ manera, dice }) => (
        <button
          key={manera}
          type="button"
          aria-pressed={manera === estado.manera}
          disabled={actuar === null}
          onClick={() => actuar?.({ tipo: 'manera', manera })}
        >
          {dice}
        </button>
      ))}
      <button type="button" disabled={actuar === null} onClick={() => actuar?.({ tipo: 'otro' })}>
        otro malo
      </button>
    </div>
  );
}

const elMalo = ({ malo, caidos, llegados }: Estado): string =>
  caidos > 0 ? `sin contar al malo, el cliente ${malo}` : `${llegados} clientes`;

const Vista = ({ estado, paso, pieza, actuar, medio }: Props) => (
  <Dibujo paso={paso}>
    <div className="parejas-ancho banco__desliza">
      <div className="parejas-mesa">
        <ElCirculo estado={estado} pieza={pieza} />
        <div className="parejas-lado">
          <span className="parejas-malo">{elMalo(estado)}</span>
          <LasCuentas estado={estado} pieza={pieza} />
          <LosBotones estado={estado} actuar={actuar} medio={medio} />
        </div>
      </div>
    </div>
  </Dibujo>
);

export default registrarVista(mesaDeParticiones, { Vista });
