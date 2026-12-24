/**
 * Un servidor que se para y un cliente que lo mide. La prueba se lee como un texto, en renglones de 100 ms, con un hueco
 * por cada petición que tocaba. En cada hueco sube una barra con lo que ha tardado la suya, y debajo pasa el servidor.
 * Donde tocaba pedir y no se ha pedido, el hueco se queda vacío. Al final están las mismas barras puestas de menor a
 * mayor, que es de donde sale el p90.
 */
import { Fragment } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import {
  huecosDe,
  percentil,
  siguienteSalida,
  sinSalir,
  tarda,
} from '#dominio/instrumentos/ins-omision-coordinada/estado.ts';
import type { Accion, Estado, Peticion } from '#dominio/instrumentos/ins-omision-coordinada/estado.ts';
import { mesaDeLaOmision } from '#dominio/instrumentos/ins-omision-coordinada/instrumento.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { cuandoPara, huecoDe, huecosVacios, partir, renglonesDe } from './renglones.ts';
import type { Trozo } from './renglones.ts';

type Props = PropsDeVista<typeof mesaDeLaOmision>;
type Con = Pick<Props, 'estado' | 'pieza'>;

/** Los huecos de cada renglón, y los que caben con la letra al doble en un teléfono. */
const RENGLONES = [10, 5] as const;

/** Lo que mide la barra más alta en las escenas del capítulo. Si el lector para el servidor dos veces seguidas, crece. */
const TOPE = 90;

const topeDe = ({ peticiones }: Estado): number => Math.max(TOPE, ...peticiones.map(tarda));

const enSuHueco = (hueco: number): Medidas => ({ '--hueco': hueco });

const enSuRato = ({ renglon, desde, hasta }: Trozo): Medidas => ({
  '--renglon': renglon,
  '--desde': desde,
  '--dura': hasta - desde,
});

/** En qué se ha ido el tiempo de una petición, de lo primero a lo último. */
const ratosDe = ({ desde, sale, empieza, vuelve }: Peticion) =>
  [
    { cual: 'cliente', ms: sale - desde, letrero: 'sin salir' },
    { cual: 'cola', ms: empieza - sale, letrero: 'cola' },
    { cual: 'atiende', ms: vuelve - empieza, letrero: null },
  ] as const;

/** Lo que tiene que durar un rato para que su nombre quepa dentro de la barra. */
const CABE = { cliente: 60, cola: 35 } as const;

/** La primera petición en la que cabe cada nombre. Con ponerlo una vez basta. */
const lasRotuladas = ({ peticiones }: Estado): ReadonlySet<Peticion> =>
  new Set(
    Object.entries(CABE).flatMap(([rato, minimo]) =>
      peticiones
        .filter((una) => ratosDe(una).some(({ cual, ms }) => cual === rato && ms >= minimo))
        .slice(0, 1),
    ),
  );

function Barra({
  peticion,
  tope,
  rotulada = false,
}: {
  readonly peticion: Peticion;
  readonly tope: number;
  readonly rotulada?: boolean;
}) {
  return (
    <span className="omision__barra" aria-hidden>
      {ratosDe(peticion).map(({ cual, ms, letrero }) => {
        const mide: Medidas = { '--mide': ms / tope };
        return (
          ms > 0 && (
            <i key={cual} data-rato={cual} style={mide}>
              {rotulada && letrero !== null && <b>{letrero}</b>}
            </i>
          )
        );
      })}
    </span>
  );
}

/* — La prueba, renglón a renglón ———————————————————————————————————————————————— */

/** Lo que hacía el servidor, por debajo de cada renglón. Es el mismo dibujo partido de dos maneras, y se ve una. */
function Franjas({ estado, porRenglon }: Pick<Con, 'estado'> & { readonly porRenglon: number }) {
  const { configuracion, paradas, peticiones } = estado;
  const ratos = [
    ...peticiones.map(({ empieza, vuelve }) => ({ cual: 'atiende', desde: empieza, hasta: vuelve })),
    ...paradas.map((parada) => ({ cual: 'parado', ...parada })),
  ];
  return (
    <span className="omision__franjas" data-huecos={porRenglon} aria-hidden>
      {Array.from({ length: renglonesDe(configuracion, porRenglon) }, (_, renglon) => (
        <Fragment key={renglon}>
          <small style={enSuRato({ renglon, desde: 0, hasta: 1 })}>
            ms {renglon * porRenglon * configuracion.cada}
          </small>
          <i className="omision__via" style={enSuRato({ renglon, desde: 0, hasta: 1 })} />
        </Fragment>
      ))}
      {ratos.flatMap(({ cual, ...rato }, lugar) =>
        partir(rato, configuracion, porRenglon).map((trozo) => (
          <i
            key={`${lugar}/${trozo.renglon}`}
            className="omision__rato"
            data-rato={cual}
            style={enSuRato(trozo)}
          >
            {cual === 'parado' && <b>parado</b>}
          </i>
        )),
      )}
    </span>
  );
}

