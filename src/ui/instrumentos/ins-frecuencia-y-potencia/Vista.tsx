/**
 * La potencia es lo que ocupa una pila de tablas, una por núcleo. Cada tabla es tan alta como la frecuencia y tan ancha
 * como el cuadrado de la tensión, así que subir la frecuencia hace la pila más alta y también más ancha. Encima está el
 * disipador, que llega más abajo cuanto más ancha es la pila: debajo de su curva caben siempre los mismos vatios.
 */
import type { KeyboardEvent } from 'react';
import { mesaDeFrecuenciaYPotencia } from '#dominio/instrumentos/ins-frecuencia-y-potencia/instrumento.ts';
import {
  consumo,
  FRECUENCIA_MAXIMA,
  MAXIMO_DE_NUCLEOS,
  PASO,
  tensionPara,
  trabajoPorSegundo,
} from '#dominio/instrumentos/ins-frecuencia-y-potencia/modelo.ts';
import type { Accion } from '#dominio/instrumentos/ins-frecuencia-y-potencia/motor.ts';
import { escritor } from '#dominio/texto/numeros.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { aletasDe, ALTO, ANCHO, caminoDe, pilaDe, trazoDelTecho } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDeFrecuenciaYPotencia>;

const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);
const conUno = escritor({ maximumFractionDigits: 1 });
const conDos = escritor({ minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** De milésimas a la unidad. */
const enUnidades = (milesimas: number): string => conUno(milesimas / 1000);
const cuantosNucleos = (nucleos: number): string => (nucleos === 1 ? '1 núcleo' : `${nucleos} núcleos`);

/** Las rayas de la regla, en miles de millones de instrucciones por segundo. */
const RAYAS = [0, 5, 10];

function Papel({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const { nucleos, limite } = estado;
  const { ancho, tabla, trabajo, entera, techo, cabe } = pilaDe(estado);
  const { trabajando, fuga, total } = consumo(estado);
  const medidas: Medidas = {
    '--ancho': ancho / ANCHO,
    '--tabla': tabla / ALTO,
    '--trabajo': trabajo / ALTO,
    '--entera': entera / ALTO,
    '--techo': techo / ALTO,
  };
  return (
    <div className="calor-papel" style={medidas} data-se-pasa={si(!cabe)} {...pieza('potencia')}>
      <ol className="calor-regla" aria-hidden>
        {RAYAS.map((raya) => {
          const altura: Medidas = { '--altura': raya / ALTO };
          return (
            <li key={raya} style={altura}>
              {raya}
            </li>
          );
        })}
      </ol>
      <div className="calor-marco">
        <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} preserveAspectRatio="none" aria-hidden>
          <path className="calor-aletas" d={aletasDe(limite)} />
          <path className="calor-camino" d={caminoDe(estado)} {...relacion('nucleos', 'tension')} />
          <path className="calor-techo" d={trazoDelTecho(limite)} />
        </svg>
        <div className="calor-pila" data-se-sale={si(entera > ALTO)} aria-hidden>
          {Array.from({ length: nucleos }, (_, i) => {
            const lugar: Medidas = { '--lugar': i };
            return <i key={i} style={lugar} />;
          })}
          <i className="calor-escapa" />
          <i className="calor-hasta" />
        </div>
        <p className="calor-cuenta">
          <span {...pieza('potencia/trabajando')}>
            <i data-que="trabajando" aria-hidden /> Trabajando <b data-valor>{enUnidades(trabajando)} W</b>
          </span>
          <span {...pieza('potencia/fuga')}>
            <i data-que="fuga" aria-hidden /> Se escapa <b data-valor>{enUnidades(fuga)} W</b>
          </span>
          <span className="calor-total">
            {cabe ? 'Cabe:' : 'No cabe:'} <b data-valor>{enUnidades(total)}</b> de {enUnidades(limite)} W
          </span>
          <span className="calor-disipador">disipador</span>
        </p>
      </div>
      {/* Las dos medidas de la pila: lo que sube, que es el trabajo, y lo que se ensancha, que es la tensión. */}
      <svg className="calor-cotas" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <path data-que="alto" d="M0 100V0" {...relacion('nucleos', 'trabajo')} />
        <path data-que="ancho" d="M0 100H100" {...relacion('tension', 'potencia')} />
      </svg>
    </div>
  );
}

/** Las flechas mueven la tira, y no pasan de una pieza a otra. */
const conSusFlechas = (evento: KeyboardEvent<HTMLInputElement>): void => {
  if (/^(?:Arrow|Home|End|Page)/u.test(evento.key)) evento.stopPropagation();
};

function Mando({
  rotulo,
  escrito,
  minimo,
  maximo,
  salto,
  valor,
  alMover,
}: {
  readonly rotulo: string;
  readonly escrito: string;
  readonly minimo: number;
  readonly maximo: number;
  readonly salto: number;
  readonly valor: number;
  /** `null` si ahora no se puede cambiar nada. */
  readonly alMover: ((valor: number) => void) | null;
}) {
  return (
    <div className="calor-mando">
      <span aria-hidden>{rotulo}</span>
      <input
        type="range"
        aria-label={rotulo}
        aria-valuetext={escrito}
        min={minimo}
        max={maximo}
        step={salto}
        value={valor}
        disabled={alMover === null}
        onKeyDown={conSusFlechas}
        onChange={({ currentTarget: { valueAsNumber } }) => {
          alMover?.(valueAsNumber);
        }}
      />
    </div>
  );
}

function Vista({ estado, medio, pieza, relacion, actuar }: Props) {
  const { nucleos, frecuencia } = estado;
  const mover = (accion: (a: number) => Accion) =>
    actuar === null
      ? null
      : (a: number) => {
          actuar(accion(a));
        };
  const deprisa = `${enUnidades(frecuencia)} GHz`;
  return (
    <div className="calor banco__desliza" data-medio={medio}>
      <p className="calor-trabajo" {...pieza('trabajo')}>
        <b data-valor>{enUnidades(trabajoPorSegundo(estado))}</b> miles de millones de instrucciones por
        segundo
      </p>
      <Papel estado={estado} pieza={pieza} relacion={relacion} />
      <p className="calor-pie">
        <span {...pieza('tension')}>
          <b data-valor>{conDos(tensionPara(frecuencia) / 1000)} V</b> al cuadrado
        </span>
        <span {...pieza('nucleos')}>
          <b data-valor>{cuantosNucleos(nucleos)}</b> a {deprisa}
        </span>
      </p>
      {medio === 'pantalla' && (
        <div className="calor-mandos">
          <Mando
            rotulo="Núcleos"
            escrito={cuantosNucleos(nucleos)}
            minimo={1}
            maximo={MAXIMO_DE_NUCLEOS}
            salto={1}
            valor={nucleos}
            alMover={mover((a) => ({ tipo: 'cambiar-nucleos', a }))}
          />
          <Mando
            rotulo="Frecuencia"
            escrito={deprisa}
            minimo={PASO}
            maximo={FRECUENCIA_MAXIMA}
            salto={PASO}
            valor={frecuencia}
            alMover={mover((a) => ({ tipo: 'cambiar-frecuencia', a }))}
          />
        </div>
      )}
    </div>
  );
}

export default registrarVista(mesaDeFrecuenciaYPotencia, { Vista });
