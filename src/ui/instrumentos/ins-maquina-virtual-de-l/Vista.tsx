/**
 * El código a un lado y la pila al otro, con lo último que se ha dejado arriba del todo. Cada marco rodea los lugares
 * que son suyos. Debajo están las celdas de las variables que se comparten y lo que lleva escrito el programa.
 */
import { mesaDeLaMaquinaDeL } from '#dominio/instrumentos/ins-maquina-virtual-de-l/instrumento.ts';
import {
  desensamblar,
  glosar,
  huecosDe,
  mostrarValor,
  nombreDelOperando,
  preparar,
} from '#dominio/lenguaje-l/index.ts';
import type {
  ConfiguracionDeEjecucion,
  FuncionCompilada,
  Hueco,
  InstruccionLeida,
  Nombrado,
  ProgramaPreparado,
} from '#dominio/lenguaje-l/index.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista, Viaje } from '../../laboratorio/vista.ts';

type Props = PropsDeVista<typeof mesaDeLaMaquinaDeL>;
type ConPrograma = Pick<Props, 'estado' | 'pieza'> & { readonly preparado: ProgramaPreparado };

/** Cuántas instrucciones se ven a la vez. La que toca va en medio, menos al principio y al final del código. */
const A_LA_VISTA = 11;

const nombreDe = ({ nombre }: FuncionCompilada): string => (nombre === '' ? 'fn' : nombre);

/** Las dos variables que pone el `para`. Se leen con su valor detrás: «va por 8» y «hasta 100». */
const DEL_PARA: ReadonlyMap<string, string> = new Map([
  ['el contador del bucle', 'va por'],
  ['el límite del bucle', 'hasta'],
]);

/** Un nombre del programa va como código. Lo que no está en el programa, en cursiva. */
function Nombre({ nombre, oculta }: Nombrado) {
  return oculta ? <i>{DEL_PARA.get(nombre) ?? nombre}</i> : <code>{nombre}</code>;
}

function escribirOperandos(
  { modulo }: ProgramaPreparado,
  funcion: FuncionCompilada,
  leida: InstruccionLeida,
): string {
  return leida.operandos
    .map((operando) => glosar(modulo, funcion, leida, operando) ?? String(operando.valor))
    .join(' ');
}

function Codigo({ estado, pieza, preparado }: ConPrograma) {
  const marco = estado.nucleo.marcos.at(-1);
  const funcion = marco === undefined ? undefined : preparado.modulo.funciones.get(marco.funcion);
  if (marco === undefined || funcion === undefined)
    return (
      <div className="maquina__codigo">
        <span className="maquina__rotulo">No hay ninguna función en marcha</span>
      </div>
    );
  const todas = desensamblar(preparado.modulo, funcion);
  const actual = todas.findIndex(({ donde }) => donde === marco.donde);
  const desde = Math.max(0, Math.min(actual - Math.floor(A_LA_VISTA / 2), todas.length - A_LA_VISTA));
  return (
    <div className="maquina__codigo">
      <span className="maquina__rotulo">Código de {nombreDe(funcion)}</span>
      {todas.slice(desde, desde + A_LA_VISTA).map((leida) => {
        const operandos = escribirOperandos(preparado, funcion, leida);
        const nombrado = nombreDelOperando(preparado, { funcion, leida });
        const dentro = (
          <>
            <small>{leida.donde}</small>
            <span className="maquina__dice">
              <span>
                {leida.nombre} <em>{operandos}</em>
              </span>
              {nombrado === null ? null : <Nombre {...nombrado} />}
            </span>
          </>
        );
        const lejos = Math.abs(todas.indexOf(leida) - actual);
        return leida.donde === marco.donde ? (
          <span key={leida.donde} className="maquina__orden" data-toca="" {...pieza('instruccion')}>
            {dentro}
          </span>
        ) : (
          <span key={leida.donde} className="maquina__orden" data-lejos={lejos > 1 ? '' : undefined}>
            {dentro}
          </span>
        );
      })}
    </div>
  );
}

/** Lo que se lee en un lugar de la pila que no es de ninguna variable. */
const SIN_VARIABLE = { funcion: 'función', 'sin-funcion': null, paso: null, resultado: 'resultado' } as const;

/** Lo que toca la instrucción marcada: la variable que lee o que cambia, su celda o la función a la que llama. */
const loQueUsa = (estado: Props['estado']): readonly string[] =>
  mesaDeLaMaquinaDeL.motor.examinar(estado, 'instruccion')?.relaciones.map(({ hacia }) => hacia) ?? [];

function Huecos({
  estado,
  pieza,
  huecos,
}: Pick<Props, 'estado' | 'pieza'> & { readonly huecos: readonly Hueco[] }) {
  const usa = loQueUsa(estado);
  return huecos.toReversed().map((hueco) => {
    const { clase, lugar, valor } = hueco;
    const celda = estado.nucleo.celdas.findIndex((una) => una.clase === 'abierta' && una.lugar === lugar);
    return (
      <span
        key={lugar}
        className="maquina__hueco"
        data-de-paso={clase === 'paso' ? '' : undefined}
        data-con-celda={celda === -1 ? undefined : ''}
        data-usada={usa.includes(`hueco-${lugar}`) ? '' : undefined}
        {...pieza(`hueco-${lugar}`)}
      >
        <small>{lugar}</small>
        <span>{clase === 'variable' ? <Nombre {...hueco.variable} /> : <i>{SIN_VARIABLE[clase]}</i>}</span>
        <b data-valor>{clase === 'sin-funcion' ? 'vacío' : mostrarValor(valor)}</b>
      </span>
    );
  });
}

