/**
 * De arriba abajo, el camino de una letra: el programa, el texto con un tipo de plomo por punto, los bytes en sobres y
 * la bandeja de quien los lee. Abajo, las cuatro medidas del texto.
 *
 * La solapa de cada sobre dice si abre una letra o la sigue. Se ve sin leer ni un bit.
 */
import { useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { CODIFICACIONES } from '#dominio/laboratorios/lab01/texto/codigos.ts';
import { LARGO_MAXIMO } from '#dominio/laboratorios/lab01/texto/estado.ts';
import type { AlFallar, ConfiguracionDeTexto, Linea } from '#dominio/laboratorios/lab01/texto/estado.ts';
import { mesaDeTexto } from '#dominio/laboratorios/lab01/texto/mesa.ts';
import { letrasDe, medir, puntosDe } from '#dominio/laboratorios/lab01/texto/programa.ts';
import {
  bitsDelLector,
  codigoDe,
  dibujarLetra,
  dibujoDe,
  escribirEntrada,
  escribirLinea,
  NOMBRES_DE_CODIFICACION,
} from '#dominio/laboratorios/lab01/texto/textos.ts';
import { useALaVista as useTrozoALaVista } from '#ui/instrumentos/comun/a-la-vista.ts';
import { useFilaALaVista } from '#ui/instrumentos/comun/filas.ts';
import { useEfectoDeDibujo } from '#ui/laboratorio/Lienzos.tsx';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '#ui/laboratorio/vista.ts';
import {
  byteALaVista,
  byteQueToca,
  comoVaLaLinea,
  conQueSeMiran,
  letraDeCadaByte,
  letrasDelTexto,
  loQueQueda,
  puntoQueToca,
  sobreDe,
} from './reparto.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeTexto>;
type Parte = Pick<Props, 'estado' | 'pieza'>;

/** Los emojis y las letras de las banderas traen sus colores. Aquí van a tinta, como lo demás. */
const CON_COLORES = /((?:\p{Emoji_Presentation}|\p{Emoji}\u{FE0F})+)/u;

function Escrito({ texto }: { readonly texto: string }): ReactNode {
  return texto.split(CON_COLORES).map((trozo, cual) =>
    CON_COLORES.test(trozo) ? (
      <span key={cual} className="texto__emoji">
        {trozo}
      </span>
    ) : (
      trozo
    ),
  );
}

const sinAcentos = (codigo: string): string => codigo.replaceAll('`', '');
const enHex = (byte: number): string => byte.toString(16).padStart(2, '0');

/** En cada paso deja a la vista lo que toca, sin mover la página. */
function useALaVista(marco: RefObject<HTMLElement | null>, de: string, cual: number, paso: unknown): void {
  useEfectoDeDibujo(() => {
    const suyo = marco.current?.querySelectorAll<HTMLElement>(de)[cual];
    if (marco.current === null || suyo === undefined) return;
    const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = suyo;
    const { clientWidth, clientHeight } = marco.current;
    marco.current.scrollTo({
      left: offsetLeft - (clientWidth - offsetWidth) / 2,
      // Lo que no cabe entero se ve desde el principio.
      top: offsetTop - Math.max(0, clientHeight - offsetHeight) / 2,
    });
  }, [marco, de, cual, paso]);
}

/** Apunta por qué lados queda algo sin ver. La hoja de estilo desvanece esos bordes. */
function useBordes(marco: RefObject<HTMLElement | null>, lado: 'ancho' | 'alto'): void {
  useEfectoDeDibujo(() => {
    const suyo = marco.current;
    if (suyo === null) return;
    const apuntar = (): void => {
      const { antes, despues } = loQueQueda(
        lado === 'ancho'
          ? { visto: suyo.scrollLeft, cabe: suyo.clientWidth, hay: suyo.scrollWidth }
          : { visto: suyo.scrollTop, cabe: suyo.clientHeight, hay: suyo.scrollHeight },
      );
      suyo.toggleAttribute('data-queda-antes', antes);
      suyo.toggleAttribute('data-queda-despues', despues);
    };
    const alCambiarElPapel = new ResizeObserver(apuntar);
    alCambiarElPapel.observe(suyo);
    suyo.addEventListener('scroll', apuntar, { passive: true });
    apuntar();
    return () => {
      alCambiarElPapel.disconnect();
      suyo.removeEventListener('scroll', apuntar);
    };
  });
}

/* El programa ------------------------------------------------------------------------------------- */

const SENAL = { hecha: '✓', toca: '▸', pendiente: '', parada: '✗' } as const;

function Programa({ estado, pieza }: Parte) {
  const marco = useRef<HTMLOListElement>(null);
  const { entrada, lineas, linea: actual, hechos, texto, bytes, parada } = estado;
  // Delante de todas va la que da el texto o los bytes.
  useALaVista(marco, '.texto__linea', Math.min(actual + 1, lineas.length), estado);
  return (
    // La pieza es la caja: si fuera la lista, el papel de grupo le quitaría el de lista a sus renglones.
    <div className="texto__sitio-del-programa" {...pieza('programa')}>
      <ol className="texto__programa banco__desliza" ref={marco}>
        <li>
          <span className="texto__linea" {...pieza('programa/entrada')}>
            <span aria-hidden="true" />
            <code>
              <Escrito texto={escribirEntrada(entrada)} />
            </code>
          </span>
        </li>
        {lineas.map((linea, numero) => {
          const va = comoVaLaLinea(estado, numero);
          const deCuantos = linea.clase === 'escribe' ? texto.length : bytes.length;
          const aMedias = va === 'toca' && hechos > 0 && parada === null;
          return (
            <li key={numero}>
              <span className="texto__linea" data-va={va} {...pieza(`programa/linea-${String(numero + 1)}`)}>
                <span aria-hidden="true">{SENAL[va]}</span>
                <code>{escribirLinea(linea)}</code>
                {aMedias && <small>{`${String(hechos)} de ${String(deCuantos)}`}</small>}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* El texto ---------------------------------------------------------------------------------------- */

/** El número de un punto sin su `U+`, que está escrito una sola vez al principio del renglón. */
const numeroDe = (punto: number): string => codigoDe(punto).replace('U+', '');

/** Un tipo de plomo: la letra en la cara y su número debajo. */
function Tipo({ punto, sola = false }: { readonly punto: number; readonly sola?: boolean }) {
  const dibujo = dibujoDe(punto);
  const cara = dibujo?.replaceAll('\\', '') ?? numeroDe(punto);
  const deColores = CON_COLORES.test(cara) ? ' texto__emoji' : '';
  return (
    <>
      <b data-valor className={`texto__cara${deColores}`} data-sin-cara={dibujo === null ? '' : undefined}>
        {cara}
      </b>
      {!sola && dibujo !== null && <small>{numeroDe(punto)}</small>}
    </>
  );
}

function Texto({ estado, pieza }: Parte) {
  const marco = useRef<HTMLDivElement>(null);
  const toca = puntoQueToca(estado);
  useALaVista(marco, '.texto__tipo', toca ?? 0, estado);
  useBordes(marco, 'ancho');
  const hay = estado.texto.length > 0;
  return (
    <div className="texto__renglon" {...pieza('texto')}>
      <span className="texto__nombre">t{hay && <small>U+</small>}</span>
      <div className="texto__letras banco__desliza" ref={marco}>
        {letrasDelTexto(estado.texto).map((lugares) => (
          <span key={lugares[0]} className="texto__letra" data-junta={lugares.length > 1 ? '' : undefined}>
            {lugares.map((lugar) => (
              <span
                key={lugar}
                className="texto__tipo"
                data-toca={lugar === toca ? '' : undefined}
                {...pieza(`texto/punto-${String(lugar + 1)}`)}
              >
                <Tipo punto={estado.texto[lugar] ?? 0} />
              </span>
            ))}
          </span>
        ))}
        {!hay && <span className="texto__vacio">nada todavía</span>}
      </div>
    </div>
  );
}

/* Los bytes --------------------------------------------------------------------------------------- */

interface PropsDeBytes extends Parte {
  readonly elegido: number;
  readonly alElegir: ((byte: number) => void) | null;
}

function Bytes({ estado, pieza, elegido, alElegir }: PropsDeBytes) {
  const marco = useRef<HTMLDivElement>(null);
  const { bytes, hechos, leyendo } = estado;
  const [toca, enUtf8, letras] = [
    byteQueToca(estado),
    conQueSeMiran(estado) === 'utf-8',
    letraDeCadaByte(estado),
  ];
  useFilaALaVista(marco, '.texto__sobre', byteALaVista(estado), estado);
  useBordes(marco, 'alto');
  return (
    <div className="texto__renglon texto__renglon--bytes" {...pieza('bytes')}>
      <span className="texto__nombre">b</span>
      <div
        className="texto__sobres banco__desliza"
        ref={marco}
        data-de-dos={conQueSeMiran(estado) === 'utf-16-le' ? '' : undefined}
      >
        {bytes.map((byte, numero) => {
          const id = `bytes/byte-${String(numero)}`;
          const { papel, marca, carga } = sobreDe(byte);
          const letra = letras[numero] ?? null;
          return (
            <span
              key={numero}
              className="texto__sobre"
              data-papel={enUtf8 ? papel : undefined}
              data-letra={letra === null ? undefined : letra % 2}
              data-empieza={letra !== null && letras[numero - 1] !== letra ? '' : undefined}
              data-toca={numero === toca ? '' : undefined}
              data-leido={leyendo !== null && numero < hechos ? '' : undefined}
              data-mirado={alElegir !== null && numero === elegido ? '' : undefined}
              {...pieza(id)}
              onClick={
                alElegir === null
                  ? undefined
                  : () => {
                      alElegir(numero);
                    }
              }
            >
              {enUtf8 && (
                <span className="texto__solapa" {...pieza(`${id}/marca`)}>
                  <i data-valor>{marca}</i>
                </span>
              )}
              {enUtf8 && carga !== '' && (
                <span className="texto__carga" {...pieza(`${id}/carga`)}>
                  <i data-valor>{carga}</i>
                </span>
              )}
              <b data-valor className="texto__hex">
                {enHex(byte)}
              </b>
            </span>
          );
        })}
        {bytes.length === 0 && <span className="texto__vacio">nada todavía</span>}
      </div>
    </div>
  );
}

/** El byte elegido, con los bits del tamaño de un dedo. */
function Lupa({
  byte,
  numero,
  alTocar,
}: {
  readonly byte: number;
  readonly numero: number;
  readonly alTocar: (bit: number) => void;
}) {
  return (
    <div className="texto__lupa" role="group" aria-label={`Los bits de b[${String(numero)}]`}>
      <span>{`b[${String(numero)}]`}</span>
      {[7, 6, 5, 4, 3, 2, 1, 0].map((bit) => {
        const valor = (byte >> bit) & 1;
        return (
          <button
            key={bit}
            type="button"
            data-bit={valor}
            aria-label={`Bit ${String(bit)}: ${String(valor)}. Cambiarlo`}
            onClick={() => {
              alTocar(bit);
            }}
          >
            {valor}
          </button>
        );
      })}
    </div>
  );
}

/* Quien lee --------------------------------------------------------------------------------------- */

function Lector({ estado, pieza }: Parte) {
  const marco = useRef<HTMLSpanElement>(null);
  const { leyendo, leidos, lector, bytes } = estado;
  useALaVista(marco, '.texto__trozo', Math.max(0, leidos.length - 1), estado);
  useBordes(marco, 'ancho');
  if (leyendo === null) {
    return <div className="texto__lector texto__lector--quieto">Todavía no está leyendo nadie.</div>;
  }
  const espera = mesaDeTexto.motor.examinar(estado, 'lector/espera')?.valor ?? '';
  const primero = bytes[lector.desde];
  const lleva =
    lector.faltan === 0 || primero === undefined
      ? null
      : leyendo.codificacion === 'utf-8'
        ? sinAcentos(bitsDelLector(lector, primero))
        : lector.llevo.toString(16);
  return (
    <div className="texto__lector" data-a-medias={lleva === null ? undefined : ''} {...pieza('lector')}>
      <span className="texto__quien">{`lee ${NOMBRES_DE_CODIFICACION[leyendo.codificacion]}`}</span>
      <span className="texto__espera" {...pieza('lector/espera')}>
        espera <b data-valor>{sinAcentos(espera)}</b>
      </span>
      <span className="texto__bandeja">
        {lleva !== null && (
          <span className="texto__lleva" {...pieza('lector/lleva')}>
            <b data-valor>{lleva}</b>
          </span>
        )}
      </span>
      <span className="texto__trozos banco__desliza" ref={marco}>
        {leidos.map(({ punto, desde, hasta }, cual) => (
          <span
            key={cual}
            className="texto__trozo"
            data-roto={punto === null ? '' : undefined}
            {...pieza(`lector/trozo-${String(cual + 1)}`)}
          >
            {punto === null ? (
              <b data-valor>{bytes.slice(desde, hasta).map(enHex).join(' ')}</b>
            ) : (
              <Tipo punto={punto} sola />
            )}
          </span>
        ))}
      </span>
    </div>
  );
}

/* Cuánto mide ------------------------------------------------------------------------------------- */

function Medidas({ estado, pieza }: Parte) {
  const { bytes, unidades, puntos, letras } = medir(estado.texto);
  const cuatro: readonly (readonly [string, number, string])[] = [
    ['bytes', bytes, bytes === 1 ? 'byte UTF-8' : 'bytes UTF-8'],
    ['unidades', unidades, 'de 16 bits'],
    ['puntos', puntos, puntos === 1 ? 'punto' : 'puntos'],
    ['letras', letras, letras === 1 ? 'letra' : 'letras'],
  ];
  return (
    <div className="texto__medidas" {...pieza('medidas')}>
      {/* Lo que se mide es el texto, aunque los sobres sean de otra cosa. */}
      <span className="texto__nombre">t</span>
      {cuatro.map(([id, cuanto, rotulo]) => (
        <span key={id} className="texto__medida" {...pieza(`medidas/${id}`)}>
          <b>{cuanto}</b>
          <span>{rotulo}</span>
          {id === 'letras' && (
            <span className="solo-lector">{letrasDe(estado.texto).map(dibujarLetra).join(' ')}</span>
          )}
        </span>
      ))}
    </div>
  );
}

const LO_QUE_CAMBIA = ['tipo', 'sobre', 'lleva', 'trozo']
  .map((cosa) => `.texto__${cosa}[data-cambiada]`)
  .join(', ');

function Vista({ estado, pieza, escena, actuar }: Props): ReactNode {
  const [elegido, elegir] = useState(0);
  const seLee = estado.lineas.some(({ clase }) => clase === 'lee');
  const suelta = escena === 'libre' && actuar !== null;
  const numero = Math.min(elegido, estado.bytes.length - 1);
  const byte = estado.bytes[numero];
  // Con la letra al doble no cabe todo a la vez: se ve el sitio donde acaba de pasar algo.
  const hoja = useTrozoALaVista<HTMLDivElement>(LO_QUE_CAMBIA, estado);
  useBordes(hoja, 'alto');
  return (
    <div className="texto-sitio">
      <div className="texto banco__desliza" data-lee={seLee ? '' : undefined} ref={hoja}>
        <Programa estado={estado} pieza={pieza} />
        <Texto estado={estado} pieza={pieza} />
        <Bytes estado={estado} pieza={pieza} elegido={numero} alElegir={suelta ? elegir : null} />
        {suelta && (
          <div className="texto__sitio-de-la-lupa">
            {byte !== undefined && (
              <Lupa
                byte={byte}
                numero={numero}
                alTocar={(bit) => {
                  actuar({ tipo: 'alternar-bit', byte: numero, bit });
                }}
              />
            )}
          </div>
        )}
        {seLee && <Lector estado={estado} pieza={pieza} />}
        <Medidas estado={estado} pieza={pieza} />
      </div>
    </div>
  );
}

/* Lo que se puede cambiar ------------------------------------------------------------------------ */

type AjusteDeTexto = Ajuste<ConfiguracionDeTexto>;
type LineaDe<Clase extends Linea['clase']> = Extract<Linea, { clase: Clase }>;

const esDe =
  <Clase extends Linea['clase']>(clase: Clase) =>
  (linea: Linea): linea is LineaDe<Clase> =>
    linea.clase === clase;

const laQueEscribe = ({ lineas }: ConfiguracionDeTexto) => lineas.find(esDe('escribe'));
const laQueLee = ({ lineas }: ConfiguracionDeTexto) => lineas.find(esDe('lee'));

/** Cambia la primera línea de esa clase, que es la que enseñan los ajustes. */
const conLinea = (configuracion: ConfiguracionDeTexto, nueva: Linea): ConfiguracionDeTexto => ({
  ...configuracion,
  lineas: configuracion.lineas.map((linea, numero, todas) =>
    numero === todas.findIndex(({ clase }) => clase === nueva.clase) ? nueva : linea,
  ),
});

const CODIFICACIONES_ESCRITAS = CODIFICACIONES.map((una) => ({
  valor: una,
  rotulo: NOMBRES_DE_CODIFICACION[una],
}));

const FALLOS: readonly { readonly valor: AlFallar; readonly rotulo: string }[] = [
  { valor: 'sustituir', rotulo: 'pone � y sigue' },
  { valor: 'parar', rotulo: 'se para' },
  { valor: 'sin-mirar', rotulo: 'no lo mira' },
];

const EN_HEXADECIMAL = /^(?:[0-9a-f]{2}\s*)*$/iu;
const TEXTO_DE_PARTIDA = 'año';
const BYTES_DE_PARTIDA = [0xc3, 0xb1] as const;

const ajustes: readonly AjusteDeTexto[] = [
  {
    clase: 'elegir',
    id: 'empieza-con',
    rotulo: 'El programa empieza con',
    opciones: [
      { valor: 'texto', rotulo: 'un texto' },
      { valor: 'bytes', rotulo: 'unos bytes' },
    ],
    leer: ({ entrada }) => entrada.clase,
    poner: (configuracion, valor) => {
      if (valor === configuracion.entrada.clase) return configuracion;
      const lee: Linea = laQueLee(configuracion) ?? {
        clase: 'lee',
        codificacion: 'utf-8',
        alFallar: 'sustituir',
      };
      return valor === 'bytes'
        ? { entrada: { clase: 'bytes', bytes: BYTES_DE_PARTIDA }, lineas: [lee] }
        : {
            entrada: { clase: 'texto', texto: TEXTO_DE_PARTIDA },
            lineas: [{ clase: 'escribe', codificacion: lee.codificacion }, lee],
          };
    },
  },
  {
    clase: 'texto',
    id: 'texto',
    rotulo: 'El texto',
    renglones: 1,
    disponible: ({ entrada }) => entrada.clase === 'texto',
    leer: ({ entrada }) => (entrada.clase === 'texto' ? entrada.texto : ''),
    poner: (configuracion, texto) => {
      const cuantos = puntosDe(texto).length;
      return cuantos > LARGO_MAXIMO
        ? { error: `Caben ${String(LARGO_MAXIMO)} puntos como mucho, y ese texto tiene ${String(cuantos)}.` }
        : { ...configuracion, entrada: { clase: 'texto', texto } };
    },
  },
  {
    clase: 'texto',
    id: 'bytes',
    rotulo: 'Los bytes, en hexadecimal',
    renglones: 1,
    disponible: ({ entrada }) => entrada.clase === 'bytes',
    leer: ({ entrada }) => (entrada.clase === 'bytes' ? entrada.bytes.map(enHex).join(' ') : ''),
    poner: (configuracion, escrito) => {
      const limpio = escrito.trim();
      if (!EN_HEXADECIMAL.test(limpio)) {
        return { error: 'Escribe dos cifras en hexadecimal por cada byte, como c3 b1.' };
      }
      const bytes = (limpio.match(/[0-9a-f]{2}/giu) ?? []).map((byte) => Number.parseInt(byte, 16));
      return bytes.length > 4 * LARGO_MAXIMO
        ? {
            error: `Caben ${String(4 * LARGO_MAXIMO)} bytes como mucho, y has puesto ${String(bytes.length)}.`,
          }
        : { ...configuracion, entrada: { clase: 'bytes', bytes } };
    },
  },
  {
    clase: 'elegir',
    id: 'escribe-en',
    rotulo: 'Se escribe en',
    disponible: (configuracion) => laQueEscribe(configuracion) !== undefined,
    opciones: CODIFICACIONES_ESCRITAS,
    leer: (configuracion) => laQueEscribe(configuracion)?.codificacion ?? '',
    poner: (configuracion, valor) => {
      const codificacion = CODIFICACIONES.find((una) => una === valor);
      return codificacion === undefined
        ? configuracion
        : conLinea(configuracion, { clase: 'escribe', codificacion });
    },
  },
  {
    clase: 'elegir',
    id: 'lee-en',
    rotulo: 'Se lee en',
    disponible: (configuracion) => laQueLee(configuracion) !== undefined,
    opciones: CODIFICACIONES_ESCRITAS,
    leer: (configuracion) => laQueLee(configuracion)?.codificacion ?? '',
    poner: (configuracion, valor) => {
      const [codificacion, linea] = [CODIFICACIONES.find((una) => una === valor), laQueLee(configuracion)];
      if (codificacion === undefined || linea === undefined) return configuracion;
      // El que no mira solo sabe leer UTF-8.
      const alFallar =
        codificacion !== 'utf-8' && linea.alFallar === 'sin-mirar' ? 'sustituir' : linea.alFallar;
      return conLinea(configuracion, { ...linea, codificacion, alFallar });
    },
  },
  {
    clase: 'elegir',
    id: 'al-fallar',
    rotulo: 'Con un byte que no vale',
    disponible: (configuracion) => laQueLee(configuracion) !== undefined,
    opciones: FALLOS,
    leer: (configuracion) => laQueLee(configuracion)?.alFallar ?? '',
    poner: (configuracion, valor) => {
      const [alFallar, linea] = [FALLOS.find((uno) => uno.valor === valor)?.valor, laQueLee(configuracion)];
      if (alFallar === undefined || linea === undefined) return configuracion;
      const codificacion = alFallar === 'sin-mirar' ? 'utf-8' : linea.codificacion;
      return conLinea(configuracion, { ...linea, alFallar, codificacion });
    },
  },
];

export default registrarVista(mesaDeTexto, { Vista, viajes, ajustes });
