import type { CSSProperties, ReactNode } from 'react';
import { copiaDe, enMemoria } from '#dominio/laboratorios/lab02/coherencia/protocolo.ts';
import { sePuedeLeer } from '#dominio/laboratorios/lab02/coherencia/tabla.ts';
import { mesaDeOrden } from '#dominio/laboratorios/lab02/orden/mesa.ts';
import { esperaAlBufer, mismoFinal } from '#dominio/laboratorios/lab02/orden/modelo.ts';
import { enCodigo, enCodigoLaEscritura } from '#dominio/laboratorios/lab02/orden/textos.ts';
import type { Accion, Escritura, Modelo } from '#dominio/laboratorios/lab02/orden/tipos.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { AtributosDePieza, PropsDeVista } from '#ui/laboratorio/vista.ts';
import {
  clavadaEnLaCache,
  clavadaEnLaMemoria,
  estaParado,
  finalDeLaRonda,
  idDeEscritura,
  idDeFinal,
  lasQueNoHaVisto,
  llegadasDe,
  lugarDelRegistro,
  puestoDe,
  puestosDe,
  registroAlLado,
  tableroDe,
  viajesDe,
} from './geometria.ts';
import { escribirProgramas, leerProgramas } from './programas-escritos.ts';

type Props = PropsDeVista<typeof mesaDeOrden>;
type Tocar = (id: string) => Partial<AtributosDePieza>;
type ParaDibujar = Pick<Props, 'estado'> & { readonly pieza: Tocar };
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

/** Las medidas que la hoja de estilos necesita saber de una pieza. */
const con = (medidas: Medidas): Medidas => medidas;

/** Lo que se dibuja sin que se pueda tocar. */
const INERTE: Tocar = () => ({});
/** La marca de un número que espera a que le llegue el nuevo. Lo que se ve de antes no espera nada. */
const datoDe = (pieza: Tocar) => (pieza === INERTE ? {} : { 'data-valor': '' });

/** Cuándo cambia lo que no espera a que le llegue nada, y cuándo acaba un paso. */
const A_MEDIAS = 0.5;
const AL_FINAL = 0.95;

/** Lo que había, encima de lo que hay, hasta que llega lo que viaja: a medio paso no se puede ver ya lo nuevo. */
const Antes = ({ hasta, children }: { readonly hasta: number; readonly children: ReactNode }) => (
  <div className="ord-antes" style={con({ '--hasta': hasta })} aria-hidden>
    {children}
  </div>
);

/** Una escritura en su cuartilla. Es la misma en el búfer, en la caché y en la memoria. */
function Cuartilla({
  estado,
  pieza,
  escritura,
  noVista = false,
  nueva = false,
  fuera = false,
}: ParaDibujar & {
  readonly escritura: Escritura;
  /** Si en este paso alguien ha leído esa variable y no la ha encontrado. */
  readonly noVista?: boolean;
  /** Si se acaba de hacer: no se ve hasta que llega a su sitio. */
  readonly nueva?: boolean;
  /** Si ya ha salido del búfer: entonces hace falta decir de quién era. */
  readonly fuera?: boolean;
}) {
  return (
    <span
      className="ord-cuartilla"
      data-no-vista={noVista ? '' : undefined}
      data-nueva={nueva ? '' : undefined}
      {...pieza(idDeEscritura(escritura))}
    >
      <b>{enCodigoLaEscritura(estado.configuracion, escritura)}</b>
      {fuera && <small>del {escritura.nucleo}</small>}
    </span>
  );
}

