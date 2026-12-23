/**
 * La misma cuenta, hecha dos veces a la vez: en columnas, como en un papel, y en la rueda, donde sumar es girar. Al
 * lado, los dos números que se leen en la marca de la aguja, y debajo lo que dice C de todo ello.
 */
import { decimal, leer, leerLiteral, patronDe } from '#dominio/laboratorios/lab01/comun/bits.ts';
import type { OperacionDeEnteros } from '#dominio/laboratorios/lab01/enteros/cuenta.ts';
import type {
  ConfiguracionDeEnteros,
  EstadoDeEnteros,
  Operando,
} from '#dominio/laboratorios/lab01/enteros/estado.ts';
import type { AnchuraC } from '#dominio/laboratorios/lab01/enteros/lenguaje.ts';
import { mesaDeEnteros } from '#dominio/laboratorios/lab01/enteros/mesa.ts';
import { ruedaDe } from '#dominio/laboratorios/lab01/enteros/piezas.ts';
import { esUnaria, NOMBRES } from '#dominio/laboratorios/lab01/enteros/textos.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Columnas } from './Columnas.tsx';
import { Rueda, Sellos } from './Rueda.tsx';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeEnteros>;

/** Lo que pone el compilador al leer el resultado, o por qué no puede. */
function loQueDiceC({ veredicto, final }: EstadoDeEnteros): string {
  const { valor, veredicto: cual } = veredicto;
  if (final === null) return 'se verá al acabar la cuenta';
  const vale = valor === null ? '' : decimal(valor);
  switch (cual) {
    case 'definida':
      return `vale ${vale}, según la norma`;
    case 'implementacion':
      return `vale ${vale} en GCC, y puede cambiar`;
    case 'indefinida':
      return 'comportamiento indefinido';
    case 'sin-operador':
      return 'no hay un operador para esto';
  }
}

/** Un número de 64 bits se puede partir por la mitad, entre dos grupos de tres cifras. */
function Leido({ valor }: { readonly valor: bigint }) {
  const grupos = decimal(valor).split('\u202F');
  const corte = grupos.length > 4 ? Math.ceil(grupos.length / 2) : grupos.length;
  const [delante, detras] = [grupos.slice(0, corte), grupos.slice(corte)];
  return (
    <dd>
      {delante.join('\u202F')}
      {detras.length > 0 && (
        <>
          {'\u202F'}
          <wbr />
          {detras.join('\u202F')}
        </>
      )}
    </dd>
  );
}

function Vista(props: Props) {
  const { estado, pieza } = props;
  const { anchura, marca } = ruedaDe(estado);
  const { cuenta, veredicto, final } = estado;
  const dicho = mesaDeEnteros.motor.examinar(estado, 'cuenta')?.valor ?? '';
  return (
    <div
      className="enteros banco__desliza"
      data-clase={cuenta.clase}
      data-se-lee-en={anchura}
      data-medio={props.medio}
    >
      <Rueda {...props} />
      <p className="enteros__cuenta" {...pieza('cuenta')}>
        <b data-valor>{dicho}</b>
      </p>
      <div className="enteros__dicho">
        <dl className="enteros__lecturas">
          <div>
            <dt>sin signo</dt>
            <Leido valor={marca} />
          </div>
          <div>
            <dt>con signo</dt>
            <Leido valor={leer(marca, anchura, 'con-signo')} />
          </div>
        </dl>
        <Sellos estado={estado} pieza={pieza} />
      </div>
      <Columnas {...props} />
      <p
        className="enteros__lenguaje"
        data-veredicto={final === null ? 'por-ver' : veredicto.veredicto}
        {...pieza('lenguaje')}
      >
        <code>{veredicto.expresion}</code>
        <b data-valor>{loQueDiceC(estado)}</b>
      </p>
    </div>
  );
}

/* Lo que se puede cambiar ------------------------------------------------------------------------ */

type AjusteDeEnteros = Ajuste<ConfiguracionDeEnteros>;

interface Familia {
  readonly id: string;
  readonly rotulo: string;
  readonly operaciones: readonly [OperacionDeEnteros, ...OperacionDeEnteros[]];
}

const FAMILIAS: readonly Familia[] = [
  { id: 'sumar', rotulo: 'Sumar y restar', operaciones: ['add', 'sub', 'cmp', 'neg'] },
  { id: 'multiplicar', rotulo: 'Multiplicar y dividir', operaciones: ['mul', 'imul', 'div', 'idiv'] },
  { id: 'mover', rotulo: 'Mover los bits', operaciones: ['shl', 'shr', 'sar', 'rol', 'ror'] },
  { id: 'bit-a-bit', rotulo: 'Bit a bit', operaciones: ['and', 'or', 'xor', 'not'] },
  { id: 'anchura', rotulo: 'Cambiar de anchura', operaciones: ['movsx', 'movzx', 'truncar'] },
];

