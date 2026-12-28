/**
 * La rueda de los números: un disco con una marca por patrón y dos coronas que los leen, una sin signo y otra con él.
 *
 * Cada corona está cortada donde se rompe su orden. De cada corte sale un hilo hasta la bandera que decide, y la aguja
 * gira tanto como avanza la cuenta.
 */
import type { CSSProperties } from 'react';
import type { mesaDeEnteros } from '#dominio/laboratorios/lab01/enteros/mesa.ts';
import { hexadecimal } from '#dominio/laboratorios/lab01/comun/bits.ts';
import type { Bandera } from '#dominio/laboratorios/lab01/enteros/maquina.ts';
import { ruedaDe } from '#dominio/laboratorios/lab01/enteros/piezas.ts';
import { motorDeEnteros } from '#dominio/laboratorios/lab01/enteros/motor.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { arcoDe, coronasDe, puntoEn, recorridoDe } from './geometria.ts';
import type { Punto, Rotulo } from './geometria.ts';

type Props = Pick<PropsDeVista<typeof mesaDeEnteros>, 'estado' | 'anterior' | 'paso' | 'pieza' | 'relacion'>;

/** Los radios, con la rueda de 200 de lado. */
const RADIO = { borde: 99, fuera: 88, marcas: [77, 70], dentro: 58, hueco: 47, arco: 73.5 } as const;

const colocado = ({ x, y }: Punto): CSSProperties & Readonly<Record<`--${string}`, string>> => ({
  '--x': `${String(x / 2)}%`,
  '--y': `${String(y / 2)}%`,
});

const raya = (giro: number, desde: number, hasta: number): string => {
  const [una, otra] = [puntoEn(giro, desde), puntoEn(giro, hasta)];
  return `M${String(una.x)} ${String(una.y)}L${String(otra.x)} ${String(otra.y)}`;
};

/** Una marca cada cuatro patrones, y más larga en los que llevan número. */
const MARCAS = Array.from({ length: 64 }, (_, cual) =>
  raya(cual / 64, RADIO.marcas[1], cual % 8 === 0 ? RADIO.marcas[0] : RADIO.marcas[0] - 3),
).join('');

interface PropsDeNumeros {
  readonly rotulos: readonly Rotulo[];
  readonly radio: number;
  /** Cuánto hueco pide cada uno: en una rueda pequeña solo se quedan los que caben. */
  readonly rangoDe: (giro: number) => 'siempre' | 'medio' | 'cuarto' | 'octavo';
}

function Numeros({ rotulos, radio, rangoDe }: PropsDeNumeros) {
  return rotulos.map(({ giro, texto }) => (
    <span
      key={giro}
      className="enteros__numero"
      data-rango={rangoDe(giro)}
      style={colocado(puntoEn(giro, radio))}
    >
      {texto}
    </span>
  ));
}

const escribirBandera = (valor: Bandera): string => (valor === 'indefinida' ? '?' : String(valor));

/** Por dónde va el hilo de cada corte a cada bandera, en las unidades de la rueda. */
const HILOS: Readonly<Record<string, string>> = {
  'rueda/costura-sin-signo banderas/cf': 'M100 1C130 -9 180 -8 205 12',
  'rueda/costura-sin-signo banderas/of': 'M100 1C170 -14 222 60 212 172',
  'rueda/costura-con-signo banderas/of': 'M100 199C130 209 180 208 205 188',
  'rueda/costura-con-signo banderas/cf': 'M100 199C170 214 222 140 212 28',
};

function Hilos({ estado, relacion }: Pick<Props, 'estado' | 'relacion'>) {
  const costuras = ['rueda/costura-sin-signo', 'rueda/costura-con-signo'] as const;
  return costuras.flatMap((costura) =>
    (motorDeEnteros.examinar(estado, costura)?.relaciones ?? []).map(({ hacia }) => (
      <path
        key={`${costura} ${hacia}`}
        className="enteros__hilo"
        d={HILOS[`${costura} ${hacia}`]}
        {...relacion(costura, hacia)}
      />
    )),
  );
}

