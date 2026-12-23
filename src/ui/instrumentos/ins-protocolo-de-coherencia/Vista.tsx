import type { CSSProperties } from 'react';
import { mesaDeProtocolos } from '#dominio/instrumentos/ins-protocolo-de-coherencia/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-protocolo-de-coherencia/instrumento.ts';
import type {
  Acceso,
  Copia,
  Protocolo,
  Sistema,
  Totales,
} from '#dominio/instrumentos/ins-protocolo-de-coherencia/protocolo.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { AtributosDePieza, AtributosDeRelacion, PropsDeVista } from '#ui/laboratorio/vista.ts';
import {
  centroDe,
  curvaDe,
  hechoDe,
  lineaDe,
  mensajeDe,
  partituraDe,
  sinMensajes,
  variablesDe,
  viajesDe,
} from './geometria.ts';
import type { Nota } from './geometria.ts';
import { escribirLista, leerLista } from './lista-escrita.ts';

type Props = PropsDeVista<typeof mesaDeProtocolos>;
/** Lo que hace tocable cada cosa, o nada si se está enseñando lo de antes. */
interface Manos {
  readonly pieza: (id: string) => Partial<AtributosDePieza>;
  readonly relacion: (desde: string, hacia: string) => Partial<AtributosDeRelacion>;
  /** Si es lo de antes: todavía no ha llegado nada. */
  readonly antes: boolean;
}
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

/** Las medidas que la hoja de estilos necesita saber de una pieza. */
const con = (medidas: Medidas): Medidas => medidas;

const SIGLAS: Readonly<Record<Protocolo, string>> = { msi: 'MSI', mesi: 'MESI', moesi: 'MOESI' };
/** Las que contestan cuando otro pide la línea. */
const RESPONDE = 'MOE';

/** La lista de accesos, como una partitura: un renglón por núcleo, y un círculo lleno si escribe. */
function Partitura({
  nucleos,
  notas,
  nombres,
}: {
  readonly nucleos: number;
  readonly notas: readonly Nota[];
  readonly nombres: readonly string[];
}) {
  return (
    <div className="pro-partitura" style={con({ '--notas': notas.length })}>
      {Array.from({ length: nucleos }, (_, nucleo) => (
        <div key={nucleo} className="pro-renglon">
          <span className="pro-renglon__quien">Núcleo {nucleo}</span>
          {notas.map(({ acceso, cuando }, lugar) => (
            <span key={lugar} className="pro-compas" data-cuando={cuando}>
              {acceso.nucleo === nucleo && (
                <span className="pro-nota" data-clase={acceso.clase}>
                  {nombres[acceso.variable]}
                </span>
              )}
            </span>
          ))}
        </div>
      ))}
      <p className="pro-clave" aria-hidden>
        <span>
          <i className="pro-nota" data-clase="lee" /> lee
        </span>
        <span>
          <i className="pro-nota" data-clase="escribe" /> escribe
        </span>
      </p>
    </div>
  );
}

/** Los números de una línea. El que cambia en este paso espera a que llegue lo que viaja. */
function Numeros({
  sistema,
  linea,
  valores,
  tocada,
  vigentes,
  antes,
}: Pick<Manos, 'antes'> & {
  readonly sistema: Sistema;
  readonly linea: number;
  readonly valores: readonly number[] | null;
  /** La variable de este paso, si es de esta línea. */
  readonly tocada: number | null;
  /** Lo último que se ha escrito en cada una: lo que no coincide está atrasado. */
  readonly vigentes: readonly number[];
}) {
  if (valores === null) return <span className="pro-numeros" />;
  const suyas = variablesDe(sistema, linea);
  const conValor = antes ? null : (tocada ?? suyas[0]?.lugar);
  return (
    <span className="pro-numeros">
      {suyas.map(({ lugar, nombre }) => (
        <span
          key={nombre}
          className="pro-numero"
          data-vieja={valores[lugar] === vigentes[lugar] ? undefined : ''}
        >
          <i>{nombre}</i> <b data-valor={lugar === conValor ? '' : undefined}>{valores[lugar] ?? 0}</b>
        </span>
      ))}
    </span>
  );
}

