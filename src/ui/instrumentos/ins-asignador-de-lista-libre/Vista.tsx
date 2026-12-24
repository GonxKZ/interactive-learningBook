/**
 * La memoria, escrita como una página: ocho palabras por renglón, y cada bloque ocupa lo que mide. Los huecos son
 * agujeros en el papel, y la lista libre es un hilo que los va cosiendo por el blanco que queda entre los renglones.
 */
import type { ReactNode } from 'react';
import { mesaDelAsignador } from '#dominio/instrumentos/ins-asignador-de-lista-libre/instrumento.ts';
import { sobraDentro } from '#dominio/instrumentos/ins-asignador-de-lista-libre/motor.ts';
import type { Bloque, Estado } from '#dominio/instrumentos/ins-asignador-de-lista-libre/motor.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import type { Medidas } from '../formas/comun.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { tender } from '../comun/hilo.ts';
import type { Cabo, Enlace } from '../comun/hilo.ts';
import { useUltimoTocado } from '../comun/tocado.ts';
import { ANCHO, BLANCO, caboDe, cajaDe, HOJA, MARGEN, PALABRA, POR_RENGLON, trozosDe } from './geometria.ts';
import type { Trozo } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDelAsignador>;

/** Lo mínimo que puede medir un hueco, y por tanto lo que tiene que sobrar para partirlo. */
const MINIMO = 32;
/** Lo que puede pedir el lector de un toque, y la escena en la que manda. */
const PIDE = [24, 50, 100, 200] as const;
const MANDA_EN = 'sigue-donde-iba';

/** Dónde va un trozo de renglón, contado en palabras y en renglones desde la caja de la que cuelga. */
const sitio = (
  { fila, desde, palabras }: Trozo,
  { fila: suFila, desde: suDesde }: Pick<Trozo, 'fila' | 'desde'> = { fila: 0, desde: 0 },
): Medidas => ({ '--x': desde - suDesde, '--y': fila - suFila, '--palabras': palabras });

/** En qué está la búsqueda, para marcarlo en los huecos. */
interface Busqueda {
  /** Lo que tiene que medir el bloque. */
  readonly mide: number;
  /** El hueco que se acaba de mirar y no vale, o no mejora lo que había. */
  readonly descartado: number | null;
  readonly elegido: number | null;
}

function busquedaDe({ estado: { enCurso }, anterior, sucesos }: Props): Busqueda | null {
  if (enCurso?.fase === 'colocar') return { mide: enCurso.mide, descartado: null, elegido: enCurso.en };
  if (enCurso?.fase !== 'mirar') return null;
  const antes = anterior?.enCurso;
  const seHaMirado = sucesos.some(({ tipo }) => tipo === 'mira') && antes?.fase === 'mirar';
  const mirado = seHaMirado ? (antes.quedan[0] ?? null) : null;
  return {
    mide: enCurso.mide,
    descartado: mirado === enCurso.candidato ? null : mirado,
    elegido: enCurso.candidato,
  };
}

/** La etiqueta que se acaba de leer al liberar: la del vecino de detrás, o la propia, que habla del de delante. */
function leidaEn({ estado: { bloques, enCurso }, sucesos }: Props): number | null {
  if (enCurso === null || !('en' in enCurso)) return null;
  const suyo = bloques.find(({ en }) => en === enCurso.en);
  if (suyo === undefined) return null;
  const tipos = new Set(sucesos.map(({ tipo }) => tipo));
  if (tipos.has('detras-ocupado')) return suyo.en + suyo.mide;
  return tipos.has('empieza-a-liberar') || tipos.has('delante-ocupado') ? suyo.en : null;
}

/** Lo que pone en el enlace del último de la lista, y en el de vuelta del primero: la dirección de la cabeza. */
const LA_LISTA = 'lista';

/** Ocho bytes con algo escrito. Si hay sitio, debajo pone qué son. */
const Casilla = ({
  clase,
  nombre,
  leida = false,
  donde,
  suya,
  children,
}: {
  readonly clase: string;
  readonly nombre: string;
  readonly leida?: boolean;
  readonly donde: Medidas;
  readonly suya: ReturnType<Props['pieza']>;
  readonly children: ReactNode;
}) => (
  <span
    className={`hilvan__casilla ${clase}`}
    data-leida={leida ? '' : undefined}
    data-a-la-lista={children === LA_LISTA ? '' : undefined}
    style={donde}
    {...suya}
  >
    <b data-valor>{children}</b>
    <small>{nombre}</small>
  </span>
);

