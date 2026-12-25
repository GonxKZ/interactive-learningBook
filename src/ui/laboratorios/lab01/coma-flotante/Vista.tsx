/**
 * El programa y sus variables arriba, con sus bits repartidos en signo, exponente y fracción. Debajo, el camino
 * de la cuenta y la regla de los números que existen: el resultado exacto cuelga donde cae, y el alfiler solo se clava
 * en una marca.
 */
import { Fragment, useRef, useState } from 'react';
import type { CSSProperties, MouseEventHandler, ReactNode } from 'react';
import type { Avisos } from '#dominio/laboratorios/lab01/comun/camino.ts';
import { MODOS, NOMBRES_DE_FORMATO, patronDeTexto } from '#dominio/laboratorios/lab01/comun/flotante.ts';
import type { NombreDeFormato } from '#dominio/laboratorios/lab01/comun/flotante.ts';
import { enPocasCifras } from '#dominio/laboratorios/lab01/comun/racional.ts';
import type { Racional } from '#dominio/laboratorios/lab01/comun/racional.ts';
import type {
  ConfiguracionDeFlotante,
  VariableViva,
} from '#dominio/laboratorios/lab01/coma-flotante/estado.ts';
import { mesaDeFlotante } from '#dominio/laboratorios/lab01/coma-flotante/mesa.ts';
import { reglaDe } from '#dominio/laboratorios/lab01/coma-flotante/piezas.ts';
import {
  esConstante,
  formatoDe,
  recorrido,
  ZONAS,
} from '#dominio/laboratorios/lab01/coma-flotante/programa.ts';
import type { Zona } from '#dominio/laboratorios/lab01/coma-flotante/programa.ts';
import { escribirLinea, NOMBRES_DE_TIPO } from '#dominio/laboratorios/lab01/coma-flotante/textos.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { useALaVista } from '#ui/instrumentos/comun/a-la-vista.ts';
import { useFilaALaVista } from '#ui/instrumentos/comun/filas.ts';
import { useEfectoDeDibujo } from '#ui/laboratorio/Lienzos.tsx';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Bits } from '#ui/libro/papel/Bits.tsx';
import { potenciaEscrita } from '#ui/libro/papel/bits.ts';
import type { Bit } from '#ui/libro/papel/bits.ts';
import { colocar, marcasVistas, primerBitDistinto } from './regla.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeFlotante>;
type Parte = Pick<Props, 'estado' | 'pieza'>;

const sinAcentos = (codigo: string): string => codigo.replaceAll('`', '');
/** El valor que da el motor para una pieza, sin las marcas del texto del libro. */
const valorDePieza = ({ estado }: Pick<Props, 'estado'>, id: string): string =>
  sinAcentos(mesaDeFlotante.motor.examinar(estado, id)?.valor ?? '');

/** Lo que aún no se sabe es un punto, como en las casillas: el «sin calcular» se lee en la nota de cada pieza. */
const oPunto = (valor: string): string => (valor === 'sin calcular' ? '·' : valor);

/* El programa ------------------------------------------------------------------------------------- */

const SENAL = { hecha: '✓', toca: '▸', pendiente: '' } as const;

const conLineas = (cuantas: number): CSSProperties & Readonly<Record<'--lineas', number>> => ({
  '--lineas': cuantas,
});

