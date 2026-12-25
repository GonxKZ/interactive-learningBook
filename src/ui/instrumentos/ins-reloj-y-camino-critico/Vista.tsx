/**
 * Una suma en columnas, como las de papel, que vuelve a empezar cada vez que sube el reloj. El acarreo va de una cifra a
 * la siguiente, y las que todavía no han acabado están a rayas. Arriba, el reloj da una vuelta por periodo, con el trozo
 * en el que se está sumando lleno: si llega a lo rayado, el registro copia una suma a medias. Abajo, todas las vueltas.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { flancosDe } from '#dominio/instrumentos/ins-reloj-y-camino-critico/flancos.ts';
import { mesaDelReloj } from '#dominio/instrumentos/ins-reloj-y-camino-critico/instrumento.ts';
import {
  estaSumando,
  PASOS_DE_ANTELACION,
  porCambiar,
} from '#dominio/instrumentos/ins-reloj-y-camino-critico/motor.ts';
import type { Accion, Estado } from '#dominio/instrumentos/ins-reloj-y-camino-critico/motor.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import { Cronograma } from '../cronograma/Cronograma.tsx';
import type { Senal, Ventana } from '../cronograma/Cronograma.tsx';
import { tramosLlenos } from '../cronograma/tramos.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { arco, rayas } from './esfera.ts';
import { columnasDe, comoVa, laEsfera, notasDe } from './textos.ts';

type Props = PropsDeVista<typeof mesaDelReloj>;

/** El dato no puede cambiar desde antes del flanco hasta que se retira el permiso del primer latch, un paso después. */
const alrededorDe = (flanco: number): Pick<Ventana, 'desde' | 'hasta'> => ({
  desde: flanco - PASOS_DE_ANTELACION,
  hasta: flanco + 1,
});

/* — El reloj ——————————————————————————————————————————————————————————————————————— */

const ANILLO = { dentro: 19, medio: 24, fuera: 29 } as const;

function Reloj({ estado, paso, pieza }: Pick<Props, 'estado' | 'paso' | 'pieza'>) {
  const { periodo, fase, sumando } = laEsfera(estado);
  const medidas: Medidas = {
    // La aguja va de un paso al siguiente, y al subir el reloj no retrocede.
    '--va': `calc((${fase - 1} + clamp(0, var(--paso, ${paso}) - ${Math.max(0, paso - 1)}, 1)) / ${periodo})`,
  };
  return (
    <span
      className="reloj__esfera"
      data-arriba={estado.bits['reloj'] === 1 ? '' : undefined}
      {...pieza('reloj')}
    >
      <svg viewBox="-32 -32 64 64" style={medidas}>
        <circle className="reloj__fondo" r={ANILLO.dentro} />
        <circle className="reloj__pista" r={ANILLO.medio} />
        {tramosLlenos(sumando).map((tramo) => (
          <path key={tramo.desde} className="reloj__lleno" d={arco(tramo, periodo, ANILLO.medio)} />
        ))}
        <path
          className="reloj__rayas"
          d={rayas(alrededorDe(periodo), periodo, [ANILLO.dentro, ANILLO.fuera], 3)}
        />
        <circle className="reloj__borde" r={ANILLO.dentro} />
        <circle className="reloj__borde" r={ANILLO.fuera} />
        <path className="reloj__aguja" d="M-3-11.5 0-18.5 3-11.5Z" />
        <text className="reloj__quedan">{periodo - fase}</text>
      </svg>
    </span>
  );
}

/* — La cuenta —————————————————————————————————————————————————————————————————————— */

/** Las cifras de un número, de la que más pesa a la que menos, que es como se escriben. */
const deIzquierdaADerecha = (cifras: number): readonly number[] =>
  Array.from({ length: cifras }, (_, i) => cifras - 1 - i);

interface PropsDeCifra {
  readonly id: IdPieza;
  readonly bit: number;
  readonly pendiente: boolean;
  /** Lo que le pasa a la siguiente. El registro no pasa nada. */
  readonly acarreo?: number;
  readonly pieza: Props['pieza'];
}

function Cifra({ id, bit, pendiente, acarreo, pieza }: PropsDeCifra) {
  return (
    <span
      className="reloj__cifra"
      data-lleno={bit === 1 ? '' : undefined}
      data-pendiente={pendiente ? '' : undefined}
      {...pieza(id)}
    >
      <b data-valor>{bit}</b>
      {acarreo !== undefined && (
        <svg className="reloj__acarreo" data-lleno={acarreo === 1 ? '' : undefined} viewBox="0 0 10 12">
          <path d="M8.5 1.5 1.5 6 8.5 10.5Z" />
        </svg>
      )}
    </span>
  );
}