const palabrasDe = ({ en, mide }: Bloque) => ({ primera: en / PALABRA, cuantas: mide / PALABRA });

function BloqueDibujado({
  props,
  bloque,
  busqueda,
  leida,
}: {
  readonly props: Props;
  readonly bloque: Bloque;
  readonly busqueda: Busqueda | null;
  readonly leida: number | null;
}) {
  const { estado, pieza } = props;
  const { en, mide, de, anteriorOcupado } = bloque;
  const { primera, cuantas } = palabrasDe(bloque);
  const trozos = trozosDe(primera, cuantas);
  const caja = cajaDe(trozos);
  const id = `bloque-${en}`;
  const enLaCasilla = (lugar: number): Medidas => {
    const [trozo = caja] = trozosDe(primera + lugar, 1);
    return sitio(trozo, caja);
  };
  const etiqueta = (
    <Casilla
      clase="hilvan__etiqueta"
      nombre="etiqueta"
      leida={leida === en}
      donde={enLaCasilla(0)}
      suya={pieza(`${id}/etiqueta`)}
    >
      {mide + (de === null ? 0 : 1) + (anteriorOcupado ? 2 : 0)}
    </Casilla>
  );
  const papel = trozos.map((trozo, lugar) => (
    <i
      key={trozo.fila}
      className="hilvan__papel"
      data-empieza={lugar === 0 ? '' : undefined}
      data-acaba={lugar === trozos.length - 1 ? '' : undefined}
      style={sitio(trozo, caja)}
    />
  ));
  const { enCurso } = estado;

  if (de !== null) {
    const seLibera = enCurso !== null && 'en' in enCurso && enCurso.en === en;
    const datos = trozosDe(primera + 1, cuantas - 1);
    const suya = cajaDe(datos);
    const sobran = seLibera ? 0 : mide - PALABRA - de.pidio;
    return (
      <div
        className="hilvan__bloque"
        data-estado={seLibera ? 'se-libera' : 'ocupado'}
        style={sitio(caja)}
        {...pieza(id)}
      >
        {papel}
        {etiqueta}
        <span className="hilvan__datos" style={sitio(suya, caja)} {...pieza(`${id}/datos`)}>
          {datos.map((trozo) => (
            <i key={trozo.fila} style={sitio(trozo, suya)} />
          ))}
          {trozosDe(primera + 1 + de.pidio / PALABRA, sobran / PALABRA).map((trozo) => (
            <i key={trozo.fila} className="hilvan__sobra" style={sitio(trozo, suya)} />
          ))}
          <span className="hilvan__dueno" data-se-va={seLibera ? '' : undefined}>
            <b data-valor>{de.nombre}</b>
            {suya.palabras >= 4 && (
              <small>{seLibera ? `${mide - PALABRA} bytes` : `${de.pidio} de ${mide - PALABRA}`}</small>
            )}
          </span>
        </span>
      </div>
    );
  }

  const elegido = busqueda?.elegido === en;
  const descartado = busqueda?.descartado === en;
  const haceFalta = busqueda === null ? 0 : Math.min(busqueda.mide, mide);
  const molde = elegido || descartado ? trozosDe(primera, haceFalta / PALABRA) : [];
  const seParte = elegido && mide - haceFalta >= MINIMO;
  const vacio = cajaDe(trozosDe(primera + 3, cuantas - 4));
  const lugar = estado.lista.indexOf(en);
  const vecino = (salto: 1 | -1): number | string => estado.lista[lugar + salto] ?? LA_LISTA;
  return (
    <div
      className="hilvan__bloque"
      data-estado={elegido ? 'elegido' : descartado ? 'descartado' : 'hueco'}
      style={sitio(caja)}
      {...pieza(id)}
    >
      {papel}
      {molde.map((trozo, cual) => (
        <i
          key={trozo.fila}
          className="hilvan__molde"
          data-corta={seParte && cual === molde.length - 1 ? '' : undefined}
          style={sitio(trozo, caja)}
        />
      ))}
      {vacio.palabras >= 2 && (
        <span className="hilvan__vacio" style={sitio(vacio, caja)}>
          <b data-valor>{mide}</b>
          {vacio.palabras >= 3 && <small>{descartado ? 'no vale' : 'libres'}</small>}
        </span>
      )}
      {etiqueta}
      <Casilla
        clase="hilvan__siguiente"
        nombre="siguiente"
        donde={enLaCasilla(1)}
        suya={pieza(`${id}/siguiente`)}
      >
        {vecino(1)}
      </Casilla>
      <Casilla
        clase="hilvan__anterior"
        nombre="anterior"
        donde={enLaCasilla(2)}
        suya={pieza(`${id}/anterior`)}
      >
        {vecino(-1)}
      </Casilla>
      <Casilla clase="hilvan__pie" nombre="pie" donde={enLaCasilla(cuantas - 1)} suya={pieza(`${id}/pie`)}>
        {mide}
      </Casilla>
    </div>
  );
}

