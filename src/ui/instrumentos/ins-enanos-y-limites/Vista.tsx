/**
 * Tres montones y una tapa que descansa en el más alto, que es lo que se tarda. El de las cuentas se corta en tantos trozos como
 * hilos y se ponen uno al lado de otro: hay lo mismo, y cada vez más bajo. El de las líneas y el de la cadena no se pueden cortar.
 *
 * Debajo están los trece enanos, cada uno con la trama de lo que lo frenaba en 2006, y marcado el del cálculo que se mira.
 */
import {
  CALCULOS,
  elQueManda,
  ENANOS,
  FRENOS,
  SU_ENANO,
  tardaCon,
} from '#dominio/instrumentos/ins-enanos-y-limites/frenos.ts';
import type { Freno } from '#dominio/instrumentos/ins-enanos-y-limites/frenos.ts';
import {
  comparado,
  enHilos,
  enNs,
  HILOS_COMO_MUCHO,
  loQueTarda,
  losTiempos,
  mesaDeEnanos,
} from '#dominio/instrumentos/ins-enanos-y-limites/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-enanos-y-limites/instrumento.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import './vista.css';

type Props = PropsDeVista<typeof mesaDeEnanos>;
type Con<Claves extends keyof Props> = Pick<Props, Claves>;

function LosCalculos({ estado, actuar, medio }: Con<'estado' | 'actuar' | 'medio'>) {
  return (
    <div className="frenos-calculos">
      {CALCULOS.map((calculo) =>
        medio === 'papel' ? (
          <span key={calculo} data-elegido={calculo === estado.calculo ? '' : undefined}>
            {calculo}
          </span>
        ) : (
          <button
            key={calculo}
            type="button"
            aria-pressed={calculo === estado.calculo}
            disabled={actuar === null}
            onClick={() => actuar?.({ tipo: 'calculo', calculo })}
          >
            {calculo}
          </button>
        ),
      )}
    </div>
  );
}

/* — Los tres montones ————————————————————————————————————————————————————————————— */

const ROTULO: Readonly<Record<Freno, string>> = { cuentas: 'cuentas', lineas: 'líneas', cadena: 'cadena' };

/** Lo que mide de alto, de cien. Entero es lo que se tarda con un hilo y la memoria de siempre. */
const deCien = (nanosegundos: number, { calculo }: Estado): string =>
  `${(100 * nanosegundos) / tardaCon(calculo, 1, false)}%`;

function Montones({ estado, pieza }: Con<'estado' | 'pieza'>) {
  const tiempos = losTiempos(estado);
  const manda = elQueManda(tiempos);
  const banco: Medidas = { '--caben': HILOS_COMO_MUCHO };
  const tapa: Medidas = { '--alto': deCien(loQueTarda(estado), estado) };
  return (
    <div className="frenos-montones" {...pieza('tiempo')}>
      <div className="frenos-banco" style={banco}>
        <i className="frenos-tapa" style={tapa}>
          <b>{enNs(loQueTarda(estado))}</b>
        </i>
        {FRENOS.map((freno) => {
          const alto: Medidas = { '--alto': deCien(tiempos[freno], estado) };
          return (
            <span
              key={freno}
              className="frenos-monton"
              data-freno={freno}
              data-manda={freno === manda ? '' : undefined}
              style={alto}
            >
              {Array.from({ length: freno === 'cuentas' ? estado.hilos : 1 }, (_, i) => (
                <i key={i} />
              ))}
            </span>
          );
        })}
      </div>
      {FRENOS.map((freno) => (
        <span
          key={freno}
          className="frenos-rotulo"
          data-manda={freno === manda ? '' : undefined}
          {...pieza(freno)}
        >
          <small>{ROTULO[freno]}</small>
          <b data-valor>{enNs(tiempos[freno])}</b>
        </span>
      ))}
    </div>
  );
}

function LosHilos({ estado, actuar, medio }: Con<'estado' | 'actuar' | 'medio'>) {
  return (
    <div className="frenos-hilos">
      <p>
        <b>{enHilos(estado.hilos)}</b>
        <small>{estado.hilos === 1 ? 'cada mil pasos' : comparado(estado)}</small>
      </p>
      {medio === 'papel' ? (
        <p>{estado.sinFin ? 'La memoria da todas las líneas a la vez' : ''}</p>
      ) : (
        <button
          type="button"
          aria-pressed={estado.sinFin}
          disabled={actuar === null}
          onClick={() => actuar?.({ tipo: 'memoria' })}
        >
          memoria sin límite
        </button>
      )}
    </div>
  );
}

/* — Los trece ————————————————————————————————————————————————————————————————— */

const LEYENDA = [
  ['cuentas', 'cuentas'],
  ['ancho', 'ancho de banda'],
  ['latencia', 'latencia'],
] as const;

function LosEnanos({ estado, pieza }: Con<'estado' | 'pieza'>) {
  return (
    <div className="frenos-enanos" {...pieza('enanos')}>
      <div>
        {ENANOS.map(({ freno, tambien }, i) => (
          <span
            key={i}
            className="frenos-enano"
            data-freno={freno}
            data-tambien={tambien}
            data-suyo={SU_ENANO[estado.calculo] === i + 1 ? '' : undefined}
            {...pieza(`enano/${i + 1}`)}
          >
            <b>{i + 1}</b>
          </span>
        ))}
      </div>
      <p>
        {LEYENDA.map(([freno, texto]) => (
          <span key={freno}>
            <i className="frenos-enano" data-freno={freno} /> {texto}
          </span>
        ))}
      </p>
    </div>
  );
}

const Vista = ({ estado, paso, pieza, actuar, medio }: Props) => (
  <Dibujo paso={paso}>
    <LosCalculos estado={estado} actuar={actuar} medio={medio} />
    <Montones estado={estado} pieza={pieza} />
    <LosHilos estado={estado} actuar={actuar} medio={medio} />
    <LosEnanos estado={estado} pieza={pieza} />
  </Dibujo>
);

export default registrarVista(mesaDeEnanos, { Vista });
