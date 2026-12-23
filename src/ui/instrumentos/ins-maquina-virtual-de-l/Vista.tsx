/**
 * El código a un lado y la pila al otro, con lo último que se ha dejado arriba del todo. Cada marco rodea los lugares
 * que son suyos. Debajo están las celdas de las variables que se comparten y lo que lleva escrito el programa.
 */
import { mesaDeLaMaquinaDeL } from '#dominio/instrumentos/ins-maquina-virtual-de-l/instrumento.ts';
import { desensamblar, glosar, huecosDe, mostrarValor, preparar } from '#dominio/lenguaje-l/index.ts';
import type {
  ConfiguracionDeEjecucion,
  FuncionCompilada,
  Hueco,
  InstruccionLeida,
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
        const dentro = (
          <>
            <small>{leida.donde}</small>
            <span>
              {leida.nombre} <em>{operandos}</em>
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

function comoSeLlama({ esFuncion, variable }: Hueco): string {
  if (esFuncion) return 'función';
  if (variable === undefined) return '';
  return variable.oculta
    ? variable.nombre.replace(/^(?:el|la) /u, '').replace(' del bucle', '')
    : variable.nombre;
}

function Huecos({
  estado,
  pieza,
  huecos,
}: Pick<Props, 'estado' | 'pieza'> & { readonly huecos: readonly Hueco[] }) {
  return huecos.toReversed().map((hueco) => {
    const celda = estado.nucleo.celdas.findIndex(
      (una) => una.clase === 'abierta' && una.lugar === hueco.lugar,
    );
    return (
      <span
        key={hueco.lugar}
        className="maquina__hueco"
        data-de-paso={hueco.variable === undefined && !hueco.esFuncion ? '' : undefined}
        data-con-celda={celda === -1 ? undefined : ''}
        {...pieza(`hueco-${hueco.lugar}`)}
      >
        <small>{hueco.lugar}</small>
        <span>{comoSeLlama(hueco)}</span>
        <b data-valor>{hueco.esFuncion && hueco.valor === null ? 'vacío' : mostrarValor(hueco.valor)}</b>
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
  return (
    <div className="maquina__celdas banco__desliza">
      {celdas.map((celda, numero) => (
        <span key={numero} className="maquina__celda" data-clase={celda.clase} {...pieza(`celda-${numero}`)}>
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
          <small>nada todavía</small>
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