interface Cosido extends Enlace {
  readonly de: string;
  readonly a: string;
  readonly clase: 'lista' | 'vuelta' | 'busca';
}

/** De dónde sale el hilo en la cabecera: del carrete, en la orilla, y del marcador que va a su izquierda. */
const CARRETE: Cabo = { fila: -1, x: ANCHO - 0.22 };
const MARCADOR: Cabo = { fila: -1, x: MARGEN + 5.5 };

function cosidos({ lista, politica, porAqui }: Estado): readonly Cosido[] {
  const lado = 'derecha' as const;
  const enOrden = lista.slice(1).flatMap((siguiente, lugar): readonly Cosido[] => {
    const en = lista[lugar];
    if (en === undefined) return [];
    const [de, a] = [`bloque-${en}`, `bloque-${siguiente}`];
    return [
      { de: `${de}/siguiente`, a, clase: 'lista', lado, desde: caboDe(en, 1), hacia: caboDe(siguiente) },
      { de: `${a}/anterior`, a: de, clase: 'vuelta', lado, desde: caboDe(siguiente, 2), hacia: caboDe(en) },
    ];
  });
  const desdeArriba = (de: string, desde: Cabo, en: number, clase: Cosido['clase']): Cosido => ({
    ...{ de, desde, clase, lado },
    ...{ a: `bloque-${en}`, hacia: caboDe(en) },
  });
  const [primero] = lista;
  return [
    ...(primero === undefined ? [] : [desdeArriba('lista', CARRETE, primero, 'lista')]),
    ...enOrden,
    ...(politica === 'siguiente' && porAqui !== null
      ? [desdeArriba('por-aqui', MARCADOR, porAqui, 'busca')]
      : []),
  ];
}

