import type { CSSProperties, ReactNode } from 'react';
import { mesaDeLoQueNoSeEscribe } from '#dominio/instrumentos/ins-lo-que-no-se-escribe/instrumento.ts';
import type { Accion } from '#dominio/instrumentos/ins-lo-que-no-se-escribe/instrumento.ts';
import { LENGUAJES, PROGRAMAS } from '#dominio/instrumentos/ins-lo-que-no-se-escribe/programas.ts';
import type { Lenguaje, Operacion } from '#dominio/instrumentos/ins-lo-que-no-se-escribe/programas.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { useALaVista } from '../comun/a-la-vista.ts';
import { leer } from './lectura.ts';
import type { Renglon } from './lectura.ts';

type Props = PropsDeVista<typeof mesaDeLoQueNoSeEscribe>;
type ConPieza = Pick<Props, 'pieza'>;

const conNumeros = (
  numeros: Readonly<Record<`--${string}`, number>>,
): CSSProperties & Readonly<Record<`--${string}`, number>> => numeros;

/** Una seña al margen por cada operación, como las que se ponen al leer con un lápiz. */
const SENAS: Readonly<Record<Operacion, ReactNode>> = {
  arrancar: <path d="M3.5 2v8l6-4z" />,
  crear: <path d="M6 2v8M2 6h8" />,
  preguntar: <path d="M3.8 4a2.2 2.2 0 1 1 3 2q-.8.4-.8 1.4M6 9.6v.2" />,
  llamar: <path d="M2 6h7M6.4 3.4L9 6 6.4 8.6" />,
  sumar: <path d="M2.5 4.4h7M2.5 7.6h7" />,
  volver: <path d="M10 6H3M5.6 3.4L3 6l2.6 2.6" />,
  imprimir: <path d="M2 10l1-2.8L8.2 2l1.8 1.8L4.8 9z" />,
  terminar: <path d="M3 3h6v6H3z" />,
};

/** El texto de un programa pasa de página, y con el teclado hay que poder llegar a él para pasarla. En papel, no. */
const paginas = (medio: Props['medio'], archivo: string) =>
  medio === 'pantalla' ? { role: 'group', tabIndex: 0, 'aria-label': `El texto de ${archivo}` } : {};

function Lengua({
  lenguaje,
  estado: { calculo, calladas },
  pieza,
  medio,
}: { readonly lenguaje: Lenguaje } & Pick<Props, 'estado' | 'pieza' | 'medio'>) {
  const programa = PROGRAMAS[lenguaje];
  const trozo = useALaVista<HTMLDivElement>('[data-ahora]', `${lenguaje} ${String(calculo.paso)}`);
  return (
    <div className="callado-hoja" data-lenguaje={lenguaje} {...pieza('programa')}>
      <p className="callado-archivo">{programa.archivo}</p>
      <div className="callado-texto banco__desliza" ref={trozo} {...paginas(medio, programa.archivo)}>
        {leer(programa, calculo.operacion, calladas).map((renglon) => (
          <RenglonDibujado key={renglon.numero} renglon={renglon} ahora={calculo.operacion} pieza={pieza} />
        ))}
      </div>
    </div>
  );
}

/** Con cuántos espacios empieza un renglón. */
const sangriaDe = (trozos: Renglon['trozos']): number =>
  trozos
    .map(({ texto }) => texto)
    .join('')
    .search(/\S|$/u);

const Codigo = ({ trozos }: Pick<Renglon, 'trozos'>) => (
  <code style={conNumeros({ '--sangria': sangriaDe(trozos) })}>
    {trozos.map(({ texto, ahora }, i) => (ahora ? <mark key={i}>{texto}</mark> : texto))}
  </code>
);

function RenglonDibujado({
  renglon: { trozos, operaciones, calladas },
  ahora,
  pieza,
}: { readonly renglon: Renglon; readonly ahora: Operacion | null } & ConPieza) {
  return (
    <div
      className="callado-fila"
      data-ahora={trozos.some((uno) => uno.ahora) ? '' : undefined}
      data-con-sena={operaciones.length > 0 ? '' : undefined}
    >
      <span className="callado-margen">
        {operaciones.map((operacion) => (
          <span
            key={operacion}
            className="callado-sena"
            data-toca={operacion === ahora ? '' : undefined}
            {...pieza(operacion)}
          >
            <svg viewBox="0 0 12 12" aria-hidden="true">
              {SENAS[operacion]}
            </svg>
          </span>
        ))}
      </span>
      <span className="callado-renglon">
        <Codigo trozos={trozos} />
        {calladas.map(({ id, dice, esCodigo, ahora: ocurre }) => (
          <span
            key={id}
            className="callado-apostilla"
            data-ocurre={ocurre ? '' : undefined}
            data-codigo={esCodigo ? '' : undefined}
            {...pieza(id)}
          >
            {enCodigo(dice)}
          </span>
        ))}
      </span>
    </div>
  );
}