function Hoja({
  sistema,
  copia,
  id,
  linea,
  tocada,
  vigentes,
  pieza,
  antes,
}: Pick<Manos, 'pieza' | 'antes'> & {
  readonly sistema: Sistema;
  readonly copia: Copia;
  readonly id: string;
  readonly linea: number;
  readonly tocada: number | null;
  readonly vigentes: readonly number[];
}) {
  const { estado, valores } = copia;
  return (
    <div
      className="pro-hoja"
      data-responde={RESPONDE.includes(estado) ? '' : undefined}
      data-caducada={estado === 'I' && valores !== null ? '' : undefined}
      data-vacia={valores === null ? '' : undefined}
      {...pieza(id)}
    >
      <b className="pro-letra">{estado}</b>
      <Numeros
        sistema={sistema}
        linea={linea}
        valores={valores}
        tocada={tocada}
        vigentes={vigentes}
        antes={antes}
      />
    </div>
  );
}

/** Por debajo de las hojas: el mensaje de este paso, de dónde viene la línea y quién se queda sin la suya. */
function Carril({
  sistema,
  sucesos,
  relacion,
  antes,
}: Pick<Props, 'sucesos'> & Pick<Manos, 'relacion' | 'antes'> & { readonly sistema: Sistema }) {
  const { protocolo, variables, lineas } = sistema;
  const nucleos = lineas[0]?.copias.length ?? 0;
  const suyo = hechoDe(sucesos, protocolo);
  if (suyo === null) return <div className="pro-carril" />;
  const { acceso, hecho } = suyo;
  const variable = variables[acceso.variable];
  const linea = variable === undefined ? 0 : lineaDe(variable);
  const idDe = (lugar: number | 'memoria'): string =>
    `${protocolo}/${lugar === 'memoria' ? 'memoria' : `nucleo-${lugar}`}/linea-${linea}`;
  // La petición sale al empezar. De lo demás no se sabe nada hasta que llega.
  const { da, invalidados, escribeMemoria } = antes ? { ...hecho, da: null, invalidados: [] } : hecho;
  const calla = sinMensajes(hecho);
  /** Una flecha es una relación si une una copia con la memoria. De una caché a otra es solo por donde va. */
  const flecha = (lugar: number | 'memoria') => {
    if (da === 'memoria') return { d: curvaDe(lugar, da, nucleos), ...relacion(idDe(lugar), idDe(da)) };
    const suya = lugar === 'memoria' && da !== null ? relacion(idDe(da), idDe(lugar)) : {};
    return { d: curvaDe(da ?? lugar, lugar, nucleos), ...suya };
  };
  const llega = [
    ...(da === null ? [] : [acceso.nucleo]),
    ...(da !== null && escribeMemoria ? (['memoria'] as const) : []),
  ];
  return (
    <div className="pro-carril">
      {da !== null && (
        <svg
          className="pro-hilo"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden
          focusable="false"
        >
          {llega.map((lugar) => (
            <path key={lugar} {...flecha(lugar)} />
          ))}
        </svg>
      )}
      {llega.map((lugar) => (
        <span key={lugar} className="pro-punta" style={con({ '--x': `${centroDe(lugar, nucleos)}%` })} />
      ))}
      {/* Quien manda la línea y se queda sin ella ya se ve en su hilo. */}
      {invalidados
        .filter((nucleo) => nucleo !== da)
        .map((nucleo) => (
          <span key={nucleo} className="pro-pierde" style={con({ '--x': `${centroDe(nucleo, nucleos)}%` })}>
            la pierde
          </span>
        ))}
      <span
        className="pro-mensaje"
        data-calla={calla === null ? undefined : ''}
        style={con({ '--x': `${centroDe(acceso.nucleo, nucleos)}%` })}
      >
        {calla ?? mensajeDe(hecho)}
      </span>
    </div>
  );
}

/** Lo último que se ha escrito en una línea, esté donde esté. */
const vigentesDe = ({ copias, memoria }: Sistema['lineas'][number]): readonly number[] =>
  copias.find(({ estado }) => estado === 'M' || estado === 'O')?.valores ?? memoria;

