/**
 * Cada capa está dibujada dentro de la que la guarda, y en medio de todas, el disco. Los bytes van en cuadritos de
 * colores, uno por valor: dos iguales tienen siempre el mismo color. Los que dicen cuántos hay llevan su número, y ningún
 * color. En cada capa se ve lo último que le ha pasado a la de dentro, y señalada, la que acaba de recibir la llamada.
 */
import type { ReactNode } from 'react';
import { CAPAS, vaPorParejas } from '#dominio/instrumentos/ins-cadena-de-decoradores/capas.ts';
import type { Clase } from '#dominio/instrumentos/ins-cadena-de-decoradores/capas.ts';
import { FILA, mesaDeLasCapas } from '#dominio/instrumentos/ins-cadena-de-decoradores/instrumento.ts';
import {
  cuantos,
  EL_DISCO,
  idDeCapa,
  instruccionesPorByte,
  loQueLleva,
  NOMBRE,
} from '#dominio/instrumentos/ins-cadena-de-decoradores/piezas.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeLasCapas>;
type Con = Pick<Props, 'estado' | 'pieza'>;

/* — Los bytes ——————————————————————————————————————————————————————————————————————— */

/** Un color por valor. Los seguidos salen muy distintos, y también se distinguen por lo claros que son. */
const colorDe = (byte: number): Medidas => ({
  '--tono': 145 + byte * 137.5,
  '--claro': 0.62 + 0.3 * ((byte * 0.618) % 1),
});

/** Lo que hace falta de ancho para que se lea entero. */
const sitioPara = (cuantos: number): Medidas => ({ '--cifras': String(cuantos).length });

type ComoVa = 'mandado' | 'toca';
/** `como` dice, si hace falta, cuáles se han mandado ya y cuáles van en la próxima llamada. */
const Bytes = ({
  bytes,
  como,
}: {
  readonly bytes: readonly number[];
  readonly como?: (lugar: number) => ComoVa | undefined;
}) => (
  <span className="capas__bytes" aria-hidden>
    {bytes.map((byte, i) => (
      <i key={i} style={colorDe(byte)} data-como={como?.(i)} />
    ))}
  </span>
);

/** Lo que suelta la que comprime: cuántos, con su número, y cuál. Con dos colores parecerían dos casillas. */
const Parejas = ({ bytes }: { readonly bytes: readonly number[] }) => (
  <span className="capas__bytes" aria-hidden>
    {bytes.map((cuantosHay, i) =>
      i % 2 === 0 ? (
        <span key={i} className="capas__pareja">
          <b style={sitioPara(cuantosHay)}>{cuantosHay}</b>
          <i style={colorDe(bytes[i + 1] ?? 0)} />
        </span>
      ) : null,
    )}
  </span>
);

/* — Las capas ——————————————————————————————————————————————————————————————————————— */

const Caja = ({
  nombre,
  dice,
  pasa,
  porParejas,
  ahora,
  atributos,
  children,
}: {
  readonly nombre: string;
  readonly dice: string;
  readonly pasa: readonly number[];
  readonly porParejas: boolean;
  readonly ahora: boolean;
  readonly atributos: ReturnType<Props['pieza']>;
  readonly children?: ReactNode;
}) => (
  <div className="capas__capa" data-ahora={ahora ? '' : undefined} {...atributos}>
    <p>
      <code>{nombre}</code> <span data-valor>{dice}</span>
    </p>
    {porParejas ? <Parejas bytes={pasa} /> : <Bytes bytes={pasa} />}
    {children}
  </div>
);

/** De la capa que se diga hacia dentro. La última lleva el disco. */
function Capas({ estado, pieza, desde }: Con & { readonly desde: number }) {
  const { capas, pasaron, disco, ultima } = estado;
  const capa = capas[desde];
  const porParejas = vaPorParejas(capas.slice(0, desde + 1).map(({ clase }) => clase));
  if (capa === undefined)
    return (
      <div
        className="capas__disco"
        data-ahora={ultima === capas.length ? '' : undefined}
        {...pieza(EL_DISCO)}
      >
        <p>
          el disco <span data-valor>{cuantos(disco.length, 'byte', 'bytes')}</span>
        </p>
        {porParejas ? <Parejas bytes={disco} /> : <Bytes bytes={disco} />}
      </div>
    );
  return (
    <Caja
      nombre={NOMBRE[capa.clase]}
      dice={loQueLleva(capa)}
      pasa={pasaron[desde] ?? []}
      porParejas={porParejas}
      ahora={ultima === desde}
      atributos={pieza(idDeCapa(desde))}
    >
      <Capas estado={estado} pieza={pieza} desde={desde + 1} />
    </Caja>
  );
}