function Cuenta({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const { cifras, bits, lista, paso, periodo } = estado;
  const sitios = deIzquierdaADerecha(cifras);
  const pendientes = porCambiar(estado);
  const numero = (nombre: (cifra: number) => string): number =>
    sitios.reduce((suma, cifra) => suma * 2 + (bits[nombre(cifra)] ?? 0), 0);
  const guardada = (cifra: number): string => `r${cifra}/segundo/q`;
  const actual = Math.floor(paso / periodo);
  return (
    <div className="reloj__cuenta banco__desliza">
      <div className="reloj__renglon" {...pieza('registro')}>
        <span className="reloj__nombre">registro</span>
        <b className="reloj__valor" data-valor>
          {numero(guardada)}
        </b>
        <span className="reloj__cifras">
          {sitios.map((cifra) => (
            <Cifra
              key={cifra}
              id={`registro/cifra-${cifra}`}
              bit={bits[guardada(cifra)] ?? 0}
              pendiente={pendientes.has(`registro/cifra-${cifra}`)}
              pieza={pieza}
            />
          ))}
        </span>
      </div>
      <div className="reloj__renglon" {...pieza('dato')}>
        <span className="reloj__nombre">más el dato</span>
        <span className="reloj__lista">
          {lista.map((dato, lugar) => (
            <i
              key={`dato-${lugar + 1}`}
              data-actual={lugar === actual ? '' : undefined}
              data-pasado={lugar < actual ? '' : undefined}
            >
              {dato}
            </i>
          ))}
        </span>
        <span className="reloj__cifras">
          {sitios.map((cifra) => (
            <span key={cifra} className="reloj__cifra" data-lleno={bits[`b${cifra}`] === 1 ? '' : undefined}>
              <b>{bits[`b${cifra}`] ?? 0}</b>
            </span>
          ))}
        </span>
      </div>
      <div className="reloj__renglon reloj__suma" {...pieza('sumador')}>
        <span className="reloj__nombre">sale del sumador</span>
        <b className="reloj__valor" data-valor>
          {numero((cifra) => `suma${cifra}`)}
        </b>
        <span className="reloj__cifras">
          {sitios.map((cifra) => (
            <Cifra
              key={cifra}
              id={`sumador/cifra-${cifra}`}
              bit={bits[`suma${cifra}`] ?? 0}
              pendiente={pendientes.has(`sumador/cifra-${cifra}`)}
              acarreo={bits[`acarreo${cifra}`] ?? 0}
              pieza={pieza}
            />
          ))}
        </span>
      </div>
      {/* Lo que sale vuelve al registro cuando sube el reloj. */}
      <i
        className="reloj__vuelta"
        data-copia={paso > 0 && paso % periodo === 0 ? '' : undefined}
        {...relacion('sumador', 'registro')}
      />
    </div>
  );
}

/* — Todas las vueltas —————————————————————————————————————————————————————————————— */

function senalesDe(estado: Estado, columnas: number): readonly Senal[] {
  const { periodo, bits, historia } = estado;
  const tarde = new Set(flancosDe(estado).flatMap(({ paso, aTiempo }) => (aTiempo ? [] : [paso])));
  const flancos = Array.from({ length: Math.floor((columnas - 1) / periodo) }, (_, i) => (i + 1) * periodo);
  return [
    { nombre: 'reloj', llena: [...historia.map(({ reloj }) => reloj === 1), bits['reloj'] === 1] },
    {
      nombre: 'sumando',
      llena: [...historia.map(({ sumando }) => sumando), estaSumando(estado)],
      ventanas: flancos.map((flanco) => ({ ...alrededorDe(flanco), mal: tarde.has(flanco) })),
    },
  ];
}

function Vista({ estado, configuracion, paso, pieza, relacion }: Props) {
  const [reloj, suma] = comoVa(estado);
  const columnas = columnasDe(configuracion);
  const medidas: Medidas = { '--cifras': estado.cifras };
  return (
    <div className="reloj" style={medidas}>
      <Dibujo paso={paso}>
        <div className="reloj__cabeza">
          <Reloj estado={estado} paso={paso} pieza={pieza} />
          <p className="reloj__dice">
            <span>{reloj}</span> <span>{suma}</span>
          </p>
        </div>
        <Cuenta estado={estado} pieza={pieza} relacion={relacion} />
        <Cronograma
          senales={senalesDe(estado, columnas)}
          columnas={columnas}
          notas={{ nombre: 'guarda', cuales: notasDe(estado) }}
          dice={`El reloj y el sumador hasta el paso ${estado.paso}, con lo que ha guardado el registro en cada flanco`}
        />
      </Dibujo>
    </div>
  );
}

export default registrarVista(mesaDelReloj, {
  Vista,
  viajes: ({ sucesos, anterior, estado }) => {
    if (!sucesos.some((suceso) => suceso.tipo === 'avanza' && suceso.pasos === 1)) return [];
    const { cifras, bits, paso, periodo } = estado;
    const lugares = deIzquierdaADerecha(cifras);
    const acarreos = lugares.flatMap((cifra): readonly Viaje[] => {
      const seLleva = bits[`acarreo${cifra}`] ?? 0;
      if (cifra === cifras - 1 || seLleva === anterior.bits[`acarreo${cifra}`]) return [];
      return [{ desde: `sumador/cifra-${cifra}`, hacia: `sumador/cifra-${cifra + 1}`, que: String(seLleva) }];
    });
    const copias = lugares.map((cifra): Viaje => ({
      desde: `sumador/cifra-${cifra}`,
      hacia: `registro/cifra-${cifra}`,
      que: String(bits[`suma${cifra}`] ?? 0),
    }));
    return paso % periodo === 0 ? copias : acarreos;
  },
  // En la última vuelta ya no hay nada que sumar.
  acciones: ({ paso, periodo, lista }): readonly Accion[] =>
    Math.floor(paso / periodo) < lista.length ? [{ tipo: 'hasta-el-flanco' }] : [],
  // En las otras dos escenas lo que se compara son dos relojes, y sus títulos ya dicen cuáles.
  ajustables: ['sin-acarreos', 'casi-siempre'],
  ajustes: [
    {
      clase: 'numero',
      id: 'periodo',
      rotulo: 'Cada cuántos pasos sube el reloj',
      minimo: 6,
      maximo: 24,
      escribir: (periodo) => `${periodo} pasos`,
      leer: ({ periodo }) => periodo,
      poner: (configuracion, periodo) => ({ ...configuracion, periodo }),
    },
  ],
});