const enCodigo = (texto: string): ReactNode =>
  texto.split('`').map((trozo, i) => (i % 2 === 1 ? <code key={i}>{trozo}</code> : trozo));

/** El de C, al lado, sin señas: solo por dónde va. */
function AlLado({ estado: { calculo }, pieza, medio }: Pick<Props, 'estado' | 'pieza' | 'medio'>) {
  const { c } = PROGRAMAS;
  const trozo = useALaVista<HTMLDivElement>('[data-ahora]', calculo.paso);
  return (
    <div className="callado-hoja" data-de-c="" {...pieza('programa-de-c')}>
      <p className="callado-archivo">{c.archivo}</p>
      <div className="callado-texto banco__desliza" ref={trozo} {...paginas(medio, c.archivo)}>
        {leer(c, calculo.operacion, false).map(({ numero, trozos }) => (
          <div
            className="callado-fila"
            key={numero}
            data-ahora={trozos.some((uno) => uno.ahora) ? '' : undefined}
          >
            <span className="callado-renglon">
              <Codigo trozos={trozos} />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Lenguas({ estado: { lenguaje }, actuar }: Pick<Props, 'estado' | 'actuar'>) {
  return (
    <div className="callado-lenguas banco__desliza" role="group" aria-label="Lenguaje">
      {LENGUAJES.map((uno) => (
        <button
          key={uno}
          type="button"
          aria-pressed={uno === lenguaje}
          disabled={actuar === null}
          onClick={(evento) => {
            evento.preventDefault();
            actuar?.({ tipo: 'cambiar-de-lenguaje', a: uno });
          }}
        >
          {PROGRAMAS[uno].nombre}
        </button>
      ))}
    </div>
  );
}

function Valores({ estado: { calculo }, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { x, v, salida } = calculo;
  return (
    <div className="callado-valores">
      {(
        [
          ['x', x],
          ['v', v],
        ] as const
      ).map(([nombre, valor]) => (
        <span key={nombre} className="callado-variable" {...pieza(nombre)}>
          {nombre} <b data-valor>{valor === null ? '—' : String(valor)}</b>
        </span>
      ))}
      <span className="callado-salida" {...pieza('salida')}>
        {[0, 1, 2].map((cual) => (
          <samp key={cual} data-valor={cual === salida.length - 1 ? '' : undefined}>
            {salida[cual] ?? ' '}
          </samp>
        ))}
      </span>
    </div>
  );
}

function Vista({ estado, pieza, actuar, medio }: Props) {
  return (
    <div className="callado" data-dos={estado.alLadoDeC ? '' : undefined}>
      {medio === 'pantalla' && <Lenguas estado={estado} actuar={actuar} />}
      <Lengua lenguaje={estado.lenguaje} estado={estado} pieza={pieza} medio={medio} />
      {estado.alLadoDeC && <AlLado estado={estado} pieza={pieza} medio={medio} />}
      <Valores estado={estado} pieza={pieza} />
    </div>
  );
}

export default registrarVista(mesaDeLoQueNoSeEscribe, {
  Vista,
  altoFijo: true,
  viajes: ({ sucesos: [suceso], anterior: { calculo } }) => {
    if (suceso?.tipo !== 'operacion') return [];
    const { operacion, calculo: ahora } = suceso;
    if (operacion === 'crear')
      return [
        { desde: operacion, hacia: 'x', que: String(ahora.x) },
        { desde: operacion, hacia: 'v', que: String(ahora.v) },
      ];
    if (operacion === 'sumar')
      return [
        { desde: 'x', hacia: operacion, que: String(calculo.x), tramo: [0, 0.4] },
        { desde: 'v', hacia: operacion, que: String(calculo.v), tramo: [0, 0.4] },
        { desde: operacion, hacia: 'x', que: String(ahora.x), tramo: [0.5, 1] },
      ];
    return operacion === 'imprimir' ? [{ desde: 'x', hacia: 'salida', que: String(ahora.x) }] : [];
  },
  acciones: ({ calladas }): readonly Accion[] => [{ tipo: 'ensenar-lo-callado', si: !calladas }],
});