const Vista = ({ estado, paso, pieza }: Props) => {
  const { datos, mandados, bloque, llamadas } = estado;
  const porByte = instruccionesPorByte(estado);
  const comoVa = (lugar: number): ComoVa | undefined => {
    if (lugar < mandados) return 'mandado';
    return lugar < mandados + bloque ? 'toca' : undefined;
  };
  return (
    <Dibujo paso={paso}>
      <div className="capas">
        <div className="capas__entrada" {...pieza('entrada')}>
          <p>
            la partida{' '}
            <span data-valor>
              {mandados} de {datos.length} bytes
            </span>
          </p>
          <Bytes bytes={datos} como={comoVa} />
        </div>
        <Capas estado={estado} pieza={pieza} desde={0} />
        <p className="capas__llamadas" {...pieza('llamadas')}>
          <b data-valor>{cuantos(llamadas, 'llamada', 'llamadas')}</b>
          <span>{porByte !== null && `${porByte} instrucciones por byte`}</span>
        </p>
      </div>
    </Dibujo>
  );
};

/* — Antes de empezar —————————————————————————————————————————————————————————— */

const CADENAS: readonly { readonly valor: string; readonly clases: readonly Clase[] }[] = [
  ['comprime', 'cifra', 'cuenta'],
  ['cifra', 'comprime', 'cuenta'],
  ['clave', 'comprime', 'suma'],
  ['clave', 'suma', 'cuenta'],
  ['suma', 'clave'],
  ['comprime'],
  [],
].map((clases) => ({
  valor: clases.join('-') || 'ninguna',
  clases: CAPAS.filter((una) => clases.includes(una)).toSorted(
    (a, b) => clases.indexOf(a) - clases.indexOf(b),
  ),
}));
const cadenaDe = (clases: readonly Clase[]): string => clases.join('-') || 'ninguna';

const DATOS = [
  { valor: 'mapa', rotulo: 'Una fila del mapa', datos: FILA },
  { valor: 'hierba', rotulo: 'Todo hierba', datos: FILA.map(() => 0) },
  { valor: 'distintos', rotulo: 'Ninguno igual al de al lado', datos: FILA.map((_, i) => i % 5) },
] as const;

export default registrarVista(mesaDeLasCapas, {
  Vista,
  viajes,
  ajustes: [
    {
      clase: 'elegir',
      id: 'capas',
      rotulo: 'Las capas, de fuera adentro',
      opciones: CADENAS.map(({ valor, clases }) => ({
        valor,
        rotulo: clases.length === 0 ? 'Ninguna' : clases.map((clase) => `\`${NOMBRE[clase]}\``).join(', '),
      })),
      leer: ({ clases }) => cadenaDe(clases),
      poner: (configuracion, valor) => ({
        ...configuracion,
        clases: CADENAS.find((una) => una.valor === valor)?.clases ?? configuracion.clases,
      }),
    },
    {
      clase: 'elegir',
      id: 'datos',
      rotulo: 'Lo que se guarda',
      opciones: DATOS.map(({ valor, rotulo }) => ({ valor, rotulo })),
      leer: ({ datos }) => DATOS.find((uno) => uno.datos.join() === datos.join())?.valor ?? 'mapa',
      poner: (configuracion, valor) => ({
        ...configuracion,
        datos: DATOS.find((uno) => uno.valor === valor)?.datos ?? configuracion.datos,
      }),
    },
    {
      clase: 'numero',
      id: 'bloque',
      rotulo: 'Bytes en cada llamada',
      minimo: 1,
      maximo: 12,
      leer: ({ bloque }) => bloque,
      poner: (configuracion, bloque) => ({ ...configuracion, bloque }),
    },
  ],
});
