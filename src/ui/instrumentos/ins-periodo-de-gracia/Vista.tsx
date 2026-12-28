/**
 * El dibujo de los corchetes, con el cambio de precios como un corte que lo parte de arriba abajo. De cada lectura que pilla
 * abierta queda un trozo al otro lado, en negro, y eso es lo que hay que esperar. Los precios viejos duran lo que el más largo.
 */
import type { Manera } from '#dominio/instrumentos/ins-periodo-de-gracia/espera.ts';
import { seHanRetirado } from '#dominio/instrumentos/ins-periodo-de-gracia/espera.ts';
import { mesaDeLaEspera } from '#dominio/instrumentos/ins-periodo-de-gracia/instrumento.ts';
import { DIBUJOS, INSTANTES } from '#dominio/instrumentos/ins-periodo-de-gracia/lecturas.ts';
import type { NombreDeDibujo } from '#dominio/instrumentos/ins-periodo-de-gracia/lecturas.ts';
import { comoVa, comoVanLosViejos } from '#dominio/instrumentos/ins-periodo-de-gracia/piezas.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import {
  corte,
  extremosDe,
  frente,
  renglonDelUltimo,
  trozosDe,
  trozosDeLosNuevos,
  trozosDeLosViejos,
} from './cronograma.ts';
import type { Trozo } from './cronograma.ts';

type Props = PropsDeVista<typeof mesaDeLaEspera>;

const LIBRE = 'libre';
const si = (vale: boolean): '' | undefined => (vale ? '' : undefined);

const Trozos = ({ trozos }: { readonly trozos: readonly Trozo[] }) =>
  trozos.map(({ como, desde, hasta }) => {
    const medidas: Medidas = { '--desde': desde, '--mide': hasta - desde };
    return <i key={como} data-como={como} style={medidas} aria-hidden />;
  });

// — Los que leen —————————————————————————————————————————————————————————————————————————————————

