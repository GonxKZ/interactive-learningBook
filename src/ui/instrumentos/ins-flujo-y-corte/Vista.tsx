/**
 * Los tubos, tan anchos como lo que cabe por ellos, y dentro el agua que llevan. Una raya va por el último camino que se ha
 * llenado, con una punta en cada tubo, y se ve cuáles recorre al revés. Cuando ya no quedan caminos, otra raya separa los
 * nudos a los que todavía se llega de los demás.
 */
import type { Configuracion } from '#dominio/instrumentos/ins-flujo-y-corte/motor.ts';
import { comoCruza } from '#dominio/instrumentos/ins-flujo-y-corte/flujo.ts';
import { mesaDelFlujo } from '#dominio/instrumentos/ins-flujo-y-corte/instrumento.ts';
import { conAgua } from '#dominio/instrumentos/ins-flujo-y-corte/motor.ts';
import {
  deNudo,
  deTubo,
  escribirCorte,
  escribirLoQueLlega,
  escribirNudo,
  escribirTubo,
} from '#dominio/instrumentos/ins-flujo-y-corte/piezas.ts';
import { cabenEnLaMala, redDe } from '#dominio/instrumentos/ins-flujo-y-corte/red.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { ALTO, ANCHO, CORTES, curva, entre, recta, sitioDe, tubosDe } from './plano.ts';
import type { Punto, TuboDibujado } from './plano.ts';

type Props = PropsDeVista<typeof mesaDelFlujo>;

const si = (vale: boolean): '' | undefined => (vale ? '' : undefined);
const en = ({ x, y }: Punto): Medidas => ({ '--x': x, '--y': y });

/** Una punta que mira hacia donde se va, en grados. */
const Punta = ({
  clase,
  sitio,
  giro,
}: {
  readonly clase: string;
  readonly sitio: Punto;
  readonly giro: number;
}) => (
  <path
    className={clase}
    d="M-.13-.16L.15 0-.13.16Z"
    transform={`translate(${sitio.x} ${sitio.y}) rotate(${giro})`}
  />
);

// — Los tubos ——————————————————————————————————————————————————————————————————————————————————————————

/** De un nudo a otro del último camino. Con el corte a la vista ya no se dibuja. */
function pasosDelCamino({ red, ultimo, lado }: Props['estado']): readonly Pick<TuboDibujado, 'de' | 'a'>[] {
  const nudos = lado === null ? (ultimo?.nudos ?? []) : [];
  return nudos.slice(1).map((nudo, i) => ({ de: sitioDe(red, nudos[i] ?? ''), a: sitioDe(red, nudo) }));
}

function Tuberia({ estado, relacion }: Pick<Props, 'estado' | 'relacion'>) {
  const { red, caben, llevan, ultimo, lado } = estado;
  const tubos = tubosDe(red, caben, llevan);
  const recorridos = lado === null ? (ultimo?.pasos ?? []) : [];
  const alDerecho = new Set(recorridos.flatMap(({ tubo, alReves }) => (alReves ? [] : tubo)));
  return (
    <svg className="red__tubos" viewBox={`0 0 ${ANCHO} ${ALTO[red]}`} aria-hidden="true">
      {tubos.map((tubo) => (
        <g key={tubo.id}>
          <path className="red__borde" d={recta(tubo)} strokeWidth={tubo.ancho + 0.08} />
          <path className="red__hueco" d={recta(tubo)} strokeWidth={tubo.ancho} />
          {tubo.agua > 0 && <path className="red__agua" d={recta(tubo)} strokeWidth={tubo.agua} />}
          {/* Por aquí va lo que viaja. */}
          <path className="red__guia" d={recta(tubo)} {...relacion(tubo.desde, tubo.hacia)} />
        </g>
      ))}
      {tubos.map((tubo) =>
        // En los que el camino recorre al derecho ya está la suya.
        alDerecho.has(tubo.id) ? null : (
          <Punta key={tubo.id} clase="red__sentido" sitio={entre(tubo.de, tubo.a, 0.5)} giro={tubo.giro} />
        ),
      )}
      {pasosDelCamino(estado).map((paso, i) => (
        <g key={i} className="red__camino">
          <path d={recta(paso)} />
          <Punta
            clase="red__punta"
            sitio={entre(paso.de, paso.a, 0.7)}
            giro={(Math.atan2(paso.a.y - paso.de.y, paso.a.x - paso.de.x) * 180) / Math.PI}
          />
        </g>
      ))}
      {lado !== null && <path className="red__corte" d={curva(CORTES[red])} />}
    </svg>
  );
}

// — Los nudos y lo que lleva cada tubo ——————————————————————————————————————————————————————————————————

/** La presa y las casas, en los dos extremos de la red del agua. */
const ICONOS: Readonly<Partial<Record<string, string>>> = {
  Presa: 'M1 5q2-2 4 0t4 0 4 0 4 0M1 9q2-2 4 0t4 0 4 0 4 0M19 1h4l3 11h-7Z',
  Villa: 'M2 12V6l4-4 4 4v6ZM11 12V8l3-3 3 3v4ZM18 12V5l4-4 4 4v7Z',
};