function Prueba({ estado, pieza }: Con) {
  const { configuracion, peticiones } = estado;
  const tope = topeDe(estado);
  const rotuladas = lasRotuladas(estado);
  const [enteros, medios] = RENGLONES.map((porRenglon) => renglonesDe(configuracion, porRenglon));
  const medidas: Medidas = {
    '--enteros': enteros ?? 1,
    '--medios': medios ?? 1,
    '--cifras': String(tope).length,
  };
  return (
    <div className="omision__prueba" style={medidas} {...pieza('peticiones')}>
      <span className="omision__titulo">Lo que apunta de cada petición, en ms</span>
      {RENGLONES.map((porRenglon) => (
        <Franjas key={porRenglon} estado={estado} porRenglon={porRenglon} />
      ))}
      {huecosVacios(estado).map((hueco) => (
        <i key={hueco} className="omision__vacio" style={enSuHueco(hueco)} aria-hidden />
      ))}
      {peticiones.map((peticion, i) => {
        const id: IdPieza = `peticiones/peticion-${i + 1}`;
        return (
          <span
            key={id}
            className="omision__peticion"
            data-ultima={i === peticiones.length - 1 ? '' : undefined}
            style={enSuHueco(huecoDe(peticion.desde, configuracion))}
            {...pieza(id)}
          >
            <Barra peticion={peticion} tope={tope} rotulada={rotuladas.has(peticion)} />
            <b data-valor>{tarda(peticion)}</b>
          </span>
        );
      })}
    </div>
  );
}

/** Qué es cada trama. Al tocar una se señala en los renglones lo que está pintado con ella. */
const Claves = ({ estado, pieza }: Con) => (
  <div className="omision__claves">
    <span {...pieza('servidor')}>
      <i data-rato={estado.paradas.length === 0 ? 'atiende' : 'parado'} aria-hidden />
      <span>
        servidor <b data-valor>{cuandoPara(estado)}</b>
      </span>
    </span>
    <span {...pieza('sin-salir')}>
      <i data-rato="vacio" aria-hidden />
      <span>
        sin salir: <b data-valor>{sinSalir(estado)}</b>
      </span>
    </span>
  </div>
);

/* — Las mismas barras, de menor a mayor ———————————————————————————————————————— */

const CIFRAS = [
  { nombre: 'p50', p: 50 },
  { nombre: 'p90', p: 90 },
  { nombre: 'la mayor', p: 100 },
] as const;

const escrito = (ms: number | null): string => (ms === null ? '–' : `${ms} ms`);

function LasMedidas({ estado, pieza }: Con) {
  const { configuracion, peticiones } = estado;
  const tope = topeDe(estado);
  const ordenadas = peticiones.toSorted((una, otra) => tarda(una) - tarda(otra));
  const medidas = peticiones.map(tarda);
  const nueveDeCadaDiez = Math.ceil((peticiones.length * 90) / 100);
  const sitios: Medidas = { '--sitios': huecosDe(configuracion) };
  return (
    <div className="omision__medidas" {...pieza('medidas')}>
      <span className="omision__titulo">Las mismas barras, de menor a mayor</span>
      <span className="omision__ordenadas" style={sitios} aria-hidden>
        {ordenadas.map((peticion, lugar) => (
          <span key={peticion.sale} data-p90={lugar === nueveDeCadaDiez - 1 ? '' : undefined}>
            <Barra peticion={peticion} tope={tope} />
          </span>
        ))}
      </span>
      <span className="omision__cifras">
        {CIFRAS.map(({ nombre, p }) => (
          <span key={p} data-p={p}>
            {nombre} <b data-valor={p === 90 ? true : undefined}>{escrito(percentil(medidas, p))}</b>
          </span>
        ))}
      </span>
    </div>
  );
}

const Vista = ({ estado, paso, pieza }: Props) => (
  <Dibujo paso={paso} mira="[data-ultima]">
    <div className="omision__renglones">
      <Prueba estado={estado} pieza={pieza} />
      <Claves estado={estado} pieza={pieza} />
    </div>
    <LasMedidas estado={estado} pieza={pieza} />
  </Dibujo>
);

/** Lo para el lector en la escena en la que no se para solo. Al que no da abasto no hace falta pararlo. */
function alLector(estado: Estado): readonly Accion[] {
  const { parada, servicio, cada } = estado.configuracion;
  return parada === 0 && servicio < cada && siguienteSalida(estado) !== null ? [{ tipo: 'parar' }] : [];
}

export default registrarVista(mesaDeLaOmision, {
  Vista,
  acciones: alLector,
});
