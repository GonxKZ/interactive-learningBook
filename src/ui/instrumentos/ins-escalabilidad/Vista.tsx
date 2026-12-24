/**
 * Arriba, lo que rinden los hilos al lado de lo que rendirían si no se estorbaran. Debajo, por qué: lo que se le suma a
 * cada pedido, con los hilos en corro. En la escena de los dos programas, en lugar de eso, en qué se va el tiempo.
 */
import { useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { costeCon, mejorHastaAhora, rinden } from '#dominio/instrumentos/ins-escalabilidad/estado.ts';
import type { Coeficientes, Estado } from '#dominio/instrumentos/ins-escalabilidad/estado.ts';
import { mesaDeLaEscalabilidad } from '#dominio/instrumentos/ins-escalabilidad/instrumento.ts';
import { cifra, coeficiente } from '#dominio/instrumentos/ins-escalabilidad/narracion.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { siSeToca } from '../formas/comun.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { Grafica } from '../formas/Grafica.tsx';
import { Corro } from './Corro.tsx';
import { seriesDe, topeDeCoste, topeDeLoQueRinden } from './curvas.ts';

type Props = PropsDeVista<typeof mesaDeLaEscalabilidad>;
type DeEstado = Pick<Props, 'estado' | 'pieza'>;

/** Lo que dice de una pieza su ficha: aquí no se vuelve a calcular nada. */
const valorDe = (estado: Estado, id: IdPieza): string =>
  mesaDeLaEscalabilidad.motor.examinar(estado, id)?.valor ?? '';

/** Lo que va debajo de la curva, y lo que ocupa con todo lo demás en un teléfono, en `rem`. */
const RESTO = { costes: 13.75, tiempo: 14.5, mandos: 17.25 } as const;
const debajoDe = (escena: string): keyof typeof RESTO => {
  if (escena === 'libre') return 'mandos';
  return escena === 'el-mismo-tiempo' ? 'tiempo' : 'costes';
};

function Rendimiento({ estado, escena, pieza }: DeEstado & Pick<Props, 'escena'>) {
  const debajo = debajoDe(escena);
  const seMueve = debajo === 'mandos';
  const { hasta, hilos } = estado;
  const tope = topeDeLoQueRinden(escena, seMueve);
  const ahora = rinden(estado);
  const mejor = mejorHastaAhora(estado);
  return (
    <Grafica
      series={seriesDe(estado, { tope, entera: seMueve, medidas: 'medidas' })}
      ejeX={{
        // Va en el renglón de debajo, al lado de lo más que han rendido.
        nombre: '',
        // Con cero, el punto de un hilo no cae encima de los números del otro eje.
        desde: 0,
        hasta,
        numeros: hasta > 8 ? [1, 4, 8, 12, 16] : [1, 2, 4, 6, 8],
        escribir: String,
      }}
      ejeY={{ nombre: 'Rinden como tantos hilos', desde: 0, hasta: tope, escribir: cifra }}
      // Con los dos programas nadie se pone de acuerdo con nadie: sumar hilos nunca empeora, y no hay máximo.
      {...(debajo !== 'tiempo' && { rayas: mejor < hilos ? [{ x: mejor, nombre: 'el máximo' }] : [] })}
      punto={{ id: 'rinden', x: hilos, y: ahora, texto: cifra(ahora) }}
      letrasDeY={2}
      resto={RESTO[debajo]}
      pieza={pieza}
      debajo={
        <div className="hilos-pie">
          <p {...pieza('mejor')}>
            Lo más que han rendido: <b data-valor>{valorDe(estado, 'mejor')}</b>
          </p>
          <span>Hilos</span>
        </div>
      }
    />
  );
}

function Coste({
  id,
  nombre,
  mide,
  tope,
  pieza,
  children,
}: Pick<Props, 'pieza'> & {
  readonly id?: IdPieza;
  readonly nombre: string;
  readonly mide: number;
  readonly tope: number;
  readonly children?: ReactNode;
}) {
  const medidas: Medidas = { '--mide': mide / tope };
  return (
    <div className="hilos-coste" {...siSeToca(pieza, id)}>
      {children}
      <span className="hilos-coste__nombre">{nombre}</span>
      <span className="hilos-coste__barra">
        <i className="formas-caja" data-marca={mide === 0 ? 'vacia' : 'usada'} style={medidas} />
        <b {...(id === undefined ? {} : { 'data-valor': '' })}>{cifra(mide)}</b>
      </span>
    </div>
  );
}

/** Lo que cuesta un pedido, en veces lo que cuesta con un hilo solo. Es lo que va debajo de la raya en la ley. */
function Costes({ estado, escena, pieza }: DeEstado & Pick<Props, 'escena'>) {
  const { hilos, kappa, sigma } = estado;
  const { propio, turno, acuerdo } = costeCon(estado, hilos);
  const tope = topeDeCoste(escena);
  return (
    <div className="hilos-costes">
      <p>Lo que cuesta cada pedido</p>
      <Coste nombre="Hacerlo" mide={propio} tope={tope} pieza={pieza} />
      <Coste id="turno" nombre="Esperar turno" mide={turno} tope={tope} pieza={pieza}>
        <Corro hilos={hilos} hablan={sigma === 0 ? 'nadie' : 'uno'} />
      </Coste>
      <Coste id="acuerdo" nombre="Ponerse de acuerdo" mide={acuerdo} tope={tope} pieza={pieza}>
        <Corro hilos={hilos} hablan={kappa === 0 ? 'nadie' : 'todos'} />
      </Coste>
    </div>
  );
}

/** Un renglón por hilo, y a lo largo el tiempo. Lo que no se reparte lo hace uno, y los demás esperan. */
function Tiempo({ estado, pieza }: DeEstado) {
  const { hasta, hilos, sigma, trabajo } = estado;
  const serie = sigma / 1000;
  const medidas: Medidas = {
    '--hasta': hasta,
    '--serie': serie,
    '--reparte': trabajo === 'fijo' ? (1 - serie) / hilos : 1 - serie,
  };
  return (
    <div className="hilos-tiempo" style={medidas}>
      <p>{trabajo === 'fijo' ? 'El trabajo de siempre, repartido' : 'Cada hilo trae su parte'}</p>
      <div className="hilos-tiempo__caja">
        <span {...pieza('turno')}>
          <i className="formas-caja" data-marca="activa" />
        </span>
        <span aria-hidden>
          {Array.from({ length: hilos }, (_, hilo) => (
            <i key={hilo} className="formas-caja" data-marca="usada" />
          ))}
        </span>
      </div>
      <p className="hilos-tiempo__eje">
        <span>uno solo, y luego todos</span> <span>tiempo</span>
      </p>
      <p {...pieza('acuerdo')}>
        Ponerse de acuerdo: <b data-valor>{valorDe(estado, 'acuerdo')}</b>
      </p>
    </div>
  );
}

const MANDOS = [
  { cual: 'sigma', letra: 'σ', id: 'turno', nombre: 'Esperar turno', tope: 500, salto: 5 },
  { cual: 'kappa', letra: 'κ', id: 'acuerdo', nombre: 'Ponerse de acuerdo', tope: 100, salto: 1 },
] as const;

/** Las flechas mueven la tira, y no pasan de una pieza a otra. */
const conSusFlechas = (evento: KeyboardEvent<HTMLInputElement>): void => {
  if (/^(?:Arrow|Home|End|Page)/u.test(evento.key)) evento.stopPropagation();
};

function Mandos({
  estado,
  medio,
  pieza,
  alMover,
  alSoltar,
  actuar,
}: DeEstado &
  Pick<Props, 'medio' | 'actuar'> & {
    readonly alMover: (cual: keyof Coeficientes, a: number) => void;
    readonly alSoltar: () => void;
  }) {
  return (
    <div className="hilos-mandos">
      {MANDOS.map(({ cual, letra, id, nombre, tope, salto }) => (
        <div key={cual}>
          <span {...pieza(id)}>
            <span>{nombre}</span>
            <b>
              {letra} = {coeficiente(estado[cual])}
            </b>
            <span data-valor>{valorDe(estado, id)}</span>
          </span>
          {medio === 'pantalla' && (
            <input
              type="range"
              min={0}
              max={tope}
              step={salto}
              value={estado[cual]}
              disabled={actuar === null}
              aria-label={`${letra}, ${nombre.toLowerCase()}`}
              aria-valuetext={coeficiente(estado[cual])}
              onKeyDown={conSusFlechas}
              onChange={(evento) => {
                alMover(cual, evento.target.valueAsNumber);
              }}
              onPointerUp={alSoltar}
              onKeyUp={alSoltar}
              onBlur={alSoltar}
            />
          )}
        </div>
      ))}
      {medio === 'pantalla' && (
        <button
          type="button"
          className="toque"
          disabled={actuar === null}
          onClick={() => {
            actuar?.({ tipo: 'ajustar' });
          }}
        >
          Que los busque el programa
        </button>
      )}
    </div>
  );
}

function Vista({ estado: elDelMotor, escena, paso, medio, pieza, actuar }: Props) {
  // Mientras se arrastra una tira la curva la sigue, y el cambio se apunta al soltarla: es uno, y no cien.
  const [moviendo, alMover] = useState<Partial<Coeficientes>>({});
  const estado: Estado = { ...elDelMotor, ...moviendo };
  const debajo = debajoDe(escena);
  const alSoltar = (): void => {
    for (const { cual } of MANDOS) {
      const en = estado[cual] - elDelMotor[cual];
      if (en !== 0) actuar?.({ tipo: 'mover', cual, en });
    }
    alMover({});
  };
  return (
    <Dibujo paso={paso}>
      <Rendimiento estado={estado} escena={escena} pieza={pieza} />
      {debajo === 'mandos' ? (
        <Mandos
          estado={estado}
          medio={medio}
          pieza={pieza}
          actuar={actuar}
          alMover={(cual, a) => {
            alMover({ [cual]: a });
          }}
          alSoltar={alSoltar}
        />
      ) : debajo === 'tiempo' ? (
        <Tiempo estado={estado} pieza={pieza} />
      ) : (
        <Costes estado={estado} escena={escena} pieza={pieza} />
      )}
    </Dibujo>
  );
}

export default registrarVista(mesaDeLaEscalabilidad, { Vista });