function Nudo({ estado, nudo, pieza }: Pick<Props, 'estado' | 'pieza'> & { readonly nudo: string }) {
  const { red, lado } = estado;
  const icono = ICONOS[nudo];
  return (
    <span
      className="red__nudo"
      data-lado={lado === null ? undefined : lado.includes(nudo) ? 'origen' : 'destino'}
      style={en(sitioDe(red, nudo))}
      {...pieza(deNudo(nudo))}
    >
      {icono !== undefined && (
        <svg className="red__icono" viewBox="0 0 27 13" aria-hidden="true">
          <path d={icono} />
        </svg>
      )}
      <b>{nudo}</b> <small data-valor>{escribirNudo(estado, nudo)}</small>
    </span>
  );
}

function Red({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const { red, caben, llevan, lado, ultimo } = estado;
  const medidas: Medidas = { '--alto': ALTO[red] };
  const tocados = new Set(ultimo?.pasos.map(({ tubo }) => tubo));
  return (
    <div className="red__plano" style={medidas}>
      <Tuberia estado={estado} relacion={relacion} />
      {tubosDe(red, caben, llevan).map(({ id, rotulo }) => (
        <span
          key={id}
          className="red__lleva"
          data-tocado={si(lado === null && tocados.has(id))}
          data-cruza={(lado === null ? null : comoCruza(conAgua(estado), id, lado)) ?? undefined}
          style={en(rotulo)}
          {...pieza(deTubo(id))}
        >
          <b data-valor>{escribirTubo(estado, id)}</b>
        </span>
      ))}
      {redDe(red).nudos.map((nudo) => (
        <Nudo key={nudo} estado={estado} nudo={nudo} pieza={pieza} />
      ))}
    </div>
  );
}

const Vista = ({ estado, paso, pieza, relacion }: Props) => (
  <Dibujo paso={paso} mira="[data-tocado]">
    <div className="red">
      <Red estado={estado} pieza={pieza} relacion={relacion} />
      <div className="red__cuentas">
        <p {...pieza('llega')}>
          llegan: <b data-valor>{escribirLoQueLlega(estado)}</b>
        </p>
        <p {...pieza('corte')}>
          por el corte: <b data-valor>{escribirCorte(estado)}</b>
        </p>
      </div>
    </div>
  </Dibujo>
);

/** Los litros van de nudo en nudo. */
const viajes = ({ sucesos }: Pick<Props, 'sucesos'>): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'llena') return [];
    const { nudos, cuanto } = suceso.camino;
    const cuantos = nudos.length - 1;
    return nudos.slice(1).map((nudo, i) => ({
      desde: deNudo(nudos[i] ?? ''),
      hacia: deNudo(nudo),
      que: String(cuanto),
      tramo: [i / cuantos, (i + 1) / cuantos],
    }));
  });

// — Lo que se puede cambiar ————————————————————————————————————————————————————————————————————————————

const [FUERA, MEDIO] = [[5, 10, 25, 50] as const, [1, 5, 10, 25] as const];
const litros = (cuantos: number): string => (cuantos === 1 ? '1 litro' : `${cuantos} litros`);
const opciones = (cuales: readonly number[]) =>
  cuales.map((uno) => ({ valor: String(uno), rotulo: litros(uno) }));
const fueraDe = ({ caben }: Configuracion): number => caben[0] ?? FUERA[0];
const medioDe = ({ caben }: Configuracion): number => caben[2] ?? MEDIO[0];

export default registrarVista(mesaDelFlujo, {
  Vista,
  viajes,
  ajustables: ['libre'],
  ajustes: [
    {
      clase: 'elegir',
      id: 'fuera',
      rotulo: 'En cada tubo de fuera caben',
      opciones: opciones(FUERA),
      leer: (configuracion) => String(fueraDe(configuracion)),
      poner: (configuracion, valor) => ({
        ...configuracion,
        caben: cabenEnLaMala(
          FUERA.find((uno) => String(uno) === valor) ?? fueraDe(configuracion),
          medioDe(configuracion),
        ),
      }),
    },
    {
      clase: 'elegir',
      id: 'medio',
      rotulo: 'En el de en medio',
      opciones: opciones(MEDIO),
      leer: (configuracion) => String(medioDe(configuracion)),
      poner: (configuracion, valor) => ({
        ...configuracion,
        caben: cabenEnLaMala(
          fueraDe(configuracion),
          MEDIO.find((uno) => String(uno) === valor) ?? medioDe(configuracion),
        ),
      }),
    },
    {
      clase: 'elegir',
      id: 'elige',
      rotulo: 'Si no eliges tú, se coge',
      opciones: [
        { valor: 'el-mas-largo', rotulo: 'el más largo' },
        { valor: 'el-mas-corto', rotulo: 'el más corto' },
      ],
      leer: ({ elige }) => elige,
      poner: (configuracion, valor): Configuracion => ({
        ...configuracion,
        elige: valor === 'el-mas-corto' ? 'el-mas-corto' : 'el-mas-largo',
      }),
    },
  ],
});