function Banda({
  sistema,
  sucesos,
  pieza,
  relacion,
  antes,
}: Pick<Props, 'sucesos'> &
  Manos & {
    readonly sistema: Sistema;
  }) {
  const { protocolo, variables, lineas } = sistema;
  const acceso = hechoDe(sucesos, protocolo)?.acceso ?? null;
  const variable = acceso === null ? undefined : variables[acceso.variable];
  const tocadaEn = (linea: number): number | null =>
    acceso !== null && variable !== undefined && lineaDe(variable) === linea ? acceso.variable : null;
  const nucleos = lineas[0]?.copias ?? [];
  return (
    <div className="pro-banda" {...pieza(protocolo)}>
      <b className="pro-siglas">{SIGLAS[protocolo]}</b>
      {nucleos.map((_, nucleo) => (
        <div key={nucleo} className="pro-cache" {...pieza(`${protocolo}/nucleo-${nucleo}`)}>
          {lineas.map((linea, numero) => {
            const copia = linea.copias[nucleo];
            return (
              copia !== undefined && (
                <Hoja
                  key={numero}
                  id={`${protocolo}/nucleo-${nucleo}/linea-${numero}`}
                  sistema={sistema}
                  copia={copia}
                  linea={numero}
                  tocada={tocadaEn(numero)}
                  vigentes={vigentesDe(linea)}
                  pieza={pieza}
                  antes={antes}
                />
              )
            );
          })}
        </div>
      ))}
      <div className="pro-cache pro-memoria" {...pieza(`${protocolo}/memoria`)}>
        {lineas.map((linea, numero) => (
          <div
            key={numero}
            className="pro-hoja pro-hoja--memoria"
            {...pieza(`${protocolo}/memoria/linea-${numero}`)}
          >
            <Numeros
              sistema={sistema}
              linea={numero}
              valores={linea.memoria}
              tocada={tocadaEn(numero)}
              vigentes={vigentesDe(linea)}
              antes={antes}
            />
          </div>
        ))}
      </div>
      <Carril sistema={sistema} sucesos={sucesos} relacion={relacion} antes={antes} />
    </div>
  );
}

const CUENTAS: readonly { readonly que: keyof Totales; readonly rotulo: string }[] = [
  { que: 'peticiones', rotulo: 'peticiones' },
  { que: 'invalidaciones', rotulo: 'copias perdidas' },
  { que: 'entreCaches', rotulo: 'de caché a caché' },
  { que: 'escriturasEnMemoria', rotulo: 'a la memoria' },
  { que: 'verdaderas', rotulo: 'compartición verdadera' },
  { que: 'falsas', rotulo: 'compartición falsa' },
];

