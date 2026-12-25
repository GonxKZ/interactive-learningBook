/**
 * La lista son barras, tan altas como su número, y el pivote es una raya que las cruza. Al acabar, a un lado queda lo que
 * no llega a la raya y al otro, lo que la pasa. Debajo de cada casilla se apunta lo que costó mirarla: si hubo que cambiar
 * dos números de sitio y si el adivino falló.
 */
import { mesaDeLaParticion } from '#dominio/instrumentos/ins-particion-sin-saltos/instrumento.ts';
import { conTantosMenores, menoresQue } from '#dominio/instrumentos/ins-particion-sin-saltos/lista.ts';
import type { Orden } from '#dominio/instrumentos/ins-particion-sin-saltos/lista.ts';
import type { Estado } from '#dominio/instrumentos/ins-particion-sin-saltos/motor.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { cambiadas, comoVa, dedosDe } from './barras.ts';

type Props = PropsDeVista<typeof mesaDeLaParticion>;

/** En esta escena importa lo que cuesta mirar cada número. En la otra, cuántos se cambian. */
const CON_ADIVINO = 'con-y-sin-salto';
const si = (vale: boolean): '' | undefined => (vale ? '' : undefined);

// — La lista ————————————————————————————————————————————————————————————————————————————————————

function Lista({ estado, sucesos, pieza }: Pick<Props, 'estado' | 'sucesos' | 'pieza'>) {
  const { numeros } = estado;
  const pareja = cambiadas(estado, sucesos);
  const dedos = dedosDe(estado);
  return (
    <div className="partir__lista" {...pieza('lista')}>
      <div className="partir__barras">
        {numeros.map((numero, lugar) => {
          const suSitio: Medidas = { '--c': lugar, '--alto': numero };
          return (
            <span
              key={numero}
              data-como={comoVa(estado, lugar)}
              data-cambiada={si(pareja?.includes(lugar) ?? false)}
              style={suSitio}
            >
              <i />
              <b>{numero}</b>
            </span>
          );
        })}
      </div>
      <svg viewBox={`0 0 ${numeros.length} 1`} preserveAspectRatio="none" aria-hidden="true">
        {pareja !== null && (
          <path
            d={`M${pareja[0] + 0.5} 0C${pareja[0] + 0.5} 1.2 ${pareja[1] + 0.5} 1.2 ${pareja[1] + 0.5} 0`}
          />
        )}
      </svg>
      {dedos.map((lugar, cual) => {
        const suSitio: Medidas = { '--c': lugar };
        return <i key={cual} className="partir__dedo" data-mira={si(cual === 1)} style={suSitio} />;
      })}
    </div>
  );
}

/** La raya del pivote, con su número en la punta. */
const Raya = ({ estado: { pivote }, pieza }: Pick<Props, 'estado' | 'pieza'>) => {
  const medidas: Medidas = { '--alto': pivote };
  return (
    <div className="partir__raya" style={medidas}>
      <span {...pieza('pivote')}>
        <b data-valor>{pivote}</b>
      </span>
    </div>
  );
};

// — Lo que costó cada casilla ———————————————————————————————————————————————————————————————————————

/** Sin salto no se adivina nada, así que solo se apuntan los cambios. */
const QUE_SE_APUNTA = { 'con-salto': ['cambia', 'falla'], otras: ['cambia'] } as const;

const Apuntes = ({ estado: { numeros, mirados, manera } }: Pick<Props, 'estado'>) => (
  <div className="partir__apuntes" aria-hidden>
    {QUE_SE_APUNTA[manera === 'con-salto' ? manera : 'otras'].map((que) => (
      <p key={que}>
        {numeros.slice(0, -1).map((_, lugar) => {
          const mirado = mirados[lugar];
          const hay = que === 'cambia' ? mirado?.seCambio : mirado?.fallo;
          return (
            <span
              key={lugar}
              data-que={que}
              data-hay={si(hay === true)}
              data-visto={si(mirado !== undefined)}
            />
          );
        })}
        <small>{que}</small>
      </p>
    ))}
  </div>
);

// — Las cuentas —————————————————————————————————————————————————————————————————————————————————

const Adivino = ({ estado: { manera, confianza }, pieza }: Pick<Props, 'estado' | 'pieza'>) =>
  manera === 'con-salto' ? (
    <span className="partir__adivino" {...pieza('adivino')}>
      El adivino apuesta que <b data-valor>{confianza >= 2 ? 'sí' : 'no'}</b>
      <i aria-hidden>
        {[1, 2, 3].map((nivel) => (
          <i key={nivel} data-lleno={si(confianza >= nivel)} />
        ))}
      </i>
    </span>
  ) : (
    <span className="partir__adivino">No hay nada que adivinar</span>
  );

