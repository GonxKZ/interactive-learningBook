/**
 * El programa y sus variables arriba, con cada tira de bits partida en signo, exponente y fracción. Debajo, el camino
 * de la cuenta y la regla de los números que existen: el resultado exacto cuelga donde cae, y el alfiler solo se clava
 * en una marca.
 */
import { useRef } from 'react';
import type { CSSProperties, ReactNode } from 'react';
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
import { useEfectoDeDibujo } from '#ui/laboratorio/Lienzos.tsx';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Bits } from '#ui/libro/papel/Bits.tsx';
import { potenciaEscrita } from '#ui/libro/papel/bits.ts';
import type { Bit, GrupoDeBits } from '#ui/libro/papel/bits.ts';
import { bitALaVista, colocar, marcasVistas } from './regla.ts';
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
    <ol
      className="flotante__programa banco__desliza"
      ref={marco}
      style={conLineas(lineas.length)}
      {...pieza('programa')}
    >
      {lineas.map((una, numero) => {
        const va = numero < linea ? 'hecha' : numero === linea ? 'toca' : 'pendiente';
        const respuesta = respuestas[numero] ?? null;
        return (
          <li
            key={numero}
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
          </li>
        );
      })}
    </ol>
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

interface PropsDeVariable extends Pick<Props, 'estado' | 'pieza' | 'actuar' | 'escena' | 'medio'> {
  readonly una: VariableViva;
}

/** Con cada bit suelto: una cinta que se corre hasta lo que hay que mirar. */
function ConBits({ una, estado, pieza, actuar, escena, medio }: PropsDeVariable) {
  const { nombre, patron } = una;
  const ventana = useRef<HTMLDivElement>(null);
  const f = formatoDe(estado);
  const mira = bitALaVista(estado, nombre);
  const cambia = actuar !== null && escena === 'libre' && !esConstante(nombre) ? actuar : null;
  useEfectoDeDibujo(() => {
    const marco = ventana.current;
    const bits = marco?.querySelectorAll<HTMLElement>('.bits__bit');
    const suyo = bits?.[f.anchura - 1 - mira];
    if (marco === null || suyo === undefined) return;
    const [caja, suya] = [marco.getBoundingClientRect(), suyo.getBoundingClientRect()];
    marco.scrollLeft += suya.right - caja.right + (mira === 0 ? 4 : suya.width);
  }, [mira, f, patron === null]);
  const bitDe = (posicion: number, campo: Campo): Bit => ({
    id: `var-${nombre}/${campo.id}/bit-${String(posicion)}`,
    valor: patron === null ? null : ((patron >> BigInt(posicion)) & 1n) === 1n ? 1 : 0,
    // En el exponente, lo que suma. En la fracción, lo que vale detrás de la coma.
    peso: potenciaEscrita(posicion - f.bitsFraccion),
    alTocar:
      cambia === null
        ? null
        : () => {
            cambia({ tipo: 'alternar-bit', nombre, posicion });
          },
  });
  const [signo, ...otros] = camposDe(estado);
  if (signo === undefined) return null;
  const grupos: readonly GrupoDeBits[] = otros.map((campo) => ({
    id: `var-${nombre}/${campo.id}`,
    nombre: null,
    bits: Array.from({ length: campo.cuantos }, (_, lugar) =>
      bitDe(campo.desde + campo.cuantos - 1 - lugar, campo),
    ),
  }));
  const negativo = patron === null ? null : (patron & f.bitSigno) === 0n ? '0' : '1';
  return (
    <div className="flotante__ventana banco__desliza" ref={ventana} data-medio={medio}>
      <span
        className="flotante__signo"
        data-bit={negativo ?? 'vacio'}
        {...pieza(`var-${nombre}/signo`)}
        onClick={
          cambia === null
            ? undefined
            : (evento) => {
                evento.preventDefault();
                cambia({ tipo: 'alternar-bit', nombre, posicion: f.anchura - 1 });
              }
        }
      >
        <b data-valor>{negativo ?? '·'}</b>
      </span>
      <Bits grupos={grupos} pieza={pieza} {...(medio === 'papel' ? {} : { forma: 'cinta' })} />
    </div>
  );
}