const ANCHURAS: readonly AnchuraC[] = [8, 16, 32, 64];

/** Una anchura de llegada que valga para esa cuenta, o la misma si no cambia. */
function conAnchura(configuracion: ConfiguracionDeEnteros, anchura: AnchuraC): ConfiguracionDeEnteros {
  const { operacion, a, b, signoA, signoB } = configuracion;
  const lugar = ANCHURAS.indexOf(anchura);
  const ensancha = operacion === 'movsx' || operacion === 'movzx';
  // De 64 bits no se ensancha, y de 8 no se recorta: se queda en la anchura de al lado.
  const suya = ensancha && lugar === 3 ? 32 : operacion === 'truncar' && lugar === 0 ? 16 : anchura;
  return { anchura: suya, operacion, a: patronDe(a, suya), b: patronDe(b, suya), signoA, signoB };
}

const deOperando = (operando: Operando): readonly AjusteDeEnteros[] => {
  const letra = operando.toUpperCase();
  const signo = operando === 'a' ? 'signoA' : 'signoB';
  const disponible = ({ operacion }: ConfiguracionDeEnteros): boolean =>
    operando === 'a' || !esUnaria(operacion);
  return [
    {
      clase: 'texto',
      id: operando,
      rotulo: letra,
      renglones: 1,
      disponible,
      leer: (configuracion) =>
        String(leer(configuracion[operando], configuracion.anchura, configuracion[signo])),
      poner: (configuracion, valor) => {
        const leido = leerLiteral(valor);
        return leido === null
          ? { error: 'Escribe un número entero, como −5, 0xfb o 0b101.' }
          : { ...configuracion, [operando]: patronDe(leido, configuracion.anchura) };
      },
    },
    {
      clase: 'elegir',
      id: `tipo-de-${operando}`,
      rotulo: `Tipo de ${letra} en C`,
      ayuda: 'Los bits no cambian. Cambia cómo los lee el lenguaje.',
      disponible,
      opciones: [
        { valor: 'con-signo', rotulo: 'con signo' },
        { valor: 'sin-signo', rotulo: 'sin signo' },
      ],
      leer: (configuracion) => configuracion[signo],
      poner: (configuracion, valor) => ({
        ...configuracion,
        [signo]: valor === 'sin-signo' ? 'sin-signo' : 'con-signo',
      }),
    },
  ];
};

const familiaDe = ({ operacion }: ConfiguracionDeEnteros): Familia | undefined =>
  FAMILIAS.find(({ operaciones }) => operaciones.includes(operacion));

const ajustes: readonly AjusteDeEnteros[] = [
  {
    clase: 'elegir',
    id: 'familia',
    rotulo: 'La cuenta',
    opciones: FAMILIAS.map(({ id, rotulo }) => ({ valor: id, rotulo })),
    leer: (configuracion) => familiaDe(configuracion)?.id ?? '',
    poner: (configuracion, valor) => {
      const operacion = FAMILIAS.find(({ id }) => id === valor)?.operaciones[0];
      return operacion === undefined
        ? configuracion
        : conAnchura({ ...configuracion, operacion }, configuracion.anchura);
    },
  },
  ...FAMILIAS.map((familia): AjusteDeEnteros => ({
    clase: 'elegir',
    id: `cual-de-${familia.id}`,
    rotulo: 'Con qué instrucción',
    disponible: (configuracion) => familiaDe(configuracion) === familia,
    opciones: familia.operaciones.map((operacion) => ({
      valor: operacion,
      rotulo: NOMBRES[operacion].instruccion ?? 'recortar',
    })),
    // Si esta familia no es la elegida, el ajuste no se ve, y enseñaría la primera de las suyas.
    leer: ({ operacion }) => (familia.operaciones.includes(operacion) ? operacion : familia.operaciones[0]),
    poner: (configuracion, valor) =>
      conAnchura(
        {
          ...configuracion,
          operacion: familia.operaciones.find((una) => una === valor) ?? configuracion.operacion,
        },
        configuracion.anchura,
      ),
  })),
  {
    clase: 'elegir',
    id: 'bits',
    rotulo: 'Bits del registro',
    opciones: ANCHURAS.map((anchura) => ({ valor: String(anchura), rotulo: String(anchura) })),
    leer: ({ anchura }) => String(anchura),
    poner: (configuracion, valor) =>
      conAnchura(
        configuracion,
        ANCHURAS.find((anchura) => String(anchura) === valor) ?? configuracion.anchura,
      ),
  },
  ...deOperando('a'),
  ...deOperando('b'),
];

export default registrarVista(mesaDeEnteros, { Vista, viajes, ajustes });