function Cuentas({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const cuentas = [
    ['comparaciones', 'mirados', estado.comparaciones],
    ['intercambios', 'cambios', estado.intercambios],
    ...(estado.manera === 'con-salto' ? [['fallos', 'fallos', estado.fallos] as const] : []),
  ] as const;
  return (
    <p className="partir__cuentas">
      {cuentas.map(([id, nombre, valor]) => (
        <span key={id} {...pieza(id)}>
          {nombre} <b data-valor>{valor}</b>
        </span>
      ))}
    </p>
  );
}

// — Todo junto ——————————————————————————————————————————————————————————————————————————————————

const conNumeros = ({ numeros }: Estado): boolean => numeros.length <= 12;

function Vista({ estado, sucesos, escena, paso, pieza }: Props) {
  const medidas: Medidas = {
    '--cuantos': estado.numeros.length,
    '--mayor': Math.max(...estado.numeros),
  };
  return (
    <Dibujo paso={paso}>
      <div className="partir" data-con-numeros={si(conNumeros(estado))} style={medidas}>
        <div className="partir__hoja">
          <Lista estado={estado} sucesos={sucesos} pieza={pieza} />
          <Raya estado={estado} pieza={pieza} />
        </div>
        {escena === CON_ADIVINO && <Apuntes estado={estado} />}
        {escena === CON_ADIVINO && <Adivino estado={estado} pieza={pieza} />}
        <Cuentas estado={estado} pieza={pieza} />
      </div>
    </Dibujo>
  );
}

const viajes = ({ sucesos }: { readonly sucesos: Props['sucesos'] }): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] =>
    suceso.tipo === 'mira' && suceso.apuesta !== null
      ? [
          { desde: 'lista', hacia: 'adivino', que: suceso.menor ? 'sí' : 'no', tramo: [0, 0.6] },
          ...(suceso.apuesta === suceso.menor
            ? []
            : [{ desde: 'adivino', hacia: 'fallos', que: '1', tramo: [0.6, 1] } as const]),
        ]
      : [],
  );

const ORDENES: readonly { readonly valor: Orden; readonly rotulo: string }[] = [
  { valor: 'como-viene', rotulo: 'Mezclada' },
  { valor: 'en-orden', rotulo: 'Ya en orden' },
  { valor: 'al-reves', rotulo: 'Al revés' },
];

const PARTES = [
  { decimas: 1, rotulo: 'Uno de cada diez' },
  { decimas: 3, rotulo: 'Tres de cada diez' },
  { decimas: 5, rotulo: 'La mitad' },
  { decimas: 7, rotulo: 'Siete de cada diez' },
  { decimas: 9, rotulo: 'Nueve de cada diez' },
] as const;

/** La opción que más se parece. Con doce números no hay décimas exactas. */
const decimasDe = (parte: number): number =>
  PARTES.reduce((mejor, { decimas }) => {
    const lejos = (cuantas: number): number => Math.abs(cuantas / 10 - parte);
    return lejos(decimas) < lejos(mejor) ? decimas : mejor;
  }, 5);

export default registrarVista(mesaDeLaParticion, {
  Vista,
  viajes,
  ajustables: ['con-y-sin-salto', 'lomuto-y-hoare'],
  ajustes: [
    {
      clase: 'elegir',
      id: 'orden',
      rotulo: 'Cómo viene la lista',
      opciones: ORDENES,
      leer: ({ orden }) => orden,
      poner: (configuracion, valor) => ({
        ...configuracion,
        orden: ORDENES.find((uno) => uno.valor === valor)?.valor ?? configuracion.orden,
      }),
    },
    {
      clase: 'elegir',
      id: 'menores',
      rotulo: 'Cuántos son menores que el pivote',
      opciones: PARTES.map(({ rotulo, decimas }) => ({ valor: String(decimas), rotulo })),
      leer: ({ numeros, pivote }) => String(decimasDe(menoresQue(numeros, pivote) / numeros.length)),
      poner: (configuracion, valor) => ({
        ...configuracion,
        pivote: conTantosMenores(
          configuracion.numeros,
          Math.round((Number(valor) / 10) * configuracion.numeros.length),
        ),
      }),
    },
  ],
});
