/**
 * Los vatios son un área. Subir la frecuencia estira el bloque hacia arriba y lo ensancha, porque pide más tensión, y al
 * ensancharse baja el techo. Dos bloques más estrechos caben más arriba con el mismo calor.
 */
import type { CSSProperties } from 'react';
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
import { ANCHO_MAXIMO, pilaDe, rayasDe } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDeFrecuenciaYPotencia>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;

const siEs = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);
const conUno = escritor({ maximumFractionDigits: 1 });
const conDos = escritor({ minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** De milésimas a la unidad. */
const enUnidades = (milesimas: number): string => conUno(milesimas / 1000);

/** El disipador: la chapa y sus aletas. Por debajo es la raya del límite. */
const Disipador = () => (
  <svg className="calor-aletas" viewBox="0 0 120 20" preserveAspectRatio="none" aria-hidden>
    <path d="M0 20V15H120V20Z" />
    {Array.from({ length: 15 }, (_, i) => (
      <path key={i} d={`M${2 + i * 8} 15V1h4V15Z`} />
    ))}
  </svg>
);

/** La pila de bloques, con la regla al lado y el disipador en su sitio. */
function Grafica({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const { nucleos, frecuencia, limite } = estado;
  const { ancho, trabajo, fuga, techo, regla, cabe } = pilaDe(estado);
  const gasto = consumo(estado);
  const medidas: Medidas = {
    '--ancho': ancho / ANCHO_MAXIMO,
    '--trabajo': trabajo / regla,
    '--fuga': fuga / regla,
    '--techo': Math.min(1, techo / regla),
  };
  return (
    <div className="calor-grafica" style={medidas}>
      <ol className="calor-regla" aria-hidden>
        {rayasDe(regla).map((raya) => {
          const altura: Medidas = { '--altura': raya / regla };
          return (
            <li key={raya} style={altura}>
              {raya}
            </li>
          );
        })}
      </ol>
      <div className="calor-potencia" data-se-pasa={siEs(!cabe)} {...pieza('potencia')}>
        <div className="calor-bloques" {...pieza('potencia/trabajando')}>
          {Array.from({ length: nucleos }, (_, i) => (
            <i key={i} />
          ))}
          <span className="calor-cartela">
            Trabajando <b data-valor>{enUnidades(gasto.trabajando)} W</b>
          </span>
        </div>
        <div className="calor-fuga" {...pieza('potencia/fuga')}>
          <span className="calor-cartela">
            Se escapa <b data-valor>{enUnidades(gasto.fuga)} W</b>
          </span>
        </div>
        <div className="calor-techo">
          <Disipador />
          <span>
            {cabe ? 'Cabe:' : 'No cabe:'} <b>{enUnidades(gasto.total)}</b> de {enUnidades(limite)} W
          </span>
        </div>
      </div>
      {/* Las dos medidas de la pila: lo que sube, que es el trabajo, y lo que se ensancha, que es la tensión. */}
      <svg
        className="calor-cota"
        data-lado="alto"
        viewBox="0 0 10 100"
        preserveAspectRatio="none"
        aria-hidden
      >
        <path d="M9 100H3V0H9" {...relacion('nucleos', 'trabajo')} />
      </svg>
      <svg
        className="calor-cota"
        data-lado="ancho"
        viewBox="0 0 100 10"
        preserveAspectRatio="none"
        aria-hidden
      >
        <path d="M0 1V7H100V1" {...relacion('tension', 'potencia')} />
      </svg>
      <span className="calor-tension" {...pieza('tension')}>
        <b data-valor>{conDos(tensionPara(frecuencia) / 1000)} V</b> al cuadrado
      </span>
    </div>
  );
}

/** Un mando del procesador: una regla con su cursor y, al lado, lo que tiene puesto. */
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
  readonly alMover: ((valor: number) => void) | null;
}) {
  const puesto: Medidas = { '--puesto': (valor - minimo) / (maximo - minimo) };
  return (
    <div className="calor-mando" style={puesto}>
      <span aria-hidden>{rotulo}</span>
      {alMover === null ? (
        <span className="calor-carril" />
      ) : (
        <input
          type="range"
          aria-label={rotulo}
          aria-valuetext={escrito}
          min={minimo}
          max={maximo}
          step={salto}
          value={valor}
          onChange={({ currentTarget: { valueAsNumber } }) => {
            alMover(valueAsNumber);
          }}
        />
      )}
    </div>
  );
}

function Vista({ estado, pieza, relacion, actuar }: Props) {
  const { nucleos, frecuencia } = estado;
  const mover = (accion: (a: number) => Accion) =>
    actuar === null
      ? null
      : (a: number) => {
          actuar(accion(a));
        };
  const cuantos = nucleos === 1 ? '1 núcleo' : `${nucleos} núcleos`;
  const deprisa = `${enUnidades(frecuencia)} GHz`;
  return (
    <div className="calor banco__desliza">
      <p className="calor-trabajo" {...pieza('trabajo')}>
        <b data-valor>{enUnidades(trabajoPorSegundo(estado))}</b> miles de millones de instrucciones por
        segundo
      </p>
      <Grafica estado={estado} pieza={pieza} relacion={relacion} />
      <div className="calor-mandos">
        <span className="calor-puesto" {...pieza('nucleos')}>
          <b data-valor>{cuantos}</b> a {deprisa}
        </span>
        <Mando
          rotulo="Núcleos"
          escrito={cuantos}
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
    </div>
  );
}

export default registrarVista(mesaDeFrecuenciaYPotencia, { Vista });