function Pila({ estado, pieza, preparado }: ConPrograma) {
  const { nucleo } = estado;
  const huecos = huecosDe(nucleo, preparado);
  if (nucleo.marcos.length === 0)
    return (
      <div className="maquina__pila banco__desliza">
        <div className="maquina__marco" {...pieza('pila')}>
          <span className="maquina__rotulo">
            <span>La pila</span> <b data-valor>{huecos.length === 0 ? 'vacía' : `${huecos.length} valor`}</b>
          </span>
          <Huecos estado={estado} pieza={pieza} huecos={huecos} />
        </div>
      </div>
    );
  return (
    <div className="maquina__pila banco__desliza">
      {nucleo.marcos
        .map((marco, numero) => {
          const funcion = preparado.modulo.funciones.get(marco.funcion);
          return (
            <div key={numero} className="maquina__marco" {...pieza(`marco-${numero}`)}>
              <Huecos
                estado={estado}
                pieza={pieza}
                huecos={huecos.filter((hueco) => hueco.marco === numero)}
              />
              <span className="maquina__rotulo">
                <b data-valor>{funcion === undefined ? '' : nombreDe(funcion)}</b>{' '}
                <span>byte {marco.donde}</span>
              </span>
            </div>
          );
        })
        .toReversed()}
    </div>
  );
}

function Celdas({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { celdas, pila } = estado.nucleo;
  const usa = loQueUsa(estado);
  return (
    <div className="maquina__celdas banco__desliza">
      {celdas.map((celda, numero) => (
        <span
          key={numero}
          className="maquina__celda"
          data-clase={celda.clase}
          data-usada={usa.includes(`celda-${numero}`) ? '' : undefined}
          {...pieza(`celda-${numero}`)}
        >
          <span>Celda {numero + 1}</span>
          <b data-valor>
            {mostrarValor(celda.clase === 'cerrada' ? celda.valor : (pila[celda.lugar] ?? null))}
          </b>
          <small>{celda.clase === 'abierta' ? `en el lugar ${celda.lugar}` : 'guardado aquí'}</small>
        </span>
      ))}
    </div>
  );
}

function Pie({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const lineas = [...estado.escrito, ...estado.nucleo.salida];
  return (
    <div className="maquina__pie">
      <span className="maquina__salida" {...pieza('salida')}>
        <span>Salida</span>{' '}
        {lineas.length === 0 ? (
          <small>vacía</small>
        ) : (
          lineas.map((linea, lugar) => (
            <code key={lugar} {...pieza(`salida-${lugar + 1}`)}>
              {linea === '' ? ' ' : linea}
            </code>
          ))
        )}
      </span>
      <span className="maquina__gasto" {...pieza('presupuesto')}>
        <span>Gastado</span> <b data-valor>{numeroEscrito(estado.nucleo.gastado)}</b>
      </span>
    </div>
  );
}

function Vista({ estado, pieza, medio }: Props) {
  const { preparado } = preparar(estado.fuente);
  if (preparado === null) return null;
  return (
    <div
      className="maquina"
      data-con-celdas={estado.nucleo.celdas.length > 0 ? '' : undefined}
      data-en-papel={medio === 'papel' ? '' : undefined}
    >
      <Codigo estado={estado} pieza={pieza} preparado={preparado} />
      <Pila estado={estado} pieza={pieza} preparado={preparado} />
      <Celdas estado={estado} pieza={pieza} />
      <Pie estado={estado} pieza={pieza} />
    </div>
  );
}

const AJUSTES: readonly Ajuste<ConfiguracionDeEjecucion>[] = [
  {
    id: 'programa',
    clase: 'texto',
    rotulo: 'El programa',
    renglones: 9,
    leer: ({ fuente }) => fuente,
    poner: (con, fuente) => {
      const [error] = preparar(fuente).analisis.errores;
      return error === undefined
        ? { ...con, fuente }
        : { error: `Línea ${error.tramo.inicio.linea}. ${error.mensaje}` };
    },
  },
];

/** Lo que se ha movido: una variable que se muda a su celda. */
const viajes = ({ anterior, estado }: Pick<Props, 'estado'> & { readonly anterior: Props['estado'] }) =>
  estado.nucleo.celdas.flatMap((celda, numero): readonly Viaje[] => {
    const antes = anterior.nucleo.celdas[numero];
    return celda.clase === 'cerrada' && antes?.clase === 'abierta'
      ? [{ desde: `hueco-${antes.lugar}`, hacia: `celda-${numero}`, que: mostrarValor(celda.valor) }]
      : [];
  });

export default registrarVista(mesaDeLaMaquinaDeL, {
  Vista,
  viajes,
  ajustes: AJUSTES,
  ajustables: ['un-bucle', 'dos-que-comparten'],
});
