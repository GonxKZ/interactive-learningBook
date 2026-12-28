/**
 * El código de la función como una página, con 64 bytes por renglón, que es lo que cabe en una línea de la caché. Cada
 * trozo está donde lo dejó GCC. Lo que se ejecuta se va tiñendo, dos puntas señalan por dónde se va a seguir, y los saltos
 * de un renglón a otro van por el margen.
 */
import {
  caminoDe,
  compilada,
  LINEA,
  lineasDeTodos,
  saltosDe,
} from '#dominio/instrumentos/ins-disposicion-por-perfil/funcion.ts';
import type { Sitio, Zona } from '#dominio/instrumentos/ins-disposicion-por-perfil/funcion.ts';
import { mesaDeLaDisposicion } from '#dominio/instrumentos/ins-disposicion-por-perfil/instrumento.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-disposicion-por-perfil/motor.ts';
import { cuantas, VECES_ESCRITAS } from '#dominio/instrumentos/ins-disposicion-por-perfil/palabras.ts';
import { COSAS, VECES } from '#dominio/instrumentos/ins-disposicion-por-perfil/perfil.ts';
import type { Cosa, Perfil, Veces } from '#dominio/instrumentos/ins-disposicion-por-perfil/perfil.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import {
  cursorDe,
  filasDeTodas,
  flechasDe,
  hechosDe,
  MARGEN,
  pedazosDe,
  SEPARACION,
  trazaDe,
} from './renglones.ts';
import type { Filas, Flecha, Pedazo } from './renglones.ts';

type Props = PropsDeVista<typeof mesaDeLaDisposicion>;

const LIBRE = 'pon-tu-el-perfil';
const si = (vale: boolean): '' | undefined => (vale ? '' : undefined);

const PERFILES: readonly Perfil[] = VECES.flatMap((falta) =>
  VECES.flatMap((vale) => VECES.map((fuera) => ({ falta, vale, fuera }))),
);

/** Los renglones que hacen falta en una escena: los de sus dos historias o, si se elige el perfil, los de todas. */
function filasDeLaEscena(escena: string): Filas {
  const suya = mesaDeLaDisposicion.escenarios.find(({ id }) => id === escena);
  return suya?.comparar === undefined
    ? filasDeTodas([null, ...PERFILES])
    : filasDeTodas([suya.configuracion.perfil, suya.comparar.configuracion.perfil]);
}

const ROTULOS: Readonly<Record<Zona, string>> = {
  todos: 'todos',
  falta: 'faltan',
  vale: 'vale',
  fuera: 'fuera',
};

// — Arriba, qué se sabe y qué llega —————————————————————————————————————————————————————————————————————

/** En los controles se dice «1 de cada 100». En la tabla no cabe. */
const EN_LA_TABLA: Readonly<Record<Veces, string>> = { 0: 'nunca', 1: '1 %', 99: '99 %' };

/** Una columna por cosa que puede pasar, con la trama que tiene su código. */
const Cosas = ({ estado: { perfil, pedido }, pieza }: Pick<Props, 'estado' | 'pieza'>) => (
  <div className="disposicion__cosas">
    <p aria-hidden>
      <small />
      {COSAS.map((cosa) => (
        <span key={cosa}>
          <i data-zona={cosa} />
          {ROTULOS[cosa]}
        </span>
      ))}
    </p>
    <p {...pieza('perfil')}>
      <small>perfil</small>
      {perfil === null ? (
        <span className="disposicion__ninguno">ninguno</span>
      ) : (
        COSAS.map((cosa) => <span key={cosa}>{EN_LA_TABLA[perfil[cosa]]}</span>)
      )}
    </p>
    <p {...pieza('pedido')}>
      <small>pedido</small>
      {COSAS.map((cosa) => (
        <span key={cosa} data-pasa={si(pedido[cosa])}>
          {pedido[cosa] ? 'sí' : 'no'}
        </span>
      ))}
    </p>
  </div>
);

// — El código ——————————————————————————————————————————————————————————————————————————————————

const situar = ({ alto, desde, mide }: Pedazo): Medidas => ({
  '--alto': alto,
  '--desde': desde,
  '--mide': mide,
});

