/**
 * Los ejemplos son puntos y cada expresión es una curva. Las que se prueban en un paso salen juntas, en gris, y la que
 * se encuentra es la primera que pasa por todos los puntos. La que se quería va en línea discontinua.
 */
import { useState } from 'react';
import { CANDIDATAS, calcular } from '#dominio/instrumentos/ins-sintetizar-una-expresion-de-l/expresion.ts';
import { mesaDeSintesis } from '#dominio/instrumentos/ins-sintetizar-una-expresion-de-l/instrumento.ts';
import { COMPROBADOS, motor } from '#dominio/instrumentos/ins-sintetizar-una-expresion-de-l/motor.ts';
import { escritor } from '#dominio/texto/numeros.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import type { Medidas } from '../formas/comun.ts';
import {
  EQUIS,
  LADO,
  altoDe,
  alturaDe,
  anchuraDe,
  curvaDe,
  enLaRegla,
  hazDe,
  marcasDe,
  POR_LARGO,
} from './curvas.ts';
import type { Alto } from './curvas.ts';

type Props = PropsDeVista<typeof mesaDeSintesis>;

const entero = escritor({ maximumFractionDigits: 0 });

function Ejemplos({ estado: { ejemplos }, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  return (
    <div className="sintesis__ejemplos" {...pieza('ejemplos')}>
      <span>Ejemplos</span>
      {ejemplos.map(({ x, sale }) => (
        <span key={x} className="formas-caja" {...pieza(`ejemplos/${x < 0 ? `menos-${-x}` : String(x)}`)}>
          <code>{entero(x)}</code> → <b data-valor>{entero(sale)}</b>
        </span>
      ))}
    </div>
  );
}

function Probadas({ estado: { probadas }, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const medidas: Medidas = { '--van': enLaRegla(probadas) };
  let hasta = 0;
  return (
    <div className="sintesis__probadas">
      <i {...relacion('ejemplos', 'candidatas')} />
      <div {...pieza('candidatas')}>
        <p>
          <b data-valor>{entero(probadas)}</b> probadas de {entero(CANDIDATAS.length)}
        </p>
        <div className="sintesis__regla" style={medidas} aria-hidden="true">
          {POR_LARGO.map((cuantas, lugar) => {
            const desde = enLaRegla(hasta);
            hasta += cuantas;
            const suya: Medidas = { '--desde': desde, '--largo': enLaRegla(hasta) - desde };
            return (
              <span key={cuantas} style={suya}>
                {lugar + 1}
                {lugar === POR_LARGO.length - 1 && <i> datos</i>}
              </span>
            );
          })}
        </div>
      </div>
      <i {...relacion('candidatas', 'encontrada')} />
    </div>
  );
}

function Encontrada({
  estado: { encontrada, revision },
  pieza,
  valor,
}: Pick<Props, 'estado' | 'pieza'> & {
  readonly valor: string;
}) {
  return (
    <div className="sintesis__encontrada" {...pieza('encontrada')}>
      <p>
        <i />
        <b data-valor>{valor}</b>
      </p>
      {revision === null ? (
        <p data-falta="">
          {encontrada === null ? 'Se queda la primera que acierte' : 'Acierta todos los ejemplos'}
        </p>
      ) : (
        <p {...pieza('encontrada/revision')}>
          Coincide en <b data-valor>{entero(revision.coinciden)}</b> de {entero(COMPROBADOS)}
        </p>
      )}
    </div>
  );
}

const sitioDe = (x: number, y: number, alto: Alto): Medidas => ({
  '--x': anchuraDe(x),
  '--y': alturaDe(y, alto),
});

function Plano({
  estado,
  anterior,
  elegido,
  elegir,
}: Pick<Props, 'estado' | 'anterior'> & {
  readonly elegido: number;
  readonly elegir: ((x: number) => void) | null;
}) {
  const { objetivo, ejemplos, encontrada, revision, probadas } = estado;
  const alto = altoDe(objetivo);
  const antes = anterior === null || anterior.probadas > probadas ? probadas : anterior.probadas;
  const distinto = encontrada === null ? null : (revision?.distinto ?? null);
  const medidas: Medidas = { '--cuantas': EQUIS.length };
  const falla: Medidas | null =
    encontrada === null || distinto === null || Math.abs(distinto) > LADO
      ? null
      : {
          ...sitioDe(distinto, calcular(objetivo, distinto), alto),
          '--suya': alturaDe(calcular(encontrada, distinto), alto),
        };
  return (
    <div className="sintesis__plano" style={medidas}>
      <div>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {marcasDe(alto).map((y) => (
            <path
              key={y}
              className="sintesis__raya"
              data-cero={y === 0 ? '' : undefined}
              d={`M0 ${((1 - alturaDe(y, alto)) * 100).toFixed(1)}h100`}
            />
          ))}
          <path className="sintesis__raya" data-cero="" d={`M${anchuraDe(0) * 100} 0v100`} />
          <path className="sintesis__haz" d={hazDe(CANDIDATAS.slice(antes, probadas), alto)} />
          <path className="sintesis__objetivo" d={curvaDe(objetivo, alto)} />
          {encontrada !== null && <path className="sintesis__suya" d={curvaDe(encontrada, alto)} />}
        </svg>
        {ejemplos.map(({ x, sale }) =>
          Math.abs(x) > LADO ? null : (
            <i key={x} className="sintesis__punto" style={sitioDe(x, sale, alto)} />
          ),
        )}
        {falla !== null && <i className="sintesis__falla" style={falla} />}
        {elegir !== null && (
          <input
            type="range"
            min={-LADO}
            max={LADO}
            value={elegido}
            aria-label="Con qué número"
            onKeyDown={(evento) => {
              if (/^(?:Arrow|Home|End|Page)/u.test(evento.key)) evento.stopPropagation();
            }}
            onChange={(evento) => {
              elegir(evento.target.valueAsNumber);
            }}
          />
        )}
      </div>
      <p className="sintesis__leyenda">la que se quiere</p>
      <p aria-hidden="true">
        {EQUIS.map((x) => (
          <small key={x}>{entero(x)}</small>
        ))}
      </p>
      <p aria-hidden="true">
        {marcasDe(alto).map((y) => (
          <small key={y} style={sitioDe(0, y, alto)}>
            {entero(y)}
          </small>
        ))}
      </p>
    </div>
  );
}

function Vista({ estado, anterior, medio, paso, pieza, relacion, actuar }: Props) {
  const [elegido, elegir] = useState(2);
  const esta = estado.ejemplos.some(({ x }) => x === elegido);
  const accion = { tipo: esta ? 'quita' : 'ejemplo', x: elegido } as const;
  return (
    <Dibujo paso={paso}>
      <Ejemplos estado={estado} pieza={pieza} />
      <Probadas estado={estado} pieza={pieza} relacion={relacion} />
      <Encontrada
        estado={estado}
        pieza={pieza}
        valor={(motor.examinar(estado, 'encontrada')?.valor ?? '').replaceAll('`', '')}
      />
      <Plano estado={estado} anterior={anterior} elegido={elegido} elegir={actuar === null ? null : elegir} />
      {medio === 'pantalla' && (
        <p className="sintesis__manda">
          {actuar !== null && (
            <button
              type="button"
              className="toque"
              onClick={() => {
                actuar(accion);
              }}
            >
              {motor.describir(accion, estado)}
            </button>
          )}
        </p>
      )}
    </Dibujo>
  );
}

export default registrarVista(mesaDeSintesis, { Vista });