/** Las cuentas de los tres, a la par: un palote por cada vez. */
function Cuentas({ sistemas, pieza }: Pick<Manos, 'pieza'> & { readonly sistemas: Estado['sistemas'] }) {
  return (
    <div className="pro-cuentas" style={con({ '--protocolos': sistemas.length })}>
      <div className="pro-cuentas__que">
        <span />
        {CUENTAS.map(({ que, rotulo }) => (
          <span key={que}>{rotulo}</span>
        ))}
      </div>
      {sistemas.map(({ protocolo, totales }) => (
        <div key={protocolo} className="pro-cuenta" {...pieza(`${protocolo}/cuentas`)}>
          <b>{SIGLAS[protocolo]}</b>
          {CUENTAS.map(({ que }) => (
            <span key={que}>
              <b>{totales[que]}</b>
              <i className="pro-palotes" style={con({ '--cuantos': totales[que] })} />
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

function Sistemas({
  sistemas,
  sucesos,
  ...manos
}: Pick<Props, 'sucesos'> & Manos & { readonly sistemas: Estado['sistemas'] }) {
  const nucleos = sistemas[0]?.lineas[0]?.copias ?? [];
  return (
    <div className="pro-sistemas">
      <p className="pro-cabecera">
        <span />
        {nucleos.map((_, nucleo) => (
          <span key={nucleo}>Núcleo {nucleo}</span>
        ))}
        <span>Memoria</span>
      </p>
      {sistemas.map((sistema) => (
        <Banda key={sistema.protocolo} sistema={sistema} sucesos={sucesos} {...manos} />
      ))}
    </div>
  );
}

const SIN_TOCAR: Manos = { pieza: () => ({}), relacion: () => ({}), antes: true };

/** Cuándo se da el cambio: al llegar la línea o, si no viaja nada, a la mitad del paso. */
const AL_LLEGAR = 0.94;
const A_MEDIAS = 0.5;

function Vista({ estado, anterior, configuracion, sucesos, paso, medio, pieza, relacion }: Props) {
  const { nucleos, variables, lista } = configuracion;
  // Con una sola variable en cada línea, las hojas caben de dos en dos.
  const lineas = variables.map(lineaDe);
  const deDosEnDos = lineas.length > 1 && new Set(lineas).size === lineas.length;
  // Mientras el mensaje va de camino, cada caché sigue teniendo lo suyo.
  const deAntes = medio === 'pantalla' ? anterior : null;
  const viaja = anterior !== null && viajesDe(sucesos, anterior).length > 0;
  return (
    <div
      className="pro banco__desliza"
      style={con({
        '--este-paso': paso,
        '--columnas': nucleos + 1,
        '--hasta': viaja ? AL_LLEGAR : A_MEDIAS,
      })}
      data-de-dos-en-dos={deDosEnDos ? '' : undefined}
    >
      <div className="pro-arriba">
        <Partitura
          nucleos={nucleos}
          notas={partituraDe(lista, estado, anterior, sucesos)}
          nombres={variables.map(({ nombre }) => nombre)}
        />
        <div className="pro-sitio">
          <Sistemas
            sistemas={estado.sistemas}
            sucesos={sucesos}
            pieza={pieza}
            relacion={relacion}
            antes={false}
          />
          {deAntes !== null && (
            <div className="pro-antes" aria-hidden>
              <Sistemas sistemas={deAntes.sistemas} sucesos={sucesos} {...SIN_TOCAR} />
            </div>
          )}
        </div>
      </div>
      <div className="pro-sitio">
        <Cuentas sistemas={estado.sistemas} pieza={pieza} />
        {deAntes !== null && (
          <div className="pro-antes" aria-hidden>
            <Cuentas sistemas={deAntes.sistemas} pieza={SIN_TOCAR.pieza} />
          </div>
        )}
      </div>
    </div>
  );
}

/** Con más, los botones ocuparían más que el dibujo. */
const ACCIONES_COMO_MUCHO = 4;

/** Los accesos que el lector puede colar: cada núcleo, leer y escribir. Solo con una variable, que es donde caben. */
function acciones({ sistemas }: Estado): readonly Acceso[] {
  const [sistema] = sistemas;
  if (sistema?.variables.length !== 1) return [];
  const nucleos = sistema.lineas[0]?.copias ?? [];
  if (2 * nucleos.length > ACCIONES_COMO_MUCHO) return [];
  return nucleos.flatMap((_, nucleo): readonly Acceso[] => {
    // Leer lo que ya se tiene en los tres no cambia nada.
    const leCuesta = sistemas.some(({ lineas }) => lineas[0]?.copias[nucleo]?.estado === 'I');
    return [
      ...(leCuesta ? [{ nucleo, clase: 'lee' as const, variable: 0 }] : []),
      { nucleo, clase: 'escribe', variable: 0 },
    ];
  });
}

export default registrarVista(mesaDeProtocolos, {
  Vista,
  viajes: ({ sucesos, anterior }) => viajesDe(sucesos, anterior),
  acciones,
  ajustables: ['cinco-accesos'],
  ajustes: [
    {
      clase: 'texto',
      id: 'lista',
      rotulo: 'La lista de accesos',
      ayuda:
        'Por ejemplo, `0 escribe a; 1 lee b`. Las variables `a` y `b` comparten línea, y `c` tiene la suya.',
      renglones: 3,
      leer: escribirLista,
      poner: leerLista,
    },
  ],
});
