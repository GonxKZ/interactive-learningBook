import type { CSSProperties } from 'react';
import { copiaDe, enMemoria } from '#dominio/laboratorios/lab02/coherencia/protocolo.ts';
import { sePuedeLeer } from '#dominio/laboratorios/lab02/coherencia/tabla.ts';
import { mesaDeOrden } from '#dominio/laboratorios/lab02/orden/mesa.ts';
import { esperaAlBufer, mismoFinal } from '#dominio/laboratorios/lab02/orden/modelo.ts';
import { enCodigo, enCodigoLaEscritura } from '#dominio/laboratorios/lab02/orden/textos.ts';
import type { Accion, Escritura, Modelo } from '#dominio/laboratorios/lab02/orden/tipos.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import {
  clavadaEnLaCache,
  clavadaEnLaMemoria,
  estaParado,
  finalDeLaRonda,
  idDeEscritura,
  idDeFinal,
  lasQueNoHaVisto,
  lugarDelRegistro,
  puestoDe,
  puestosDe,
  registroAlLado,
  tableroDe,
  viajesDe,
} from './geometria.ts';
import { escribirProgramas, leerProgramas } from './programas-escritos.ts';

type Props = PropsDeVista<typeof mesaDeOrden>;
type ParaDibujar = Pick<Props, 'estado' | 'pieza'>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

/** Las medidas que la hoja de estilos necesita saber de una pieza. */
const con = (medidas: Medidas): Medidas => medidas;