export function Rueda({ estado, anterior, paso, pieza, relacion }: Props) {
  const { anchura, marca, vueltas, cruzadaConSigno } = ruedaDe(estado);
  const { fuera, dentro, corteSinSigno, corteConSigno } = coronasDe(anchura);
  const recorrido = recorridoDe(anterior, estado);
  const arco = arcoDe(recorrido, RADIO.arco);
  const arriba = Math.cos(2 * Math.PI * recorrido.hasta) >= 0;
  const giros: CSSProperties & Readonly<Record<`--${string}`, number>> = {
    '--este': paso,
    '--desde': recorrido.desde,
    '--hasta': recorrido.hasta,
  };
  const enteras = vueltas === null ? 0n : vueltas < 0n ? -vueltas : vueltas;
  return (
    <div className="enteros__marco">
      <div className="enteros__montaje">
        <div className="enteros__rueda" style={giros} {...pieza('rueda')}>
          <svg className="enteros__disco" viewBox="0 0 200 200" aria-hidden="true">
            <circle className="enteros__corona" cx="100" cy="100" r={RADIO.borde} />
            <circle className="enteros__carril-de-marcas" cx="100" cy="100" r={RADIO.arco} />
            <path className="enteros__marcas" d={MARCAS} />
            {arco !== null && <path className="enteros__arco" d={arco} />}
            <circle className="enteros__hueco" cx="100" cy="100" r={RADIO.hueco} />
            <path className="enteros__punta enteros__gira" d="M100 23.5L95.5 32.5H104.5Z" />
            <path className="enteros__corte" d={raya(0, RADIO.marcas[0], RADIO.borde)} />
            <path className="enteros__corte" d={raya(0.5, RADIO.hueco, RADIO.marcas[1])} />
            <Hilos estado={estado} relacion={relacion} />
          </svg>
          <Numeros
            rotulos={fuera}
            radio={RADIO.fuera}
            rangoDe={(giro) => {
              if (giro % 0.25 !== 0) return 'octavo';
              if (giro === 0.5) return 'siempre';
              return anchura === 8 || giro === 0.25 ? 'medio' : 'cuarto';
            }}
          />
          <Numeros
            rotulos={dentro}
            radio={RADIO.dentro}
            rangoDe={(giro) => (giro === 0 ? 'siempre' : anchura === 8 ? 'octavo' : 'cuarto')}
          />
          <span
            className="enteros__costura enteros__costura--arriba"
            data-cruzada={vueltas !== null && vueltas !== 0n ? '' : undefined}
            style={colocado(puntoEn(0, RADIO.fuera))}
            {...pieza('rueda/costura-sin-signo')}
          >
            <span>{corteSinSigno[0]}</span>
            <span>{corteSinSigno[1]}</span>
          </span>
          <span
            className="enteros__costura enteros__costura--abajo"
            data-cruzada={cruzadaConSigno === true ? '' : undefined}
            style={colocado(puntoEn(0.5, RADIO.dentro))}
            {...pieza('rueda/costura-con-signo')}
          >
            <span>{corteConSigno[1]}</span>
            <span>{corteConSigno[0]}</span>
          </span>
          <span className="enteros__aguja" data-lado={arriba ? 'arriba' : 'abajo'} {...pieza('rueda/aguja')}>
            <svg className="enteros__gira" viewBox="0 0 94 94" aria-hidden="true">
              <path d="M47 1L50 47H44Z" />
              <circle cx="47" cy="47" r="4" />
            </svg>
            <span className="enteros__patron" data-anchura={anchura}>
              <b data-valor>
                {anchura > 16 ? hexadecimal(marca, anchura).slice(2) : hexadecimal(marca, anchura)}
              </b>
              {enteras > 1n && <small>{`${String(enteras)} vueltas`}</small>}
            </span>
          </span>
        </div>
        <Pestana estado={estado} pieza={pieza} cual="cf" />
        <Pestana estado={estado} pieza={pieza} cual="of" />
      </div>
    </div>
  );
}

function Pestana({ estado, pieza, cual }: Pick<Props, 'estado' | 'pieza'> & { readonly cual: 'cf' | 'of' }) {
  const valor = estado.banderas[cual];
  return (
    <span
      className={`enteros__bandera enteros__bandera--${cual}`}
      data-valor-de={valor}
      {...pieza(`banderas/${cual}`)}
    >
      <span>{cual.toUpperCase()}</span>
      <b data-valor>{escribirBandera(valor)}</b>
    </span>
  );
}

/** Los otros dos bits de RFLAGS, que solo miran el resultado. */
export function Sellos({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  return (
    <div className="enteros__sellos" {...pieza('banderas')}>
      {(['sf', 'zf'] as const).map((cual) => (
        <span
          key={cual}
          className="enteros__bandera"
          data-valor-de={estado.banderas[cual]}
          {...pieza(`banderas/${cual}`)}
        >
          <span>{cual.toUpperCase()}</span>
          <b data-valor>{escribirBandera(estado.banderas[cual])}</b>
        </span>
      ))}
    </div>
  );
}
