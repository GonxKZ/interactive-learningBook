/**
 * La memoria es una tira de papel con una casilla por dirección. Encima están los números que se guardan, partidos en
 * fichas de un byte, y debajo los que se leen. Un hilo une cada ficha con su casilla: si la máquina empieza por el byte
 * que menos pesa, se cruzan todos, y si empieza por el que más, caen rectos.
 */
import { useRef } from 'react';
import type { CSSProperties } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { bitDe } from '#dominio/laboratorios/lab01/comun/bits.ts';
import { LARGO } from '#dominio/laboratorios/lab01/bytes/estado.ts';
import type {
  Acceso,
  AMano,
  ConfiguracionDeBytes,
  EstadoDeBytes,
  Linea,
  Orden,
  VariableDeBytes,
} from '#dominio/laboratorios/lab01/bytes/estado.ts';
import { literalEnC } from '#dominio/laboratorios/lab01/bytes/literal.ts';
import { mesaDeBytes } from '#dominio/laboratorios/lab01/bytes/mesa.ts';
import { byteDe, estaCompleta, variableDe } from '#dominio/laboratorios/lab01/bytes/programa.ts';
import { caracterDe, escribirLinea } from '#dominio/laboratorios/lab01/bytes/textos.ts';
import {
  bytesDe,
  comoSeLee,
  esEnteroSinSigno,
  TIPOS,
  valorEscrito,
} from '#dominio/laboratorios/lab01/bytes/tipos.ts';
import type { Tipo } from '#dominio/laboratorios/lab01/bytes/tipos.ts';
import { useEfectoDeDibujo } from '#ui/laboratorio/Lienzos.tsx';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Bits } from '#ui/libro/papel/Bits.tsx';
import { pesoDe, potenciaEscrita } from '#ui/libro/papel/bits.ts';
import {
  altoDe,
  alturaDe,
  casillasALaVista,
  colocarTaller,
  comoLoVeC,
  cuantasCasillas,
  hiloDe,
  lotesDe,
} from './taller.ts';
import type { Taller, VariableColocada } from './taller.ts';
import { enHex, viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeBytes>;
type Parte = Pick<Props, 'estado' | 'pieza'>;

const sinAcentos = (codigo: string): string => codigo.replaceAll('`', '');
const mirar = (estado: EstadoDeBytes, id: string) => mesaDeBytes.motor.examinar(estado, id);
const valorDePieza = (estado: EstadoDeBytes, id: string): string =>
  sinAcentos(mirar(estado, id)?.valor ?? '');

/* El programa ------------------------------------------------------------------------------------- */

const SENAL = { hecha: '✓', toca: '▸', pendiente: '' } as const;

function Programa({ estado, pieza }: Parte) {
  const marco = useRef<HTMLDivElement>(null);
  const { direccion, lineas, linea } = estado;
  useEfectoDeDibujo(() => {
    const suya = marco.current?.children[Math.min(linea, lineas.length - 1) + 1];
    if (marco.current === null || !(suya instanceof HTMLElement)) return;
    marco.current.scrollTop = suya.offsetTop - (marco.current.clientHeight - suya.offsetHeight) / 2;
  }, [linea, lineas]);
  return (
    <div className="bytes__programa banco__desliza" ref={marco} {...pieza('programa')}>
      <p className="bytes__linea">
        <span aria-hidden="true" />
        <code>{`uint8_t *p = calloc(${String(LARGO)}, 1);  // 0x${direccion.toString(16)}`}</code>
      </p>
      {lineas.map((una, numero) => {
        const va = numero < linea ? 'hecha' : numero === linea ? 'toca' : 'pendiente';
        return (
          <p
            key={numero}
            className="bytes__linea"
            data-va={va}
            {...pieza(`programa/linea-${String(numero + 1)}`)}
          >
            <span aria-hidden="true">{SENAL[va]}</span>
            <code>{escribirLinea(estado, una)}</code>
            {va === 'toca' && estado.hechos > 0 && <small>{`${String(estado.hechos)} ya`}</small>}
          </p>
        );
      })}
    </div>
  );
}

/* La máquina y la norma --------------------------------------------------------------------------- */

/** Las cuatro fichas de un número, de la que más pesa a la que menos, y por cuál empieza la máquina. */
function Reparto({ orden }: { readonly orden: Orden }) {
  const flecha = orden === 'big' ? 'M3 19H41M36 15.5L41 19L36 22.5' : 'M41 19H3M8 15.5L3 19L8 22.5';
  return (
    <svg className="bytes__reparto" viewBox="0 0 44 24" aria-hidden="true">
      {[12, 9, 6, 3].map((alto, lugar) => (
        <rect key={alto} x={1 + 11 * lugar} y={13 - alto} width={9} height={alto} />
      ))}
      <path d={flecha} />
    </svg>
  );
}

function Arbitros({ estado, pieza }: Parte) {
  return (
    <div className="bytes__arbitros">
      <p className="bytes__maquina" data-orden={estado.orden} {...pieza('maquina')}>
        <b data-valor>{valorDePieza(estado, 'maquina')}</b>
        <Reparto orden={estado.orden} />
      </p>
      <p className="bytes__norma" data-dice={comoLoVeC(estado)} {...pieza('norma')}>
        <span>según C,</span> <b data-valor>{valorDePieza(estado, 'norma')}</b>
      </p>
    </div>
  );
}

/* Las variables, partidas en fichas ---------------------------------------------------------------- */

type EnElTaller = CSSProperties & Readonly<Record<`--${string}`, number>>;

/** Lo que vale la variable, si ya tiene todos sus bytes. */
function loQueVale(variable: VariableDeBytes): string {
  const { tipo, patron, llegados } = variable;
  if (estaCompleta(variable)) return sinAcentos(valorEscrito(tipo, patron));
  const cuantos = llegados.filter(Boolean).length;
  return cuantos === 0 ? 'sin valor' : `${String(cuantos)} de ${String(llegados.length)} bytes`;
}

interface PropsDeVariable extends Parte {
  readonly taller: Taller;
  readonly una: VariableColocada;
}

function Variable({ estado, pieza, taller, una }: PropsDeVariable) {
  const variable = variableDe(estado, una.nombre);
  if (variable === undefined) return null;
  const { nombre, tipo, patron, llegados } = variable;
  const entero = typeof comoSeLee(tipo) === 'string';
  const sitio: EnElTaller = {
    '--desde': una.desde,
    '--ancho': una.ancho,
    '--altura': alturaDe(taller, una),
    '--alto': altoDe(una),
    '--primera': una.columna - una.desde + 1,
  };
  return (
    <div
      className="bytes__variable"
      data-encima={una.encima ? '' : undefined}
      data-seguido={una.renglones === 1 ? '' : undefined}
      data-a-la-izquierda={una.columna > una.desde ? '' : undefined}
      style={sitio}
      {...pieza(`var-${nombre}`)}
    >
      <p className="bytes__rotulo">
        <span>
          {tipo} <strong>{nombre}</strong>
          {una.renglones === 1 && ' ='}
        </span>
        <b data-valor>{loQueVale(variable)}</b>
      </p>
      <span className="bytes__fichas">
        {llegados.map((_, lugar) => {
          const peso = llegados.length - 1 - lugar;
          const conPeso: EnElTaller = { '--peso': peso };
          return (
            <span
              key={peso}
              className="bytes__ficha"
              data-llegada={llegados[peso] === true ? '' : undefined}
              style={conPeso}
              {...pieza(`var-${nombre}/byte-${String(peso)}`)}
            >
              <b data-valor>{llegados[peso] === true ? enHex(byteDe(patron, peso)) : '··'}</b>
              {entero && llegados.length > 1 && <small>{potenciaEscrita(8 * peso)}</small>}
            </span>
          );
        })}
      </span>
    </div>
  );
}

function Hilos({
  estado,
  taller,
  largo,
  relacion,
}: Pick<Props, 'estado' | 'relacion'> & { readonly taller: Taller; readonly largo: number }) {
  const deLaLinea = estado.lineas[estado.linea];
  const activa = deLaLinea !== undefined && 'nombre' in deLaLinea ? deLaLinea.nombre : null;
  return (
    <svg
      className="bytes__hilos"
      viewBox={`0 0 ${String(largo)} ${String(taller.alto)}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {taller.variables.flatMap((una) =>
        Array.from({ length: una.bytes }, (_, peso) => {
          const id = `var-${una.nombre}/byte-${String(peso)}`;
          return (mirar(estado, id)?.relaciones ?? []).map(({ hacia }) => (
            <path
              key={id}
              className="bytes__hilo"
              data-activo={una.nombre === activa ? '' : undefined}
              d={hiloDe(taller, una, peso, Number(hacia.split('-').at(-1)))}
              {...relacion(id, hacia)}
            />
          ));
        }),
      )}
    </svg>
  );
}

/* La tira ------------------------------------------------------------------------------------------ */

const DE_MAYOR_A_MENOR = [7, 6, 5, 4, 3, 2, 1, 0] as const;

interface PropsDeTira extends Parte {
  /** El byte que tiene sus bits en grande, si hay alguno. */
  readonly abierto: number | null;
  readonly alMirar: ((en: number) => void) | null;
  /** Cuántas casillas se dibujan. */
  readonly largo: number;
}

function Tira({ estado, pieza, abierto, alMirar, largo }: PropsDeTira) {
  const { memoria, direccion } = estado;
  const lotes = lotesDe(memoria);
  return (
    <div className="bytes__tira" {...pieza('memoria')}>
      {memoria.slice(0, largo).map(({ valor }, en) => {
        const id = `memoria/byte-${String(en)}`;
        const lote = lotes[en] ?? null;
        return (
          <span
            key={en}
            className="bytes__casilla"
            data-lote={lote === null ? undefined : lote % 2}
            data-sigue={lote !== null && lotes[en - 1] === lote ? '' : undefined}
            data-mirando={abierto === en ? '' : undefined}
            {...pieza(id)}
            onClick={
              alMirar === null
                ? undefined
                : () => {
                    alMirar(en);
                  }
            }
          >
            <b data-valor>{enHex(valor)}</b>
            <span className="bytes__bits">
              {DE_MAYOR_A_MENOR.map((bit) => (
                <i key={bit} data-bit={bitDe(BigInt(valor), bit)} />
              ))}
            </span>
            <small aria-hidden="true">
              <span>0x</span>
              {(direccion + en).toString(16)}
            </small>
          </span>
        );
      })}
    </div>
  );
}

function ConHilos({ estado, pieza, relacion, largo, ...deLaTira }: PropsDeTira & Pick<Props, 'relacion'>) {
  const marco = useRef<HTMLDivElement>(null);
  const taller = colocarTaller(estado, largo);
  const [desde, hasta] = casillasALaVista(estado);
  useEfectoDeDibujo(() => {
    const casillas = marco.current?.querySelectorAll<HTMLElement>('.bytes__casilla');
    const [primera, ultima] = [casillas?.[desde], casillas?.[hasta - 1]];
    if (marco.current === null || primera === undefined || ultima === undefined) return;
    const [caja, una, otra] = [marco.current, primera, ultima].map((uno) => uno.getBoundingClientRect());
    if (caja === undefined || una === undefined || otra === undefined) return;
    if (una.left < caja.left) marco.current.scrollLeft += una.left - caja.left - una.width / 2;
    else if (otra.right > caja.right) marco.current.scrollLeft += otra.right - caja.right + una.width / 2;
  }, [desde, hasta]);
  const medidas: EnElTaller = { '--alto': taller.alto, '--tira': taller.tira, '--largo': largo };
  return (
    <div className="bytes__marco banco__desliza" ref={marco}>
      <div className="bytes__taller" style={medidas}>
        <Hilos estado={estado} taller={taller} largo={largo} relacion={relacion} />
        {taller.variables.map((una) => (
          <Variable key={una.nombre} estado={estado} pieza={pieza} taller={taller} una={una} />
        ))}
        <Tira estado={estado} pieza={pieza} largo={largo} {...deLaTira} />
      </div>
    </div>
  );
}

/* El byte abierto y las lecturas --------------------------------------------------------------------- */

interface PropsDeLupa extends Parte {
  readonly alTocar: (bit: number) => void;
}

/** Los ocho bits del byte que se mira, del tamaño de un dedo. */
function Lupa({ estado, pieza, alTocar }: PropsDeLupa) {
  const { mirando, memoria, direccion } = estado;
  const valor = memoria[mirando]?.valor ?? 0;
  return (
    <div className="bytes__lupa">
      <span>{`0x${(direccion + mirando).toString(16)}`}</span>
      <Bits
        forma="cinta"
        pieza={pieza}
        grupos={[
          {
            id: null,
            nombre: null,
            bits: DE_MAYOR_A_MENOR.map((bit) => ({
              id: `memoria/byte-${String(mirando)}/bit-${String(bit)}`,
              valor: bitDe(BigInt(valor), bit),
              peso: pesoDe(bit, 8, false),
              alTocar: () => {
                alTocar(bit);
              },
            })),
          },
        ]}
      />
      <span>{`${String(valor)}, «${caracterDe(valor)}»`}</span>
    </div>
  );
}

function Lecturas({ estado, pieza }: Parte) {
  const partes = mirar(estado, 'lecturas')?.partes ?? [];
  return (
    <div className="bytes__lecturas" {...pieza('lecturas')}>
      <div className="bytes__lentes banco__desliza">
        <p className="bytes__desde">
          se lee <b data-valor>{valorDePieza(estado, 'lecturas')}</b>
        </p>
        {partes.map((id) => (
          <span key={id} className="bytes__lente" {...pieza(id)}>
            <small>
              {id === 'lecturas/texto' ? 'texto' : id.slice('lecturas/'.length).replace('-', '_')}
            </small>
            <b data-valor>{valorDePieza(estado, id)}</b>
          </span>
        ))}
      </div>
    </div>
  );
}

function Vista({ estado, pieza, relacion, escena, medio, actuar }: Props) {
  const mueve = escena === 'libre' ? actuar : null;
  const { mirando } = estado;
  return (
    <div
      className="bytes banco__desliza"
      data-medio={medio}
      data-dice={comoLoVeC(estado)}
      data-se-toca={mueve === null ? undefined : ''}
    >
      <Programa estado={estado} pieza={pieza} />
      <Arbitros estado={estado} pieza={pieza} />
      <ConHilos
        estado={estado}
        pieza={pieza}
        relacion={relacion}
        largo={cuantasCasillas(estado, medio)}
        abierto={mueve === null ? null : mirando}
        alMirar={
          mueve === null
            ? null
            : (en) => {
                mueve({ tipo: 'mirar', en });
              }
        }
      />
      {mueve !== null && (
        <Lupa
          estado={estado}
          pieza={pieza}
          alTocar={(bit) => {
            mueve({ tipo: 'alternar-bit', byte: mirando, bit });
          }}
        />
      )}
      <Lecturas estado={estado} pieza={pieza} />
    </div>
  );
}

/* Lo que se puede cambiar ------------------------------------------------------------------------ */

type AjusteDeBytes = Ajuste<ConfiguracionDeBytes>;
type DeClase<Clase extends Linea['clase']> = Extract<Linea, { clase: Clase }>;

const laQueDeclara = ({ lineas }: ConfiguracionDeBytes): DeClase<'declara'> | undefined =>
  lineas.find((una) => una.clase === 'declara');
const laQueGuarda = ({ lineas }: ConfiguracionDeBytes): DeClase<'guarda'> | undefined =>
  lineas.find((una) => una.clase === 'guarda');
const laQueLee = ({ lineas }: ConfiguracionDeBytes): DeClase<'lee'> | undefined =>
  lineas.find((una) => una.clase === 'lee');

/** Cambia una línea y, si a otra deja de caberle algo, la acerca hasta que quepa. */
function conLinea<Una extends Linea>(
  configuracion: ConfiguracionDeBytes,
  vieja: Una | undefined,
  nueva: Una,
): ConfiguracionDeBytes {
  const lineas = configuracion.lineas.map((una): Linea => (una === vieja ? nueva : una));
  const declaradas = lineas.filter((una) => una.clase === 'declara');
  const tipoDe = (nombre: string): Tipo => declaradas.find((una) => una.nombre === nombre)?.tipo ?? 'uint8_t';
  return {
    ...configuracion,
    lineas: lineas.map((una) => {
      if (una.clase === 'guarda')
        return { ...una, en: Math.min(una.en, LARGO - bytesDe(tipoDe(una.nombre))) };
      return una.clase === 'lee' ? { ...una, en: Math.min(una.en, LARGO - bytesDe(una.tipo)) } : una;
    }),
  };
}

const LOS_TIPOS = TIPOS.map((tipo) => ({ valor: tipo, rotulo: tipo }));
const tipoLeido = (valor: string, si_no: Tipo): Tipo => TIPOS.find((tipo) => tipo === valor) ?? si_no;

const MANERAS: readonly { readonly valor: Acceso | AMano; readonly rotulo: string }[] = [
  { valor: 'memcpy', rotulo: 'con memcpy' },
  { valor: 'puntero', rotulo: 'con un puntero' },
  { valor: 'primero-el-mas', rotulo: 'a mano, el mayor primero' },
  { valor: 'primero-el-menos', rotulo: 'a mano, el menor primero' },
];
const DOS_MANERAS = MANERAS.slice(0, 2);
const esAMano = (como: Acceso | AMano): como is AMano => como !== 'memcpy' && como !== 'puntero';

const comoSeLeeEn = (clase: 'entero' | 'otro'): AjusteDeBytes => ({
  clase: 'elegir',
  id: clase === 'entero' ? 'lectura' : 'lectura-sin-cuenta',
  rotulo: 'Se lee',
  opciones: clase === 'entero' ? MANERAS : DOS_MANERAS,
  disponible: (configuracion) => {
    const linea = laQueLee(configuracion);
    return linea !== undefined && esEnteroSinSigno(linea.tipo) === (clase === 'entero');
  },
  leer: (configuracion) => {
    const como = laQueLee(configuracion)?.como ?? 'memcpy';
    return clase === 'otro' && esAMano(como) ? 'memcpy' : como;
  },
  poner: (configuracion, valor) => {
    const linea = laQueLee(configuracion);
    const como = MANERAS.find((una) => una.valor === valor)?.valor;
    return linea === undefined || como === undefined
      ? configuracion
      : conLinea(configuracion, linea, { ...linea, como });
  },
});

/** Los cuatro tamaños que hay: el último sitio en el que cabe un número depende de cuántos bytes tiene. */
const TAMANOS = [1, 2, 4, 8] as const;

const SIN_SIGNO = { 1: 'uint8_t', 2: 'uint16_t', 4: 'uint32_t', 8: 'uint64_t' } as const;

function conTipoDeX(configuracion: ConfiguracionDeBytes, tipo: Tipo): ConfiguracionDeBytes {
  const linea = laQueDeclara(configuracion);
  if (linea === undefined) return configuracion;
  const texto = literalEnC(tipo, linea.texto) === null ? '1' : linea.texto;
  return conLinea(configuracion, linea, { ...linea, tipo, texto });
}

function conTipoDeY(configuracion: ConfiguracionDeBytes, tipo: Tipo): ConfiguracionDeBytes {
  const linea = laQueLee(configuracion);
  if (linea === undefined) return configuracion;
  const como = esAMano(linea.como) && !esEnteroSinSigno(tipo) ? 'memcpy' : linea.como;
  return conLinea(configuracion, linea, { ...linea, tipo, como });
}

const enQueSitio = (cual: 'x' | 'y', bytes: (typeof TAMANOS)[number]): AjusteDeBytes => {
  const suya = cual === 'x' ? laQueGuarda : laQueLee;
  const deQueTipo = (configuracion: ConfiguracionDeBytes): Tipo | undefined =>
    (cual === 'x' ? laQueDeclara : laQueLee)(configuracion)?.tipo;
  return {
    clase: 'numero',
    id: `sitio-de-${cual}-${String(bytes)}`,
    rotulo: cual === 'x' ? 'x se guarda en p +' : 'y se lee de p +',
    minimo: 0,
    maximo: LARGO - bytes,
    disponible: (configuracion) => {
      const tipo = deQueTipo(configuracion);
      return tipo !== undefined && bytesDe(tipo) === bytes;
    },
    leer: (configuracion) => Math.min(suya(configuracion)?.en ?? 0, LARGO - bytes),
    poner: (configuracion, en) => {
      const tipo = deQueTipo(configuracion);
      // El sitio es para un número de estos bytes: si el de ahora tiene otros, primero se cambia de tipo.
      const cabe =
        tipo !== undefined && bytesDe(tipo) === bytes
          ? configuracion
          : (cual === 'x' ? conTipoDeX : conTipoDeY)(configuracion, SIN_SIGNO[bytes]);
      const linea = suya(cabe);
      return linea === undefined ? cabe : conLinea(cabe, linea, { ...linea, en });
    },
  };
};

const ajustes: readonly AjusteDeBytes[] = [
  {
    clase: 'elegir',
    id: 'orden',
    rotulo: 'La máquina',
    opciones: [
      { valor: 'little', rotulo: 'little-endian' },
      { valor: 'big', rotulo: 'big-endian' },
    ],
    leer: ({ orden }) => orden,
    poner: (configuracion, valor) => ({ ...configuracion, orden: valor === 'big' ? 'big' : 'little' }),
  },
  {
    clase: 'texto',
    id: 'numero',
    rotulo: 'x',
    renglones: 1,
    leer: (configuracion) => laQueDeclara(configuracion)?.texto ?? '',
    poner: (configuracion, texto) => {
      const linea = laQueDeclara(configuracion);
      if (linea === undefined) return configuracion;
      return literalEnC(linea.tipo, texto) === null
        ? { error: `Escribe un número que quepa en un ${linea.tipo}, como 80 o 0x50.` }
        : conLinea(configuracion, linea, { ...linea, texto });
    },
  },
  {
    clase: 'elegir',
    id: 'tipo-de-x',
    rotulo: 'Tipo de x',
    opciones: LOS_TIPOS,
    leer: (configuracion) => laQueDeclara(configuracion)?.tipo ?? '',
    poner: (configuracion, valor) => {
      const linea = laQueDeclara(configuracion);
      return linea === undefined ? configuracion : conTipoDeX(configuracion, tipoLeido(valor, linea.tipo));
    },
  },
  ...TAMANOS.map((bytes) => enQueSitio('x', bytes)),
  {
    clase: 'elegir',
    id: 'tipo-de-y',
    rotulo: 'Tipo de y',
    opciones: LOS_TIPOS,
    leer: (configuracion) => laQueLee(configuracion)?.tipo ?? '',
    poner: (configuracion, valor) => {
      const linea = laQueLee(configuracion);
      return linea === undefined ? configuracion : conTipoDeY(configuracion, tipoLeido(valor, linea.tipo));
    },
  },
  ...TAMANOS.map((bytes) => enQueSitio('y', bytes)),
  comoSeLeeEn('entero'),
  comoSeLeeEn('otro'),
];

/**
 * En la tira los bits son demasiado pequeños para un dedo: se toca el byte, y en la escena libre se abre en grande. Y en papel
 * no se dibujan los bytes que el programa no usa.
 */
function guardadaEn(id: IdPieza): IdPieza | null {
  const [, byte, bit] = /^(memoria\/byte-\d+)(\/bit-\d)?$/u.exec(id) ?? [];
  if (byte === undefined) return null;
  return bit === undefined ? 'memoria' : byte;
}

export default registrarVista(mesaDeBytes, { Vista, viajes, ajustes, guardadaEn });
