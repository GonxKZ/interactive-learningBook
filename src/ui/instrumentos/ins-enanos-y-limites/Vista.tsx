/**
 * Tres montones y una tapa que descansa en el más alto, que es lo que se tarda. El de las cuentas se corta en tantos trozos como
 * hilos y se ponen uno al lado de otro, cada uno en su sitio del suelo: hay lo mismo, y cada vez más bajo. El de las líneas y el de
 * la cadena no se pueden cortar.
 *
 * Debajo están los trece enanos, cada uno con la trama de lo que lo frenaba en 2006, y marcado el del cálculo que se mira.
 */
import {
  CALCULOS,
  elQueManda,
  ENANOS,
  FRENOS,
  tardaCon,
} from '#dominio/instrumentos/ins-enanos-y-limites/frenos.ts';
import type { Freno } from '#dominio/instrumentos/ins-enanos-y-limites/frenos.ts';
import {
  comparado,
  enHilos,
  enNs,
  HILOS_COMO_MUCHO,
  loMedido,
  loQueTarda,
  losTiempos,
  mesaDeEnanos,
  suEnano,
} from '#dominio/instrumentos/ins-enanos-y-limites/instrumento.ts';
import type {
  Configuracion,
  Elegido,
  Estado,
} from '#dominio/instrumentos/ins-enanos-y-limites/instrumento.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import './vista.css';

type Props = PropsDeVista<typeof mesaDeEnanos>;
type Con<Claves extends keyof Props> = Pick<Props, Claves>;

const TODOS: readonly Elegido[] = [...CALCULOS, 'tuyo'];
const COMO_SE_LLAMA = (calculo: Elegido): string => (calculo === 'tuyo' ? 'el tuyo' : calculo);

function LosCalculos({ estado, actuar, medio }: Con<'estado' | 'actuar' | 'medio'>) {
  return (
    <div className="frenos-calculos">
      {TODOS.map((calculo) =>
        medio === 'papel' ? (
          <span key={calculo} data-elegido={calculo === estado.calculo ? '' : undefined}>
            {COMO_SE_LLAMA(calculo)}
          </span>
        ) : (
          <button
            key={calculo}
            type="button"
            aria-pressed={calculo === estado.calculo}
            disabled={actuar === null}
            onClick={() => actuar?.({ tipo: 'calculo', calculo })}
          >
            {COMO_SE_LLAMA(calculo)}
          </button>
        ),
      )}
    </div>
  );
}

/* — Los tres montones ————————————————————————————————————————————————————————————— */

const ROTULO: Readonly<Record<Freno, string>> = { cuentas: 'cuentas', lineas: 'líneas', cadena: 'cadena' };

/** Lo que mide de alto, de cien. Entero es lo que se tarda con un hilo y la memoria de siempre. */
const deCien = (nanosegundos: number, estado: Estado): string =>
  `${(100 * nanosegundos) / tardaCon(loMedido(estado), 1, false)}%`;

function Montones({ estado, pieza }: Con<'estado' | 'pieza'>) {
  const tiempos = losTiempos(estado);
  const manda = elQueManda(tiempos);
  const banco: Medidas = { '--caben': HILOS_COMO_MUCHO };
  const tapa: Medidas = { '--alto': deCien(loQueTarda(estado), estado) };
  return (
    <div className="frenos-montones" {...pieza('tiempo')}>
      <div className="frenos-banco" style={banco} data-actual="">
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
              {Array.from({ length: freno === 'cuentas' ? HILOS_COMO_MUCHO : 1 }, (_, i) => (
                // En el suelo queda marcado el sitio de los hilos que faltan.
                <i key={i} data-sitio={i >= estado.hilos ? '' : undefined} />
              ))}
            </span>
          );
        })}
      </div>
      {FRENOS.map((freno) => (
        <span
          key={freno}
          className="frenos-rotulo"
          data-freno={freno}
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
        estado.sinFin && <p>La memoria da todas las líneas a la vez</p>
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
  ['nada', 'no lo ayuda nada'],
  ['depende', 'no está claro'],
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
            data-suyo={suEnano(estado) === i + 1 ? '' : undefined}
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
    <div className="frenos-ancho banco__desliza">
      <Montones estado={estado} pieza={pieza} />
    </div>
    <LosHilos estado={estado} actuar={actuar} medio={medio} />
    <LosEnanos estado={estado} pieza={pieza} />
  </Dibujo>
);

const esElTuyo = ({ calculo }: Configuracion): boolean => calculo === 'tuyo';
const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    id: 'cuentas',
    rotulo: 'Cuentas con un hilo',
    clase: 'numero',
    minimo: 100,
    maximo: 4000,
    salto: 100,
    escribir: enNs,
    disponible: esElTuyo,
    leer: ({ tuyo }) => tuyo.cuentas,
    poner: (configuracion, cuentas) => ({ ...configuracion, tuyo: { ...configuracion.tuyo, cuentas } }),
  },
  {
    id: 'lineas',
    rotulo: 'Líneas que trae',
    clase: 'numero',
    minimo: 0,
    maximo: 200,
    salto: 5,
    disponible: esElTuyo,
    leer: ({ tuyo }) => tuyo.lineas,
    poner: (configuracion, lineas) => ({ ...configuracion, tuyo: { ...configuracion.tuyo, lineas } }),
  },
  {
    id: 'cadena',
    rotulo: 'Ciclos que espera cada paso al anterior',
    clase: 'numero',
    minimo: 0,
    maximo: 12,
    disponible: esElTuyo,
    leer: ({ tuyo }) => tuyo.cadena,
    poner: (configuracion, cadena) => ({ ...configuracion, tuyo: { ...configuracion.tuyo, cadena } }),
  },
];

export default registrarVista(mesaDeEnanos, { Vista, ajustes, ajustables: ['el-tuyo'] });