function Programa({ estado, pieza }: Parte) {
  const marco = useRef<HTMLOListElement>(null);
  const { lineas, linea, respuestas, vueltas } = estado;
  useEfectoDeDibujo(() => {
    const suya = marco.current?.children[Math.min(linea, lineas.length - 1)];
    if (marco.current === null || !(suya instanceof HTMLElement)) return;
    marco.current.scrollTop = suya.offsetTop - (marco.current.clientHeight - suya.offsetHeight) / 2;
  }, [linea, lineas]);
  return (
    // La pieza es la caja: si fuera la lista, el papel de grupo le quitaría el de lista a sus renglones.
    <div className="flotante__sitio-del-programa" {...pieza('programa')}>
      <ol className="flotante__programa banco__desliza" ref={marco} style={conLineas(lineas.length)}>
        {lineas.map((una, numero) => {
          const va = numero < linea ? 'hecha' : numero === linea ? 'toca' : 'pendiente';
          const respuesta = respuestas[numero] ?? null;
          return (
            <li key={numero}>
              <span
                className="flotante__linea"
                data-va={va}
                {...pieza(`programa/linea-${String(numero + 1)}`)}
              >
                <span aria-hidden="true">{SENAL[va]}</span>
                <code>{escribirLinea(una)}</code>
                {una.clase === 'siguiente' && (
                  <small>{`${String(va === 'hecha' ? una.veces : vueltas)} de ${String(una.veces)}`}</small>
                )}
                {respuesta !== null && <strong>{respuesta ? 'sí' : 'no'}</strong>}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* Las variables ----------------------------------------------------------------------------------- */

interface Campo {
  readonly id: 'signo' | 'exponente' | 'fraccion';
  readonly nombre: string;
  readonly desde: number;
  readonly cuantos: number;
}

const camposDe = (estado: Props['estado']): readonly Campo[] => {
  const { anchura, bitsExponente, bitsFraccion } = formatoDe(estado);
  return [
    { id: 'signo', nombre: '±', desde: anchura - 1, cuantos: 1 },
    { id: 'exponente', nombre: 'exponente', desde: bitsFraccion, cuantos: bitsExponente },
    { id: 'fraccion', nombre: 'fracción', desde: 0, cuantos: bitsFraccion },
  ];
};

interface PropsDeVariable extends Pick<Props, 'estado' | 'pieza' | 'actuar' | 'escena'> {
  readonly una: VariableViva;
  /** El campo que está abierto bit a bit, si hay alguno. */
  readonly abierto: IdPieza | null;
  readonly alAbrir: (campo: IdPieza | null) => void;
}

const CAMPO_ABIERTO = /^(var-[^/]+\/(?:exponente|fraccion))\/bit-\d+$/u;

/** Los campos seguidos, en cuatros. Con la cuenta por dentro, tocar el exponente o la fracción los abre bit a bit. */
function Campos({ una, estado, pieza, actuar, escena, abierto, alAbrir }: PropsDeVariable) {
  const { nombre, patron } = una;
  const { anchura, bitSigno, bitsFraccion } = formatoDe(estado);
  const cambia = actuar !== null && escena === 'libre' && !esConstante(nombre) ? actuar : null;
  const distinto = primerBitDistinto(estado, nombre);
  const campos = camposDe(estado);
  const suyo = campos.find(({ id }) => `var-${nombre}/${id}` === abierto);
  const cifraDe = (posicion: number): '0' | '1' | '·' => {
    if (patron === null) return '·';
    return ((patron >> BigInt(posicion)) & 1n) === 1n ? '1' : '0';
  };
  const bitDe = (posicion: number, campo: Campo): Bit => ({
    id: `var-${nombre}/${campo.id}/bit-${String(posicion)}`,
    valor: patron === null ? null : cifraDe(posicion) === '1' ? 1 : 0,
    // En el exponente, lo que suma. En la fracción, lo que vale detrás de la coma.
    peso: potenciaEscrita(posicion - bitsFraccion),
    alTocar:
      cambia === null
        ? null
        : () => {
            cambia({ tipo: 'alternar-bit', nombre, posicion });
          },
  });
  const posiciones = ({ desde, cuantos }: Campo): readonly number[] =>
    Array.from({ length: cuantos }, (_, lugar) => desde + cuantos - 1 - lugar);
  /** Lo que hace tocar un campo, además de abrir su nota. */
  const alTocar = (id: Campo['id']): MouseEventHandler | undefined => {
    if (id === 'signo') {
      if (cambia === null) return undefined;
      return (evento) => {
        // El toque es para cambiarlo: que no abra además su nota.
        evento.preventDefault();
        cambia({ tipo: 'alternar-bit', nombre, posicion: anchura - 1 });
      };
    }
    if (!estado.porDentro) return undefined;
    return (evento) => {
      if (cambia !== null) evento.preventDefault();
      const campo = `var-${nombre}/${id}`;
      alAbrir(campo === abierto ? null : campo);
    };
  };
  return (
    <>
      <div className="flotante__campos" data-corto={anchura === 8 ? '' : undefined}>
        {campos.map((campo) => (
          <span
            key={campo.id}
            className="flotante__campo"
            data-campo={campo.id}
            data-bit={
              campo.id === 'signo' && patron !== null ? ((patron & bitSigno) === 0n ? 0 : 1) : undefined
            }
            data-abierto={campo === suyo ? '' : undefined}
            {...pieza(`var-${nombre}/${campo.id}`)}
            onClick={alTocar(campo.id)}
          >
            <b data-valor>
              {posiciones(campo).map((posicion, lugar) => (
                <Fragment key={posicion}>
                  {lugar > 0 && (posicion + 1 - campo.desde) % 4 === 0 && ' '}
                  {posicion === distinto ? <u>{cifraDe(posicion)}</u> : cifraDe(posicion)}
                </Fragment>
              ))}
            </b>
          </span>
        ))}
      </div>
      {suyo !== undefined && (
        <Bits
          grupos={[
            { id: null, nombre: null, bits: posiciones(suyo).map((posicion) => bitDe(posicion, suyo)) },
          ]}
          pieza={pieza}
        />
      )}
    </>
  );
}

/** El número. Si no lo es, también su patrón, porque hay muchos `NaN` y todos se escriben igual. */
function loQueVale(dicho: string): string {
  const [valor = '', patron = ''] = dicho.replaceAll('`', '').split(' = ');
  return valor === 'NaN' ? `${valor} ${patron}` : valor;
}

function Variables(props: Props) {
  const { estado, pieza } = props;
  const marco = useRef<HTMLDivElement>(null);
  const [abierto, abrir] = useState<IdPieza | null>(null);
  const linea = estado.lineas[Math.min(estado.linea, estado.lineas.length - 1)];
  const activa = linea === undefined ? null : linea.clase === 'compara' ? linea.b : linea.en;
  const cual = estado.variables.findIndex(({ nombre }) => nombre === activa);
  // Solo al cambiar de variable o de formato: si no, al tocar un bit de otra se iría de la vista.
  useFilaALaVista(marco, '.flotante__variable', cual, estado.formato);
  return (
    <div className="flotante__variables banco__desliza" ref={marco}>
      {estado.variables.map((una) => (
        <div key={una.nombre} className="flotante__variable" {...pieza(`var-${una.nombre}`)}>
          <p className="flotante__renglon">
            <span className="flotante__nombre">{una.nombre}</span>
            <b data-valor>{loQueVale(valorDePieza({ estado }, `var-${una.nombre}`))}</b>
          </p>
          <Campos {...props} una={una} abierto={abierto} alAbrir={abrir} />
        </div>
      ))}
    </div>
  );
}

/* El camino de la cuenta -------------------------------------------------------------------------- */

const DE_MAS = [
  ['guarda', 'g'],
  ['redondeo', 'r'],
  ['pegajoso', 'p'],
] as const;

/** Un significando en columnas: la coma y cada grupo de cuatro caen debajo de los de la fila de encima. */
function EnColumnas({ valor }: { readonly valor: string }) {
  const partes = /^(?<entero>[01]+),(?<fraccion>[01 ]+)(?: \| (?<deMas>[01]+))?$/u.exec(valor)?.groups;
  if (partes === undefined) return oPunto(valor);
  const [entero = '', fraccion = '', deMas = ''] = [
    partes['entero'],
    partes['fraccion']?.replaceAll(' ', ''),
    partes['deMas'],
  ];
  const cifras = `${fraccion}${deMas}`;
  const deCuatro = (desde: number, hasta: number): string =>
    cifras
      .slice(desde, hasta)
      .replaceAll(/\d/gu, (cifra, lugar: number) =>
        (desde + lugar) % 4 === 0 && desde + lugar > 0 ? ` ${cifra}` : cifra,
      );
  return (
    <>
      {`${entero.padStart(2, '\u2007')},${deCuatro(0, fraccion.length)}`}
      {deMas !== '' && <span className="flotante__corte">{deCuatro(fraccion.length, cifras.length)}</span>}
    </>
  );
}

/** Lo que se ve de menos de la primera cifra, en píxeles: con eso quitado, empieza entera al lado de su letra. */
function partida(marco: HTMLElement): number {
  const [rotulo, cifras] = marco.querySelector('p')?.children ?? [];
  const escrito = cifras?.firstChild;
  if (rotulo === undefined || !(escrito instanceof Text)) return 0;
  const rango = document.createRange();
  rango.selectNodeContents(escrito);
  const { left, width } = rango.getBoundingClientRect();
  const tapado = rotulo.getBoundingClientRect().right - left;
  return tapado <= 0 ? 0 : tapado % (width / escrito.length);
}

function Camino({ estado, pieza, medio }: Parte & Pick<Props, 'medio'>) {
  const ventana = useRef<HTMLDivElement>(null);
  const suma = valorDePieza({ estado }, 'camino/registro');
  // «s = a + b: terminado». Delante, lo que cambia en cada paso: la cuenta ya está señalada en el programa.
  const [etapa, cuenta] = valorDePieza({ estado }, 'camino').split(': ').reverse();
  // Lo que se redondea está al final: en cuanto hay algo sumado, la ventana se corre hasta ahí.
  useEfectoDeDibujo(() => {
    const marco = ventana.current;
    if (marco === null) return;
    marco.scrollLeft = /^[01]/u.test(suma) ? marco.scrollWidth : 0;
    marco.scrollLeft -= partida(marco);
  }, [suma]);
  const fila = (id: string, rotulo: string): ReactNode => (
    <p className="flotante__fila" {...pieza(id)}>
      <span>{rotulo}</span>
      <b data-valor>
        <EnColumnas valor={valorDePieza({ estado }, id)} />
      </b>
    </p>
  );
  return (
    <div className="flotante__camino" {...pieza('camino')}>
      <p className="flotante__etapa">
        <b data-valor>{etapa}</b>
        {cuenta !== undefined && <code>{cuenta}</code>}
      </p>
      <div className="flotante__cuentas banco__desliza" ref={ventana} data-medio={medio}>
        {fila('camino/a', 'a')}
        {fila('camino/b', 'b')}
        {fila('camino/registro', '=')}
      </div>
      <div className="flotante__pie-del-camino">
        <p {...pieza('camino/exponente')}>
          <span>exponente</span> <b data-valor>{oPunto(valorDePieza({ estado }, 'camino/exponente'))}</b>
        </p>
        <p className="flotante__de-mas">
          {DE_MAS.map(([id, letra]) => {
            const valor = valorDePieza({ estado }, `camino/registro/${id}`);
            return (
              <span
                key={id}
                data-bit={valor.length === 1 ? valor : 'vacio'}
                {...pieza(`camino/registro/${id}`)}
              >
                {letra} <b data-valor>{valor.length === 1 ? valor : '·'}</b>
              </span>
            );
          })}
        </p>
      </div>
    </div>
  );
}

/* La regla ---------------------------------------------------------------------------------------- */

const en = (lugar: number): CSSProperties & Readonly<Record<'--en', number>> => ({ '--en': lugar });

/** Más cifras de las que guarda un `double`, y no las 55 que puede tener el número entero: esas van en la nota. */
const CIFRAS = 19;
function exactoCorto(exacto: Racional): string {
  const escrito = enPocasCifras(exacto, CIFRAS);
  return escrito.length <= CIFRAS + 5 || escrito.includes('×') ? escrito : `${escrito.slice(0, CIFRAS + 3)}…`;
}

function Regla({ estado, pieza }: Parte) {
  const { abajo, arriba, exacto, alfiler, justo, seSabe } = colocar(estado);
  const regla = reglaDe(estado);
  const elegido = valorDePieza({ estado }, 'regla/elegido');
  // Dos veces las 17 cifras de un `double` no caben, y son las mismas.
  const repetida = justo && estado.formato === 'binary64';
  return (
    <div
      className="flotante__regla"
      data-se-sabe={seSabe ? '' : undefined}
      data-justo={justo ? '' : undefined}
      {...pieza('regla')}
    >
      <p className="flotante__exacto" {...pieza('regla/exacto')}>
        <span>exacto</span> <b data-valor>{regla === null ? 'sin calcular' : exactoCorto(regla.exacto)}</b>
      </p>
      <div className="flotante__eje" aria-hidden="true">
        <i className="flotante__plomada" style={en(exacto)} />
        <i className="flotante__marca" style={en(abajo)} />
        <i className="flotante__marca" style={en(arriba)} />
      </div>
      <p
        className="flotante__elegido"
        style={en(alfiler)}
        data-clavado={regla?.elegido === undefined || regla.elegido === null ? undefined : ''}
        {...pieza('regla/elegido')}
      >
        <i aria-hidden="true" />
        <span>se queda</span> <b data-valor>{oPunto(elegido)}</b>
      </p>
      <p className="flotante__abajo" style={en(abajo)} {...pieza('regla/abajo')}>
        <b data-valor>{oPunto(valorDePieza({ estado }, 'regla/abajo'))}</b>
      </p>
      <p className="flotante__arriba" style={en(arriba)} {...pieza('regla/arriba')}>
        {repetida ? (
          <span>el mismo</span>
        ) : (
          <b data-valor>{oPunto(valorDePieza({ estado }, 'regla/arriba'))}</b>
        )}
      </p>
    </div>
  );
}

const AVISOS: readonly (readonly [string, keyof Avisos, string])[] = [
  ['invalida', 'invalida', 'inválida'],
  ['entre-cero', 'entreCero', 'entre 0'],
  ['desborda', 'desborda', 'desborda'],
  ['se-queda-corto', 'seQuedaCorto', 'corto'],
  ['inexacta', 'inexacta', 'inexacta'],
];

function Sellos({ estado, pieza }: Parte) {
  return (
    <div className="flotante__avisos" {...pieza('avisos')}>
      {AVISOS.map(([id, cual, rotulo]) => (
        <span
          key={id}
          className="flotante__aviso"
          data-encendido={estado.avisos[cual] ? '' : undefined}
          {...pieza(`avisos/${id}`)}
        >
          {rotulo}
        </span>
      ))}
    </div>
  );
}

/* Todos los de 8 bits ----------------------------------------------------------------------------- */

const NOMBRE_DE_ZONA: Readonly<Record<Zona, ReactNode>> = {
  cero: 'el 0',
  'entre-cero-y-uno': 'entre 0 y 1',
  'de-uno-a-dos': 'de 1 a 2',
  'desde-dos': 'de 2 a 240',
  infinito: 'infinito',
  nan: <code>NaN</code>,
  negativos: 'negativos',
};

function ReglaEntera({ hasta, tope }: { readonly hasta: bigint; readonly tope: number }) {
  const marcas = marcasVistas(hasta, tope);
  const camino = marcas.map((donde) => `M${String(Math.round(donde * 10_000) / 10)} 0V20`).join('');
  return (
    <figure className="flotante__entera">
      <svg viewBox="0 0 1000 20" preserveAspectRatio="none" aria-hidden="true">
        <path d={camino} />
      </svg>
      <figcaption>
        <span>0</span>
        <span>{tope / 2}</span>
        <span>{tope}</span>
      </figcaption>
    </figure>
  );
}

function Censo({ estado, pieza, hasta }: Parte & { readonly hasta: bigint }) {
  return (
    <div className="flotante__censo" {...pieza('censo')}>
      <p className="flotante__etapa">
        <b data-valor>{valorDePieza({ estado }, 'censo')}</b>
      </p>
      <ReglaEntera hasta={hasta} tope={240} />
      <ReglaEntera hasta={hasta} tope={2} />
      {ZONAS.map((zona) => {
        const cuantos = Number(valorDePieza({ estado }, `censo/${zona}`));
        const conAncho: CSSProperties & Readonly<Record<'--cuantos', number>> = { '--cuantos': cuantos };
        return (
          <p key={zona} className="flotante__zona" style={conAncho} {...pieza(`censo/${zona}`)}>
            <span>{NOMBRE_DE_ZONA[zona]}</span>
            <i aria-hidden="true" />
            <b data-valor>{cuantos}</b>
          </p>
        );
      })}
    </div>
  );
}

/** En un teléfono no cabe todo a la vez: se ve el sitio donde acaba de pasar algo. */
const LO_QUE_CAMBIA = ['variable', 'fila', 'exacto', 'elegido', 'zona']
  .map((cosa) => `.flotante__${cosa}[data-cambiada]`)
  .join(', ');

function Vista(props: Props) {
  const { estado, pieza } = props;
  const hoja = useALaVista<HTMLDivElement>(LO_QUE_CAMBIA, estado);
  const cuentas = estado.lineas.some(({ clase }) => clase === 'cuenta');
  const hasta = recorrido(estado);
  return (
    <div className="flotante-sitio">
      <div
        className="flotante banco__desliza"
        ref={hoja}
        data-por-dentro={cuentas && estado.porDentro ? '' : undefined}
        data-censo={hasta === null ? undefined : ''}
        data-formato={estado.formato}
      >
        <p className="flotante__formato" {...pieza('formato')}>
          <b data-valor>
            {estado.formato === 'ocho-bits'
              ? 'un formato de 8 bits'
              : sinAcentos(`${NOMBRES_DE_TIPO[estado.formato]}, ${String(formatoDe(estado).anchura)} bits`)}
          </b>
        </p>
        <Programa estado={estado} pieza={pieza} />
        <Variables {...props} />
        {cuentas && estado.porDentro && <Camino estado={estado} pieza={pieza} medio={props.medio} />}
        {cuentas && <Regla estado={estado} pieza={pieza} />}
        {cuentas && <Sellos estado={estado} pieza={pieza} />}
        {hasta !== null && <Censo estado={estado} pieza={pieza} hasta={hasta} />}
      </div>
    </div>
  );
}

/* Lo que se puede cambiar ------------------------------------------------------------------------ */

type AjusteDeFlotante = Ajuste<ConfiguracionDeFlotante>;

const OPERACIONES = [
  { valor: 'sumar', rotulo: '+' },
  { valor: 'restar', rotulo: '−' },
  { valor: 'multiplicar', rotulo: '×' },
  { valor: 'dividir', rotulo: '÷' },
] as const;

const NOMBRES_CORTOS: Readonly<Record<NombreDeFormato, string>> = {
  'ocho-bits': '8 bits',
  binary16: '_Float16',
  bfloat16: 'bfloat16',
  binary32: 'float',
  binary64: 'double',
};

const MODOS_CORTOS = {
  'al-par': 'al más cercano',
  'hacia-cero': 'hacia el 0',
  'hacia-arriba': 'hacia +∞',
  'hacia-abajo': 'hacia −∞',
} as const;

const elDato = (nombre: string): AjusteDeFlotante => ({
  clase: 'texto',
  id: `dato-${nombre}`,
  rotulo: nombre,
  renglones: 1,
  disponible: ({ datos }) => datos.some((uno) => uno.nombre === nombre),
  leer: ({ datos }) => datos.find((uno) => uno.nombre === nombre)?.texto ?? '',
  poner: (configuracion, texto) =>
    patronDeTexto(formatoDe(configuracion), texto) === null
      ? { error: 'Escribe un número, como 0,1, 1/3, 1e-3, inf, NaN o los bits en hexadecimal.' }
      : {
          ...configuracion,
          datos: configuracion.datos.map((uno) => (uno.nombre === nombre ? { nombre, texto } : uno)),
        },
});

const ajustes: readonly AjusteDeFlotante[] = [
  elDato('a'),
  {
    clase: 'elegir',
    id: 'operacion',
    rotulo: 'La cuenta',
    opciones: OPERACIONES,
    leer: ({ lineas }) => lineas.find((una) => una.clase === 'cuenta')?.operacion ?? '',
    poner: (configuracion, valor) => {
      const operacion = OPERACIONES.find((una) => una.valor === valor)?.valor;
      const primera = configuracion.lineas.findIndex(({ clase }) => clase === 'cuenta');
      return operacion === undefined
        ? configuracion
        : {
            ...configuracion,
            lineas: configuracion.lineas.map((una, numero) =>
              una.clase === 'cuenta' && numero === primera ? { ...una, operacion } : una,
            ),
          };
    },
  },
  elDato('b'),
  elDato('c'),
  {
    clase: 'elegir',
    id: 'formato',
    rotulo: 'El formato',
    opciones: NOMBRES_DE_FORMATO.map((uno) => ({ valor: uno, rotulo: NOMBRES_CORTOS[uno] })),
    leer: ({ formato }) => formato,
    poner: (configuracion, valor) => ({
      ...configuracion,
      formato: NOMBRES_DE_FORMATO.find((uno) => uno === valor) ?? configuracion.formato,
    }),
  },
  {
    clase: 'elegir',
    id: 'modo',
    rotulo: 'Redondear',
    opciones: MODOS.map((uno) => ({ valor: uno, rotulo: MODOS_CORTOS[uno] })),
    leer: ({ modo }) => modo,
    poner: (configuracion, valor) => ({
      ...configuracion,
      modo: MODOS.find((uno) => uno === valor) ?? configuracion.modo,
    }),
  },
  {
    clase: 'activar',
    id: 'subnormales',
    rotulo: 'Con subnormales',
    ayuda: 'Sin ellos, entre el 0 y el menor número normal no hay nada.',
    leer: ({ subnormales }) => subnormales,
    poner: (configuracion, subnormales) => ({ ...configuracion, subnormales }),
  },
];

export default registrarVista(mesaDeFlotante, {
  Vista,
  viajes,
  ajustes,
  // Los bits de un campo se ven al tocarlo.
  guardadaEn: (id) => CAMPO_ABIERTO.exec(id)?.[1] ?? null,
});