/** Un `xchg` se puede partir detrás del igual y en el paréntesis: con cuatro núcleos no cabe en un renglón. */
function Codigo({ escrito }: { readonly escrito: string }) {
  const [antes = '', despues] = escrito.split('(');
  if (despues === undefined) return <span className="ord-codigo">{escrito}</span>;
  return (
    <span className="ord-codigo ord-codigo--largo">
      {antes}
      <wbr />({despues.replaceAll(' ', '\u00A0')}
    </span>
  );
}

/** El listón de una barrera: cerrado hasta que el búfer está vacío y el núcleo pasa. */
const Liston = () => (
  <svg className="ord-liston" viewBox="0 0 22 12" aria-hidden focusable="false">
    <path className="ord-liston__poste" d="M3 12V5" />
    <path className="ord-liston__brazo" d="M3 6H21" />
    <circle cx="3" cy="6" r="2" />
  </svg>
);

function ElPrograma({ estado, pieza, nucleo }: ParaDibujar & { readonly nucleo: number }) {
  const { configuracion, maquina } = estado;
  const programa = configuracion.programas[nucleo] ?? [];
  const suyo = maquina.nucleos[nucleo];
  if (suyo === undefined || programa.length === 0)
    return <p className="ord-programa ord-vacio">no hace nada</p>;
  const parado = estaParado(estado, nucleo);
  return (
    // La pieza es la caja: si fuera la lista, el papel de grupo le quitaría el de lista a sus renglones.
    <div {...pieza(`nucleo-${nucleo}/programa`)}>
      <ol className="ord-programa">
        {programa.map((instruccion, sitio) => {
          const registro = registroAlLado(programa, sitio);
          const lectura = registro === null ? null : suyo.registros[lugarDelRegistro(programa, registro)];
          return (
            <li key={sitio}>
              <span
                className="ord-instruccion"
                data-hecha={sitio < suyo.hechas ? '' : undefined}
                data-siguiente={sitio === suyo.hechas ? '' : undefined}
                data-parada={sitio === suyo.hechas && parado ? '' : undefined}
                {...pieza(`nucleo-${nucleo}/programa/${sitio}`)}
              >
                <Codigo escrito={enCodigo(configuracion, instruccion)} />
                {esperaAlBufer(instruccion) && configuracion.modelo === 'tso' && <Liston />}
              </span>
              {registro !== null && (
                <span
                  className="ord-registro"
                  data-del-bufer={lectura?.de === 'bufer' ? '' : undefined}
                  {...pieza(`nucleo-${nucleo}/${registro}`)}
                >
                  <b {...datoDe(pieza)}>
                    {lectura === null || lectura === undefined ? '–' : numeroEscrito(lectura.valor)}
                  </b>
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** El programa de un núcleo. Mientras hace una instrucción, sigue marcada y su registro no ha cambiado. */
function Programa({
  estado,
  anterior,
  pieza,
  nucleo,
  hasta,
}: ParaDibujar & Pick<Props, 'anterior'> & { readonly nucleo: number; readonly hasta: number }) {
  const cambia =
    anterior !== null &&
    (anterior.maquina.nucleos[nucleo]?.hechas !== estado.maquina.nucleos[nucleo]?.hechas ||
      estaParado(anterior, nucleo) !== estaParado(estado, nucleo));
  return (
    <div className="ord-sitio">
      <ElPrograma estado={estado} pieza={pieza} nucleo={nucleo} />
      {cambia && (
        <Antes hasta={hasta}>
          <ElPrograma estado={anterior} pieza={INERTE} nucleo={nucleo} />
        </Antes>
      )}
    </div>
  );
}

/** El búfer: un canal con la salida abajo. Las escrituras caen encima y solo sale la del fondo. */
function Bufer({
  estado,
  pieza,
  anterior,
  relacion,
  nucleo,
  escondidas,
}: ParaDibujar &
  Pick<Props, 'anterior' | 'relacion'> & {
    readonly nucleo: number;
    readonly escondidas: readonly string[];
  }) {
  const bufer = estado.maquina.nucleos[nucleo]?.bufer ?? [];
  const deAntes = anterior?.maquina.nucleos[nucleo]?.bufer ?? bufer;
  const id = `nucleo-${nucleo}/bufer`;
  const hacia = estado.caches === null ? 'memoria' : `nucleo-${nucleo}/cache`;
  return (
    <div className="ord-salida" data-parado={estaParado(estado, nucleo) ? '' : undefined}>
      <div className="ord-bufer" style={con({ '--puestos': puestosDe(estado.configuracion) })} {...pieza(id)}>
        <span className="ord-bufer__nombre">búfer</span>
        <div className="ord-canal">
          {bufer.map((escritura) => (
            <Cuartilla
              key={escritura.instruccion}
              estado={estado}
              pieza={pieza}
              escritura={escritura}
              noVista={escondidas.includes(idDeEscritura(escritura))}
              nueva={!deAntes.some(({ instruccion }) => instruccion === escritura.instruccion)}
            />
          ))}
        </div>
      </div>
      <span className="ord-baja" {...relacion(id, hacia)} />
    </div>
  );
}

/** La hoja de una variable en la caché de un núcleo, con la letra de su estado. */
function LaHoja({
  estado,
  pieza,
  nucleo,
  variable,
  children,
}: ParaDibujar & { readonly nucleo: number; readonly variable: number; readonly children?: ReactNode }) {
  const nombre = estado.configuracion.variables[variable] ?? '';
  if (estado.caches === null) return null;
  const { estado: suyo, datos } = copiaDe(estado.caches, nucleo, variable);
  const clavada = clavadaEnLaCache(estado, nucleo, variable);
  const valor = datos?.[0]?.valor;
  return (
    <div
      className="ord-hoja"
      data-estado={suyo}
      data-caducada={!sePuedeLeer(suyo) && valor !== undefined ? '' : undefined}
      data-vacia={valor === undefined ? '' : undefined}
      {...pieza(`nucleo-${nucleo}/cache/${nombre}`)}
    >
      <span className="ord-letra">{suyo}</span>
      {clavada === null ? (
        <span className="ord-valor">
          <i>{nombre}</i> {valor !== undefined && <b {...datoDe(pieza)}>{numeroEscrito(valor)}</b>}
        </span>
      ) : (
        <Cuartilla estado={estado} pieza={pieza} escritura={clavada} />
      )}
      {children}
    </div>
  );
}

/** Lo que tiene la caché de un núcleo: una hoja por variable. */
function Cache({
  estado,
  anterior,
  pieza,
  nucleo,
  llegadas,
}: ParaDibujar &
  Pick<Props, 'anterior'> & { readonly nucleo: number; readonly llegadas: ReadonlyMap<string, number> }) {
  const { caches, configuracion } = estado;
  if (caches === null) return null;
  const id = `nucleo-${nucleo}/cache`;
  return (
    <div className="ord-cache" {...pieza(id)}>
      <span className="ord-cache__nombre">caché</span>
      {configuracion.variables.map((nombre, variable) => {
        const antes = anterior?.caches ?? null;
        const cambia =
          antes !== null && copiaDe(antes, nucleo, variable) !== copiaDe(caches, nucleo, variable);
        return (
          <LaHoja key={nombre} estado={estado} pieza={pieza} nucleo={nucleo} variable={variable}>
            {cambia && anterior !== null && (
              <Antes hasta={llegadas.get(`${id}/${nombre}`) ?? A_MEDIAS}>
                <LaHoja estado={anterior} pieza={INERTE} nucleo={nucleo} variable={variable} />
              </Antes>
            )}
          </LaHoja>
        );
      })}
    </div>
  );
}

/** Cuándo acaba un núcleo su instrucción: al llegar lo último que recibe, o la escritura a donde vaya. */
const loUltimoDe = (nucleo: number, llegadas: ReadonlyMap<string, number>): number => {
  const suyas = [...llegadas].flatMap(([id, cuando]) =>
    id.startsWith(`nucleo-${nucleo}/`) || id.startsWith(`escritura-${nucleo}-`) ? [cuando] : [],
  );
  return suyas.length === 0 ? A_MEDIAS : Math.max(...suyas);
};

type DelNucleo = ParaDibujar &
  Pick<Props, 'anterior' | 'relacion'> & {
    readonly nucleo: number;
    readonly escondidas: readonly string[];
    readonly llegadas: ReadonlyMap<string, number>;
  };

function Nucleo({ estado, anterior, pieza, relacion, nucleo, escondidas, llegadas }: DelNucleo) {
  return (
    <div className="ord-nucleo" {...pieza(`nucleo-${nucleo}`)}>
      <p className="ord-nombre">Núcleo {nucleo}</p>
      <Programa
        estado={estado}
        anterior={anterior}
        pieza={pieza}
        nucleo={nucleo}
        hasta={loUltimoDe(nucleo, llegadas)}
      />
      {estado.configuracion.modelo === 'tso' && (
        <Bufer
          estado={estado}
          anterior={anterior}
          pieza={pieza}
          relacion={relacion}
          nucleo={nucleo}
          escondidas={escondidas}
        />
      )}
      <Cache estado={estado} anterior={anterior} pieza={pieza} nucleo={nucleo} llegadas={llegadas} />
    </div>
  );
}

/** Lo que hay en el sitio de una variable: la última escritura que ha llegado, clavada, o el número que hubiera. */
function LoQueHay({ estado, pieza, variable }: ParaDibujar & { readonly variable: number }) {
  const { configuracion, caches, maquina } = estado;
  const clavada = clavadaEnLaMemoria(estado, variable);
  if (clavada !== null) return <Cuartilla estado={estado} pieza={pieza} escritura={clavada} fuera />;
  const vigente = maquina.visibles[variable]?.valor ?? 0;
  const valor = caches === null ? vigente : (enMemoria(caches, variable).datos[0]?.valor ?? 0);
  return (
    <span className="ord-valor" data-atrasada={valor === vigente ? undefined : ''}>
      <i>{configuracion.variables[variable]}</i> <b {...datoDe(pieza)}>{numeroEscrito(valor)}</b>
    </span>
  );
}

/** Si en un paso cambia lo que hay en el sitio de una variable. */
const cambiaEnLaMemoria = (anterior: Props['estado'], estado: Props['estado'], variable: number): boolean =>
  anterior.maquina.visibles[variable] !== estado.maquina.visibles[variable] ||
  (anterior.caches !== null &&
    estado.caches !== null &&
    enMemoria(anterior.caches, variable) !== enMemoria(estado.caches, variable));

/** La memoria: un sitio por variable. */
function Memoria({ estado, anterior, pieza }: ParaDibujar & Pick<Props, 'anterior'>) {
  const { variables } = estado.configuracion;
  return (
    <div className="ord-memoria" {...pieza('memoria')}>
      <p className="ord-nombre">Memoria</p>
      <div className="ord-tablon" style={con({ '--variables': variables.length })}>
        {variables.map((nombre, variable) => (
          <div key={nombre} className="ord-variable" {...pieza(`memoria/${nombre}`)}>
            <LoQueHay estado={estado} pieza={pieza} variable={variable} />
            {anterior !== null && cambiaEnLaMemoria(anterior, estado, variable) && (
              <Antes hasta={AL_FINAL}>
                <LoQueHay estado={anterior} pieza={INERTE} variable={variable} />
              </Antes>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Con más columnas ya no cabe el puesto de cada final en su hueco. */
const COLUMNAS_CON_LETRA = 4;
/** Los valores que caben seguidos encima de una columna. Con más van de pie, uno debajo de otro. */
const VALORES_SEGUIDOS = 2;
/** Con más filas, en una pantalla estrecha el tablero va al lado de la máquina y no debajo. */
const FILAS_DEBAJO = 6;

/** El tablero: un hueco por cada final que se pueda imaginar, y una ficha en los que ya han salido. */
function Tablero({ estado, pieza }: ParaDibujar) {
  const { filas, columnas, nombres } = tableroDe(estado.configuracion);
  const ahora = finalDeLaRonda(estado);
  const [enFilas, enColumnas] = nombres;
  const conLetra = columnas.length <= COLUMNAS_CON_LETRA;
  const dePie = !conLetra || (columnas[0]?.split(' ').length ?? 0) > VALORES_SEGUIDOS;
  return (
    <div className="ord-finales" {...pieza('finales')}>
      <p className="ord-nombre">
        <span>Finales</span> <span className="ord-ronda">ronda {estado.ronda}</span>
      </p>
      <div
        className="ord-tablero"
        data-con-letra={conLetra ? '' : undefined}
        data-de-pie={dePie ? '' : undefined}
        style={con({ '--columnas': columnas.length })}
      >
        <span className="ord-esquina">{enFilas}</span>
        <span className="ord-encabeza">{enColumnas}</span>
        <span className="ord-esquina" />
        {columnas.map((columna) => (
          <span key={columna} className="ord-columna">
            {columna.split(' ').map((valor, lugar) => (
              <i key={lugar}>{valor}</i>
            ))}
          </span>
        ))}
        {filas.map(({ rotulo, huecos }) => (
          <div key={rotulo} className="ord-fila">
            <span className="ord-rotulo">{rotulo}</span>
            {huecos.map((valores) => {
              const puesto = puestoDe(estado, valores);
              const esAhora = ahora !== null && mismoFinal(ahora, valores);
              return (
                <span
                  key={valores.join()}
                  className="ord-hueco"
                  data-conseguido={puesto === 0 ? undefined : ''}
                  data-ahora={esAhora ? '' : undefined}
                  {...pieza(idDeFinal(valores))}
                >
                  <span className="ord-ficha">{puesto === 0 ? '' : conLetra ? `${puesto}.º` : ''}</span>
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function Vista({ estado, anterior, paso, pieza, relacion }: Props) {
  const { programas } = estado.configuracion;
  const escondidas = lasQueNoHaVisto(anterior, estado);
  const llegadas = llegadasDe(anterior === null ? [] : viajesDe(anterior, estado));
  const { filas, columnas } = tableroDe(estado.configuracion);
  // Con dos núcleos y pocos finales, el tablero cabe al lado también en una página de libro.
  const alLado = programas.length <= 2 && columnas.length <= COLUMNAS_CON_LETRA;
  return (
    <div
      className="ord banco__desliza"
      style={con({
        '--este-paso': paso,
        '--nucleos': programas.length,
        '--columnas': columnas.length,
      })}
      data-nucleos={programas.length}
      data-al-lado={alLado ? '' : undefined}
      data-grande={filas.length > FILAS_DEBAJO ? '' : undefined}
    >
      <div className="ord-maquina">
        <div className="ord-nucleos">
          {programas.map((_, nucleo) => (
            <Nucleo
              key={nucleo}
              estado={estado}
              anterior={anterior}
              pieza={pieza}
              relacion={relacion}
              nucleo={nucleo}
              escondidas={escondidas}
              llegadas={llegadas}
            />
          ))}
        </div>
        <Memoria estado={estado} anterior={anterior} pieza={pieza} />
      </div>
      <Tablero estado={estado} pieza={pieza} />
    </div>
  );
}

const MODELOS: readonly { readonly valor: Modelo; readonly rotulo: string }[] = [
  { valor: 'tso', rotulo: 'con búferes, como un x86' },
  { valor: 'sc', rotulo: 'sin búferes' },
];

export default registrarVista(mesaDeOrden, {
  Vista,
  viajes: ({ anterior, estado }) => viajesDe(anterior, estado),
  // La ronda se vuelve a empezar en cuanto se ha movido algo, no solo al acabar.
  acciones: ({ maquina }): readonly Accion[] =>
    maquina.nucleos.some(({ hechas }) => hechas > 0) ? [{ tipo: 'otra-ronda' }] : [],
  ajustes: [
    {
      clase: 'elegir',
      id: 'modelo',
      rotulo: 'Cómo escriben',
      ayuda: 'Sin búferes, cada escritura llega a la memoria en el acto.',
      opciones: MODELOS,
      leer: ({ modelo }) => modelo,
      poner: (configuracion, valor) => ({
        ...configuracion,
        modelo: MODELOS.find((uno) => uno.valor === valor)?.valor ?? configuracion.modelo,
      }),
    },
    {
      clase: 'texto',
      id: 'programas',
      rotulo: 'Lo que hace cada núcleo',
      ayuda: 'Un renglón por núcleo, de uno a cuatro: `x = 1; mfence; r1 = y`. También `r2 = xchg(y, 1)`.',
      renglones: 4,
      leer: escribirProgramas,
      poner: leerProgramas,
    },
    {
      clase: 'activar',
      id: 'caches',
      rotulo: 'Ver las cachés',
      ayuda: 'Con el protocolo MESI y una línea para cada variable.',
      leer: ({ conCaches }) => conCaches,
      poner: (configuracion, conCaches): Props['configuracion'] => ({ ...configuracion, conCaches }),
    },
  ],
});