/** Un renglón por hilo. De la lectura que no ha empezado se ve el hueco, como en el dibujo del capítulo. */
function Hilos({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const quienes = [...new Set(estado.lecturas.map(({ quien }) => quien))];
  return quienes.map((quien) => (
    <div key={quien} className="gracia__renglon">
      <small>{quien}</small>
      <div>
        {estado.lecturas
          .filter((lectura) => lectura.quien === quien)
          .map((lectura) => {
            const [desde, hasta] = extremosDe(lectura);
            const medidas: Medidas = { '--desde': desde, '--mide': hasta - desde };
            return (
              <span
                key={lectura.id}
                className="gracia__lectura"
                data-va={comoVa(estado, lectura)}
                data-abierta={si(lectura.hasta === null)}
                style={medidas}
                {...pieza(lectura.id)}
              />
            );
          })}
        {estado.lecturas
          .filter((lectura) => lectura.quien === quien)
          .map((lectura) => (
            <Trozos key={lectura.id} trozos={trozosDe(estado, lectura)} />
          ))}
      </div>
    </div>
  ));
}

// — Los precios ————————————————————————————————————————————————————————————————————————————————

/** Los viejos van los últimos, con lo que falta escrito debajo, para que el corte no pase por encima de las letras. */
const Precios = ({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) => (
  <>
    <div className="gracia__renglon" {...pieza('nuevos')}>
      <small>nuevos</small>
      <div>
        <Trozos trozos={trozosDeLosNuevos(estado)} />
      </div>
    </div>
    <div className="gracia__renglon" {...pieza('viejos')}>
      <small>viejos</small>
      <div>
        <Trozos trozos={trozosDeLosViejos(estado)} />
      </div>
      <b data-valor>{comoVanLosViejos(estado)}</b>
    </div>
  </>
);

// — El tiempo ——————————————————————————————————————————————————————————————————————————————————

const MARCAS = [0, 5, 10, 15, 20] as const;

/** La regla de los instantes, con el de ahora marcado. */
const Regla = ({ estado: { ahora } }: Pick<Props, 'estado'>) => {
  const suya: Medidas = { '--desde': ahora };
  return (
    <div className="gracia__regla" aria-hidden>
      {MARCAS.filter((marca) => Math.abs(marca - ahora) > 1).map((marca) => {
        const medidas: Medidas = { '--desde': marca };
        return (
          <small key={marca} style={medidas}>
            {marca}
          </small>
        );
      })}
      <b style={suya} data-frente>
        {ahora}
      </b>
    </div>
  );
};

/** El corte, por delante de todos los renglones, y lo que une a la última en salir con el fin de los precios viejos. */
function Corte({ estado }: Pick<Props, 'estado'>) {
  const medidas: Medidas = { '--desde': corte(estado) };
  const ultimo = renglonDelUltimo(estado);
  const alFinal: Medidas = { '--desde': (estado.liberado ?? 0) + 1, '--suyo': ultimo ?? 0 };
  const hastaDonde: Medidas = { '--desde': frente(estado) };
  return (
    <div className="gracia__cortes" aria-hidden>
      <i className="gracia__frente" style={hastaDonde} />
      <i className="gracia__corte" style={medidas} data-hecho={si(seHanRetirado(estado))} />
      {ultimo !== null && <i className="gracia__ultimo" style={alFinal} />}
    </div>
  );
}

function Vista({ estado, paso, pieza }: Props) {
  const medidas: Medidas = {
    '--instantes': INSTANTES,
    '--hilos': new Set(estado.lecturas.map(({ quien }) => quien)).size,
  };
  return (
    <Dibujo paso={paso} mira="[data-frente]">
      <div className="gracia" style={medidas}>
        <Regla estado={estado} />
        <Hilos estado={estado} pieza={pieza} />
        <Precios estado={estado} pieza={pieza} />
        <Corte estado={estado} />
        <p className="gracia__leyenda">
          <small>
            <i data-como="espera" aria-hidden /> hay que esperarla
          </small>
          <small>
            <i data-como="nuevos" aria-hidden /> con los nuevos
          </small>
        </p>
      </div>
    </Dibujo>
  );
}

const viajes = ({ sucesos }: Pick<Props, 'sucesos'>): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] =>
    suceso.tipo === 'entran'
      ? suceso.piezas.map((lectura) => ({
          desde: suceso.nuevos ? 'nuevos' : 'viejos',
          hacia: lectura,
          que: suceso.nuevos ? 'los nuevos' : 'los de ahora',
        }))
      : [],
  );

// — Lo que se puede cambiar ————————————————————————————————————————————————————————————————————————

const NOMBRES = ['ejercicio', 'capitulo', 'sin-parar'] as const;
const MANERAS = [
  { valor: 'los-que-estaban', rotulo: 'A los que estaban' },
  { valor: 'nadie-dentro', rotulo: 'A que no quede nadie' },
] as const;

const dibujoDe = (valor: string): NombreDeDibujo | undefined => NOMBRES.find((nombre) => nombre === valor);
const maneraDe = (valor: string): Manera | undefined => MANERAS.find((una) => una.valor === valor)?.valor;

export default registrarVista(mesaDeLaEspera, {
  Vista,
  viajes,
  ajustables: [LIBRE],
  ajustes: [
    {
      clase: 'numero',
      id: 'retirado',
      rotulo: 'En qué instante se cambian los precios',
      minimo: 1,
      maximo: INSTANTES - 1,
      leer: ({ retirado }) => retirado,
      poner: (configuracion, valor) => ({ ...configuracion, retirado: valor }),
    },
    {
      clase: 'elegir',
      id: 'dibujo',
      rotulo: 'El dibujo',
      opciones: NOMBRES.map((nombre) => ({ valor: nombre, rotulo: DIBUJOS[nombre].rotulo })),
      leer: ({ dibujo }) => dibujo,
      poner: (configuracion, valor) => ({
        ...configuracion,
        dibujo: dibujoDe(valor) ?? configuracion.dibujo,
      }),
    },
    {
      clase: 'elegir',
      id: 'manera',
      rotulo: 'A quién se espera',
      opciones: MANERAS,
      leer: ({ manera }) => manera,
      poner: (configuracion, valor) => ({
        ...configuracion,
        manera: maneraDe(valor) ?? configuracion.manera,
      }),
    },
  ],
});