function Hilos({ estado, relacion, filas }: Pick<Props, 'estado' | 'relacion'> & { readonly filas: number }) {
  const enlaces = cosidos(estado);
  // El que vuelve solo se ve al tocarlo: no reparte carriles con los que están siempre.
  const [ida, vuelta] = [
    enlaces.filter(({ clase }) => clase !== 'vuelta'),
    enlaces.filter(({ clase }) => clase === 'vuelta'),
  ];
  const tendidos = [ida, vuelta].flatMap((unos) => {
    const hilos = tender(unos, HOJA);
    return unos.flatMap((enlace, cual) => {
      const hilo = hilos[cual];
      return hilo === undefined ? [] : [{ enlace, hilo }];
    });
  });
  return (
    <>
      <svg
        className="hilvan__hilos"
        viewBox={`0 0 ${ANCHO} ${filas + BLANCO}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {tendidos.map(({ enlace: { de, a, clase }, hilo }) => (
          <path key={`${de} ${a}`} data-clase={clase} d={hilo.traza} {...relacion(de, a)} />
        ))}
      </svg>
      {tendidos.map(({ enlace: { de, a, clase }, hilo }) => {
        const suSitio: Medidas = { '--x': hilo.x, '--y': hilo.y };
        return (
          <i
            key={`${de} ${a}`}
            className="hilvan__punta"
            data-clase={clase}
            data-sube={hilo.sube ? '' : undefined}
            style={suSitio}
            {...relacion(de, a)}
          />
        );
      })}
    </>
  );
}

const QUE_HACE = { detras: 'mira detrás', delante: 'mira delante', apuntar: 'va a la lista' } as const;
const EN_EL_MARCADOR: Medidas = { '--x': MARCADOR.x };

function Cabecera({ estado: { enCurso, lista, politica, sinSitio }, pieza }: Props) {
  return (
    <div className="hilvan__cabecera">
      {enCurso !== null && (
        <span className="hilvan__peticion" {...pieza('peticion')}>
          <b data-valor>{'bytes' in enCurso ? `pedir(${enCurso.bytes})` : `liberar(${enCurso.nombre})`}</b>
          <small>{'mide' in enCurso ? `necesita ${enCurso.mide}` : QUE_HACE[enCurso.fase]}</small>
        </span>
      )}
      {enCurso === null && sinSitio.length > 0 && (
        <span className="hilvan__sin-sitio">
          <b>nullptr</b> para {sinSitio.join(', ')}
        </span>
      )}
      {politica === 'siguiente' && (
        <span className="hilvan__marcador" style={EN_EL_MARCADOR} {...pieza('por-aqui')}>
          por_aqui
        </span>
      )}
      <span className="hilvan__carrete" data-vacia={lista.length === 0 ? '' : undefined} {...pieza('lista')}>
        {LA_LISTA}
      </span>
    </div>
  );
}

const cuantos = (numero: number, cosa: string): string => `${numero} ${cosa}${numero === 1 ? '' : 's'}`;

function Cuentas({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const huecos = estado.bloques.filter(({ de }) => de === null).map(({ mide }) => mide);
  const cuentas = [
    ['libre', 'libres', huecos.reduce((total, mide) => total + mide, 0)],
    ['mayor', 'mayor', Math.max(0, ...huecos)],
    ['dentro', 'dentro', sobraDentro(estado)],
    ['mirados', 'mirados', estado.mirados],
  ] as const;
  return (
    <div className="hilvan__cuentas" {...pieza('cuentas')}>
      <span data-valor>{`${cuantos(huecos.length, 'hueco')},\n${cuantos(estado.hechas, 'llamada')}`}</span>
      {cuentas.map(([cual, nombre, valor]) => (
        <span key={cual} {...pieza(`cuentas/${cual}`)}>
          <small>{nombre}</small>
          <b data-valor>{valor}</b>
        </span>
      ))}
    </div>
  );
}

function Mandos({ estado: { bloques, enCurso }, actuar, pieza }: Pick<Props, 'estado' | 'actuar' | 'pieza'>) {
  const vivos = bloques.flatMap(({ en, de }) =>
    de === null
      ? []
      : [{ nombre: de.nombre, piezas: [`bloque-${en}`, `bloque-${en}/etiqueta`, `bloque-${en}/datos`] }],
  );
  const nombre = useUltimoTocado(vivos, pieza);
  const manda = enCurso === null ? actuar : null;
  return (
    <div className="hilvan__mandos">
      <span>Pide</span>
      {PIDE.map((bytes) => (
        <button
          key={bytes}
          type="button"
          aria-label={`Pide ${bytes} bytes`}
          disabled={manda === null}
          onClick={() => {
            manda?.({ tipo: 'pedir', bytes });
          }}
        >
          {bytes}
        </button>
      ))}
      <button
        type="button"
        className="hilvan__suelta"
        disabled={manda === null || nombre === undefined}
        onClick={() => {
          if (nombre !== undefined) manda?.({ tipo: 'liberar', nombre });
        }}
      >
        Libera {nombre}
      </button>
    </div>
  );
}

function Vista(props: Props) {
  const { estado, escena, medio, paso, pieza, relacion, actuar } = props;
  const { bloques, terreno } = estado;
  const palabras = terreno / PALABRA;
  const filas = Math.ceil(palabras / POR_RENGLON);
  const ultima = trozosDe(palabras - 1, 1)[0] ?? { fila: 0, desde: 0, palabras: 1 };
  const busqueda = busquedaDe(props);
  const leida = leidaEn(props);
  const manda = escena === MANDA_EN && medio === 'pantalla';
  const medidas: Medidas = { '--filas': filas, '--ancho': ANCHO, '--margen': MARGEN, '--blanco': BLANCO };
  return (
    <Dibujo paso={paso} mira='[data-estado="elegido"], [data-estado="se-libera"]'>
      <div className="hilvan" data-con-mandos={manda ? '' : undefined} style={medidas}>
        <Cabecera {...props} />
        <div className="hilvan__terreno" {...pieza('terreno')}>
          {Array.from({ length: filas }, (_, fila) => {
            const suSitio: Medidas = { '--y': fila };
            return (
              <span key={fila} className="hilvan__direccion" style={suSitio}>
                {fila * POR_RENGLON * PALABRA}
              </span>
            );
          })}
          {bloques.map((bloque) => (
            <BloqueDibujado key={bloque.en} {...{ props, bloque, busqueda, leida }} />
          ))}
          <Casilla
            clase="hilvan__final"
            nombre="final"
            leida={leida === terreno - PALABRA}
            donde={sitio(ultima)}
            suya={pieza('final')}
          >
            {bloques.at(-1)?.de === null ? 1 : 3}
          </Casilla>
          <Hilos estado={estado} relacion={relacion} filas={filas} />
        </div>
        <Cuentas estado={estado} pieza={pieza} />
        {manda && <Mandos {...{ estado, actuar, pieza }} />}
      </div>
    </Dibujo>
  );
}

export default registrarVista(mesaDelAsignador, { Vista, altoFijo: true });