/** Los bytes que hacen falta para que quepa el rótulo dentro, en el dibujo más estrecho. */
const LETRA_EN_BYTES = 2.1;
const cabe = (zona: Zona, mide: number): boolean => mide >= ROTULOS[zona].length * LETRA_EN_BYTES + 2;

/** Los saltos ya dados. Los de dentro de un renglón van en bytes y los del margen, en píxeles, cada uno en su dibujo. */
function Saltos({ dados, alto }: { readonly dados: readonly Flecha[]; readonly alto: number }) {
  const ultimo = dados.at(-1);
  return (
    <>
      {(['debajo', 'margen'] as const).map((por) => (
        <svg
          key={por}
          className={`disposicion__saltos disposicion__saltos--${por}`}
          viewBox={`0 0 ${por === 'margen' ? MARGEN : LINEA} ${alto}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {dados.map((flecha) => {
            const traza = trazaDe(flecha);
            return flecha.por === por && <path key={traza} d={traza} data-ultimo={si(flecha === ultimo)} />;
          })}
        </svg>
      ))}
      {dados.map((flecha) => {
        const suya: Medidas =
          flecha.por === 'margen'
            ? { '--alto': flecha.llega }
            : { '--alto': flecha.alto, '--desde': flecha.hasta };
        return (
          <i
            key={trazaDe(flecha)}
            className="disposicion__punta"
            data-por={flecha.por}
            data-ultimo={si(flecha === ultimo)}
            style={suya}
            aria-hidden
          />
        );
      })}
    </>
  );
}

function Codigo({ estado, escena, pieza }: Pick<Props, 'estado' | 'escena' | 'pieza'>) {
  const { perfil, pedido, tramos, sitio } = estado;
  const filas = filasDeLaEscena(escena);
  const funcion = compilada(perfil);
  const tocadas = new Set(lineasDeTodos(tramos));
  // El sitio de cada flecha en el margen sale del camino entero, y así no se mueven las que ya están.
  const dados = flechasDe(caminoDe(funcion, pedido), filas)
    .slice(0, tramos.length)
    .flatMap((flecha) => flecha ?? []);
  const renglones = (['seguida', 'aparte'] as const).flatMap((parte) =>
    Array.from({ length: filas[parte] }, (_, linea) => ({
      cual: `${parte}/${linea}`,
      alto: parte === 'seguida' ? linea : filas.seguida + SEPARACION + linea,
    })),
  );
  const alto = filas.seguida + (filas.aparte === 0 ? 0 : SEPARACION + filas.aparte);
  const medidas: Medidas = { '--renglones': alto };
  const corte: Medidas = { '--alto': filas.seguida };
  const aqui = sitio === null ? null : cursorDe(sitio, filas);
  return (
    <div className="disposicion__codigo" style={medidas}>
      {renglones.map((renglon) => {
        const suyas: Medidas = { '--alto': renglon.alto };
        return (
          <i
            key={renglon.cual}
            className="disposicion__renglon"
            data-tocada={si(tocadas.has(renglon.cual))}
            style={suyas}
          />
        );
      })}
      {filas.aparte > 0 && (
        <small className="disposicion__corte" style={corte}>
          en otra zona del programa
        </small>
      )}
      {pedazosDe(funcion, filas).map((pedazo) => (
        <span
          key={`${pedazo.alto}-${pedazo.desde}`}
          className="disposicion__trozo"
          data-zona={pedazo.zona}
          style={situar(pedazo)}
          {...(pedazo.elMayor ? pieza(pedazo.zona) : {})}
        >
          {cabe(pedazo.zona, pedazo.mide) && <b>{ROTULOS[pedazo.zona]}</b>}
        </span>
      ))}
      {hechosDe(tramos, filas).map((pedazo) => (
        <i
          key={`${pedazo.alto}-${pedazo.desde}`}
          className="disposicion__hecho"
          style={situar(pedazo)}
          aria-hidden
        />
      ))}
      <Saltos dados={dados} alto={alto} />
      {aqui !== null && (
        <i className="disposicion__cursor" style={situar({ ...aqui, mide: 0 })} aria-hidden />
      )}
    </div>
  );
}

const Cuentas = ({ estado: { tramos }, pieza }: Pick<Props, 'estado' | 'pieza'>) => (
  <p className="disposicion__cuentas">
    <span {...pieza('saltos')}>
      <b data-valor>{cuantas(saltosDe(tramos), 'salto', 'saltos')}</b>
    </span>
    <span {...pieza('lineas')}>
      <b data-valor>{cuantas(lineasDeTodos(tramos).length, 'línea', 'líneas')}</b> de la caché
    </span>
  </p>
);

const CON_MARGEN: Medidas = { '--canal': `${MARGEN}px` };

const Vista = ({ estado, escena, paso, pieza }: Props) => (
  <Dibujo paso={paso} mira=".disposicion__cursor">
    <div className="disposicion" style={CON_MARGEN}>
      <Cosas estado={estado} pieza={pieza} />
      <Codigo estado={estado} escena={escena} pieza={pieza} />
      <Cuentas estado={estado} pieza={pieza} />
    </div>
  </Dibujo>
);

/** De qué parte del código es un byte. */
const zonaDe = (perfil: Perfil | null, sitio: Sitio): Zona | undefined =>
  compilada(perfil).trozos.find(
    ({ parte, byte, mide }) => parte === sitio.parte && byte <= sitio.byte && sitio.byte < byte + mide,
  )?.zona;

const viajes = ({ estado, sucesos }: Pick<Props, 'estado' | 'sucesos'>): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'tramo') return [];
    const { detras, adonde } = suceso.tramo.salto;
    if (adonde === null) return [];
    const desde = zonaDe(estado.perfil, { ...detras, byte: detras.byte - 1 });
    const hacia = zonaDe(estado.perfil, adonde);
    return desde === undefined || hacia === undefined || desde === hacia
      ? []
      : [{ desde, hacia, que: 'salta' }];
  });

// — Lo que se puede cambiar ————————————————————————————————————————————————————————————————————————

const PREGUNTAS: Readonly<Record<Cosa, string>> = {
  falta: 'En el perfil, faltan unidades',
  vale: 'En el perfil, traen vale',
  fuera: 'En el perfil, van fuera',
};
const PASA: Readonly<Record<Cosa, string>> = {
  falta: 'En el pedido faltan unidades',
  vale: 'El pedido trae vale',
  fuera: 'El pedido va fuera',
};

const vecesDe = (valor: string): Veces | undefined => VECES.find((veces) => String(veces) === valor);
/** Si se deja de compilar sin perfil, el que se estrena dice que no pasa nunca nada. */
const NADA: Perfil = { falta: 0, vale: 0, fuera: 0 };

const cadaCuanto = (cosa: Cosa): Ajuste<Configuracion> => ({
  clase: 'elegir',
  id: `perfil-${cosa}`,
  rotulo: PREGUNTAS[cosa],
  opciones: VECES.map((veces) => ({ valor: String(veces), rotulo: VECES_ESCRITAS[veces] })),
  disponible: ({ perfil }) => perfil !== null,
  leer: ({ perfil }) => String((perfil ?? NADA)[cosa]),
  poner: (configuracion, valor) => {
    const perfil = configuracion.perfil ?? NADA;
    return { ...configuracion, perfil: { ...perfil, [cosa]: vecesDe(valor) ?? perfil[cosa] } };
  },
});

const siPasa = (cosa: Cosa): Ajuste<Configuracion> => ({
  clase: 'activar',
  id: `pedido-${cosa}`,
  rotulo: PASA[cosa],
  leer: ({ pedido }) => pedido[cosa],
  poner: (configuracion, valor) => ({
    ...configuracion,
    pedido: { ...configuracion.pedido, [cosa]: valor },
  }),
});

export default registrarVista(mesaDeLaDisposicion, {
  Vista,
  viajes,
  ajustables: [LIBRE],
  ajustes: [
    {
      clase: 'activar',
      id: 'con-perfil',
      rotulo: 'Compilar con un perfil',
      leer: ({ perfil }) => perfil !== null,
      poner: (configuracion, valor) => ({
        ...configuracion,
        perfil: valor ? (configuracion.perfil ?? NADA) : null,
      }),
    },
    ...COSAS.map(cadaCuanto),
    ...COSAS.map(siPasa),
  ],
});