/** Sin abrir la cuenta por dentro, cada campo es una pieza entera. */
function PorCampos({ una, estado, pieza }: Pick<PropsDeVariable, 'una' | 'estado' | 'pieza'>) {
  return (
    <div className="flotante__campos" data-corto={formatoDe(estado).anchura === 8 ? '' : undefined}>
      {camposDe(estado).map(({ id, desde, cuantos }) => {
        const escrito =
          una.patron === null
            ? '·'.repeat(cuantos)
            : ((una.patron >> BigInt(desde)) & ((1n << BigInt(cuantos)) - 1n))
                .toString(2)
                .padStart(cuantos, '0');
        return (
          <span key={id} className="flotante__campo" data-campo={id} {...pieza(`var-${una.nombre}/${id}`)}>
            <b data-valor>{escrito.replaceAll(/(?<=.)(?=(?:.{4})+$)/gu, ' ')}</b>
          </span>
        );
      })}
    </div>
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
  const linea = estado.lineas[Math.min(estado.linea, estado.lineas.length - 1)];
  const activa = linea === undefined ? null : linea.clase === 'compara' ? linea.b : linea.en;
  const cual = estado.variables.findIndex(({ nombre }) => nombre === activa);
  useEfectoDeDibujo(() => {
    const suya = marco.current?.children[cual];
    if (marco.current === null || !(suya instanceof HTMLElement)) return;
    marco.current.scrollTop = suya.offsetTop - (marco.current.clientHeight - suya.offsetHeight) / 2;
  }, [cual, estado.formato]);
  return (
    <div className="flotante__variables banco__desliza" ref={marco}>
      {estado.variables.map((una) => (
        <div key={una.nombre} className="flotante__variable" {...pieza(`var-${una.nombre}`)}>
          <p className="flotante__renglon">
            <span className="flotante__nombre">{una.nombre}</span>
            <b data-valor>{loQueVale(valorDePieza({ estado }, `var-${una.nombre}`))}</b>
          </p>
          {estado.porDentro ? (
            <ConBits {...props} una={una} />
          ) : (
            <PorCampos una={una} estado={estado} pieza={pieza} />
          )}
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

function Camino({ estado, pieza, medio }: Parte & Pick<Props, 'medio'>) {
  const ventana = useRef<HTMLDivElement>(null);
  const suma = valorDePieza({ estado }, 'camino/registro');
  // «s = a + b: terminado». Delante, lo que cambia en cada paso: la cuenta ya está señalada en el programa.
  const [etapa, cuenta] = valorDePieza({ estado }, 'camino').split(': ').reverse();
  // Lo que se redondea está al final: en cuanto hay algo sumado, la ventana se corre hasta ahí.
  useEfectoDeDibujo(() => {
    const marco = ventana.current;
    if (marco !== null) marco.scrollLeft = /^[01]/u.test(suma) ? marco.scrollWidth : 0;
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
        <b data-valor>
          {etapa}
          {cuenta !== undefined && <code>{` ${cuenta}`}</code>}
        </b>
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
        <b data-valor>{oPunto(valorDePieza({ estado }, 'regla/arriba'))}</b>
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

const NOMBRE_DE_ZONA: Readonly<Record<Zona, string>> = {
  cero: 'el 0',
  'entre-cero-y-uno': 'entre 0 y 1',
  'de-uno-a-dos': 'de 1 a 2',
  'desde-dos': 'de 2 a 240',
  infinito: 'infinito',
  nan: 'NaN',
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

function Vista(props: Props) {
  const { estado, pieza } = props;
  const cuentas = estado.lineas.some(({ clase }) => clase === 'cuenta');
  const hasta = recorrido(estado);
  return (
    <div
      className="flotante banco__desliza"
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

export default registrarVista(mesaDeFlotante, { Vista, viajes, ajustes });