/** Una escritura en su cuartilla. Es la misma en el búfer, en la caché y en la memoria. */
function Cuartilla({
  estado,
  pieza,
  escritura,
  noVista = false,
  fuera = false,
}: ParaDibujar & {
  readonly escritura: Escritura;
  /** Si en este paso alguien ha leído esa variable y no la ha encontrado. */
  readonly noVista?: boolean;
  /** Si ya ha salido del búfer: entonces hace falta decir de quién era. */
  readonly fuera?: boolean;
}) {
  return (
    <span
      className="ord-cuartilla"
      data-no-vista={noVista ? '' : undefined}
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

function Programa({
  estado,
  anterior,
  pieza,
  nucleo,
}: ParaDibujar & Pick<Props, 'anterior'> & { readonly nucleo: number }) {
  const { configuracion, maquina } = estado;
  const programa = configuracion.programas[nucleo] ?? [];
  const suyo = maquina.nucleos[nucleo];
  if (suyo === undefined || programa.length === 0)
    return <p className="ord-programa ord-vacio">no hace nada</p>;
  const parado = estaParado(estado, nucleo);
  const antes = anterior?.maquina.nucleos[nucleo]?.hechas ?? suyo.hechas;
  return (
    <ol className="ord-programa" {...pieza(`nucleo-${nucleo}/programa`)}>
      {programa.map((instruccion, sitio) => {
        const registro = registroAlLado(programa, sitio);
        const lectura = registro === null ? null : suyo.registros[lugarDelRegistro(programa, registro)];
        return (
          <li key={sitio}>
            <span
              className="ord-instruccion"
              data-hecha={sitio < suyo.hechas ? '' : undefined}
              data-recien={sitio >= antes && sitio < suyo.hechas ? '' : undefined}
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
                <b data-valor>
                  {lectura === null || lectura === undefined ? '–' : numeroEscrito(lectura.valor)}
                </b>
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** El búfer: un canal con la salida abajo. Las escrituras caen encima y solo sale la del fondo. */
function Bufer({
  estado,
  pieza,
  relacion,
  nucleo,
  escondidas,
}: ParaDibujar &
  Pick<Props, 'relacion'> & { readonly nucleo: number; readonly escondidas: readonly string[] }) {
  const bufer = estado.maquina.nucleos[nucleo]?.bufer ?? [];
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
            />
          ))}
        </div>
      </div>
      <span className="ord-baja" {...relacion(id, hacia)} />
    </div>
  );
}

/** Lo que tiene la caché de un núcleo: una hoja por variable, con la letra de su estado. */
function Cache({ estado, pieza, nucleo }: ParaDibujar & { readonly nucleo: number }) {
  const { caches, configuracion } = estado;
  if (caches === null) return null;
  const id = `nucleo-${nucleo}/cache`;
  return (
    <div className="ord-cache" {...pieza(id)}>
      <span className="ord-cache__nombre">caché</span>
      {configuracion.variables.map((nombre, variable) => {
        const { estado: suyo, datos } = copiaDe(caches, nucleo, variable);
        const vale = sePuedeLeer(suyo);
        const clavada = clavadaEnLaCache(estado, nucleo, variable);
        const valor = datos?.[0]?.valor;
        return (
          <div
            key={nombre}
            className="ord-hoja"
            data-estado={suyo}
            data-caducada={!vale && valor !== undefined ? '' : undefined}
            data-vacia={valor === undefined ? '' : undefined}
            {...pieza(`${id}/${nombre}`)}
          >
            <span className="ord-letra">{suyo}</span>
            {clavada === null ? (
              <span className="ord-valor">
                <i>{nombre}</i> <b data-valor>{valor === undefined ? '' : numeroEscrito(valor)}</b>
              </span>
            ) : (
              <Cuartilla estado={estado} pieza={pieza} escritura={clavada} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function Nucleo({
  estado,
  anterior,
  pieza,
  relacion,
  nucleo,
  escondidas,
}: ParaDibujar &
  Pick<Props, 'anterior' | 'relacion'> & {
    readonly nucleo: number;
    readonly escondidas: readonly string[];
  }) {
  return (
    <div className="ord-nucleo" {...pieza(`nucleo-${nucleo}`)}>
      <p className="ord-nombre">Núcleo {nucleo}</p>
      <Programa estado={estado} anterior={anterior} pieza={pieza} nucleo={nucleo} />
      {estado.configuracion.modelo === 'tso' && (
        <Bufer estado={estado} pieza={pieza} relacion={relacion} nucleo={nucleo} escondidas={escondidas} />
      )}
      <Cache estado={estado} pieza={pieza} nucleo={nucleo} />
    </div>
  );
}

/** La memoria: un sitio por variable, con la última escritura que ha llegado clavada encima. */
function Memoria({ estado, pieza }: ParaDibujar) {
  const { configuracion, caches, maquina } = estado;
  return (
    <div className="ord-memoria" {...pieza('memoria')}>
      <p className="ord-nombre">Memoria</p>
      <div className="ord-tablon" style={con({ '--variables': configuracion.variables.length })}>
        {configuracion.variables.map((nombre, variable) => {
          const clavada = clavadaEnLaMemoria(estado, variable);
          const vigente = maquina.visibles[variable]?.valor ?? 0;
          const valor = caches === null ? vigente : (enMemoria(caches, variable).datos[0]?.valor ?? 0);
          return (
            <div
              key={nombre}
              className="ord-variable"
              data-atrasada={valor === vigente ? undefined : ''}
              {...pieza(`memoria/${nombre}`)}
            >
              {clavada === null ? (
                <span className="ord-valor">
                  <i>{nombre}</i> <b data-valor>{numeroEscrito(valor)}</b>
                </span>
              ) : (
                <Cuartilla estado={estado} pieza={pieza} escritura={clavada} fuera />
              )}
            </div>
          );
        })}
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
  const { filas, columnas } = tableroDe(estado.configuracion);
  // Con dos núcleos y pocos finales, el tablero cabe al lado también en una página de libro.
  const alLado = programas.length <= 2 && columnas.length <= COLUMNAS_CON_LETRA;
  return (
    <div
      className="ord"
      style={con({ '--este-paso': paso, '--nucleos': programas.length })}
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
            />
          ))}
        </div>
        <Memoria estado={estado} pieza={pieza} />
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
