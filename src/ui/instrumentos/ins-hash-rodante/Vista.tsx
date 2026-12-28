/**
 * La fila de cifras, con la ventana que corre por encima, y la rueda de los restos, con una aguja que gira lo que dice
 * cada cuenta. Los restos que ya han salido se quedan debajo de su sitio y alrededor de la rueda.
 */
import type { CSSProperties } from 'react';
import { mesaDelHash } from '#dominio/instrumentos/ins-hash-rodante/instrumento.ts';
import {
  BASE,
  buscadoDe,
  cuantosSitios,
  idDeCifra,
  idDeSitio,
  numeroDe,
} from '#dominio/instrumentos/ins-hash-rodante/motor.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import { LADO, RADIO, agujaDe, cunaDe, cuentasDe, ejeDe, giroDe, marcasDe, puntosDe } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDelHash>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;

const medidas = (suyas: Medidas): Medidas => suyas;

const si = (condicion: boolean): '' | undefined => (condicion ? '' : undefined);

/** Dónde está dibujada la ventana. Mientras se corrige el resto, la cifra que sale ya no está dentro. */
const primeraDentro = ({ fase, sitio }: Props['estado']): number =>
  fase === 'correr' || fase === 'meter' ? sitio + 1 : sitio;

function Fila({ estado, anterior, pieza }: Pick<Props, 'estado' | 'anterior' | 'pieza'>) {
  const { configuracion, sitio, sitios } = estado;
  const { texto, patron } = configuracion;
  const primera = primeraDentro(estado);
  return (
    <div className="rodar-fila">
      <div className="rodar-cifras">
        <i
          className="rodar-ventana"
          aria-hidden
          style={medidas({ '--sitio': sitio, '--antes': anterior?.sitio ?? sitio })}
        />
        {Array.from(texto, (cifra, lugar) => (
          <span
            key={lugar}
            data-dentro={si(lugar >= primera && lugar < sitio + patron.length)}
            data-ha-salido={si(lugar < primera)}
            {...pieza(idDeCifra(lugar))}
          >
            {cifra}
          </span>
        ))}
      </div>
      <div className="rodar-restos">
        {Array.from({ length: cuantosSitios(configuracion) }, (_, lugar) => {
          const suyo = sitios[lugar];
          return (
            <span
              key={lugar}
              data-hallazgo={suyo?.hallazgo}
              data-ultimo={si(lugar === sitios.length - 1)}
              {...pieza(idDeSitio(lugar))}
            >
              {suyo === undefined ? '·' : suyo.resto}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function Rueda({ estado, anterior, pieza }: Pick<Props, 'estado' | 'anterior' | 'pieza'>) {
  const { divisor } = estado.configuracion;
  const [desde, hasta] = giroDe(estado, anterior);
  return (
    <div
      className="rodar-rueda"
      data-coincide={si(estado.resto === buscadoDe(estado.configuracion))}
      {...pieza('resto')}
    >
      <svg viewBox={`0 0 ${String(LADO)} ${String(LADO)}`} aria-hidden focusable="false">
        <circle className="rodar-borde" cx={LADO / 2} cy={LADO / 2} r={RADIO} />
        <g className="rodar-aguja" style={medidas({ '--desde': desde, '--hasta': hasta })}>
          <polygon points={agujaDe(divisor)} />
          <circle cx={LADO / 2} cy={LADO / 2 - RADIO} r={4.5} />
        </g>
        <circle className="rodar-eje" cx={LADO / 2} cy={LADO / 2} r={ejeDe(divisor)} />
        {marcasDe(divisor).map(({ resto, dentro, fuera, numero }) => (
          <g key={resto}>
            <line x1={dentro.x} y1={dentro.y} x2={fuera.x} y2={fuera.y} />
            {numero === null ? null : (
              <text x={numero.x} y={numero.y}>
                {resto}
              </text>
            )}
          </g>
        ))}
        <polygon className="rodar-cuna" points={cunaDe(estado)} />
        {puntosDe(estado).map(({ x, y, hallazgo }, i) => (
          <circle key={i} className="rodar-punto" data-hallazgo={hallazgo} cx={x} cy={y} r={2.6} />
        ))}
      </svg>
      <b data-valor>{estado.resto}</b>
    </div>
  );
}

function Cuentas({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { sale, entra, peso, ahora } = cuentasDe(estado);
  return (
    <div className="rodar-cuentas">
      <p {...pieza('numero')}>
        <span>en la ventana</span>
        <b data-valor>{numeroDe(estado)}</b>
      </p>
      <p data-ahora={si(ahora === 'sale')}>
        <span>sale el {sale}</span>
        <b>
          −{sale} × <em {...pieza('peso')}>{peso}</em>
        </b>
      </p>
      <p data-ahora={si(ahora === 'corre')}>
        <span>se corre todo</span>
        <b>× {BASE}</b>
      </p>
      <p data-ahora={si(ahora === 'entra')}>
        <span>entra el {entra}</span>
        <b>+{entra}</b>
      </p>
      <p className="rodar-buscado" {...pieza('buscado')}>
        <span>{estado.configuracion.patron} deja</span>
        <b data-valor>{buscadoDe(estado.configuracion)}</b>
      </p>
    </div>
  );
}

function Vista({ estado, anterior, pieza, paso, medio }: Props) {
  const { texto, patron, divisor } = estado.configuracion;
  return (
    <div
      className="rodar"
      data-medio={medio}
      style={medidas({ '--letras': texto.length, '--largo': patron.length, '--este-paso': paso })}
    >
      <Fila estado={estado} anterior={anterior} pieza={pieza} />
      <p className="rodar-pie">lo que sobra al dividir entre {divisor}</p>
      <div className="rodar-abajo">
        <Rueda estado={estado} anterior={anterior} pieza={pieza} />
        <Cuentas estado={estado} pieza={pieza} />
      </div>
    </div>
  );
}

export default registrarVista(mesaDelHash, { Vista, ajustes });
