/** Lo que hay debajo de la memoria: los registros, el detector de cero y la ALU. */
import { codigoDe, direccionDe, ordenDe } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import type { Mandos, Maquina } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import type { AtributosDePieza } from '../../laboratorio/vista.ts';
import type { Medidas } from '../ins-mesa-de-puertas/medidas.ts';
import { PARTE, PARTES, REGISTROS, SILUETA_DE_LA_ALU } from './placa.ts';
import type { Hueco } from './placa.ts';

interface Props {
  readonly maquina: Maquina;
  readonly mandos: Mandos | null;
  readonly pieza: (id: string) => AtributosDePieza;
  readonly alAbrir: ((id: string) => void) | null;
  readonly abierta: string | null;
}

const enSuSitio = ({ x, y }: Hueco): string => `translate(${x} ${y})`;
const recuadro = ({ ancho, alto }: Hueco): string => `M0 0H${ancho}V${alto}H0Z`;
const largo = (texto: string): { readonly style: Medidas } => ({ style: { '--largo': texto.length } });

const HACE = { suma: 'suma', y: 'hace la Y', pasa: 'pasa' } as const;

function Registro({
  id,
  nombre,
  valor,
  copia,
  pieza,
}: {
  readonly id: 'contador' | 'dato' | 'acumulador' | 'cero';
  readonly nombre: string;
  readonly valor: string;
  /** Si va a copiar algo cuando suba el reloj. */
  readonly copia: boolean;
  readonly pieza: Props['pieza'];
}) {
  const hueco = REGISTROS[id];
  return (
    <g
      className="cpu__registro"
      data-copia={copia ? '' : undefined}
      transform={enSuSitio(hueco)}
      {...pieza(id)}
    >
      <path className="puertas__canto" d={recuadro(hueco)} />
      <path className="puertas__cartulina" d={recuadro(hueco)} />
      <text className="cpu__nombre" x={hueco.ancho / 2} y={11} {...largo(nombre)}>
        {nombre}
      </text>
      <text
        className="cpu__valor"
        data-grande={hueco.alto > 45 ? '' : undefined}
        x={hueco.ancho / 2}
        y={(hueco.alto + 19) / 2}
        data-valor
      >
        {valor}
      </text>
    </g>
  );
}

export function Registros({ maquina, mandos, pieza, alAbrir, abierta }: Props) {
  const { contador, instruccion, dato, acumulador } = maquina;
  const { instruccion: suya, alu } = REGISTROS;
  const partida = PARTE - suya.x;
  const enMedio = PARTES.y + PARTES.alto / 2;
  const orden = ordenDe(instruccion);
  const operacion = mandos?.alu ?? null;
  return (
    <g className="puertas__piezas">
      <Registro
        id="contador"
        nombre="contador"
        valor={String(contador)}
        copia={(mandos?.contador ?? null) !== null}
        pieza={pieza}
      />
      <g
        className="cpu__registro"
        data-copia={mandos?.instruccion === true ? '' : undefined}
        transform={enSuSitio(suya)}
        {...pieza('instruccion')}
      >
        <path className="puertas__canto" d={recuadro(suya)} />
        <path className="puertas__cartulina" d={recuadro(suya)} />
        <text className="cpu__nombre" data-lado="izquierda" x={5} y={11}>
          instrucción
        </text>
        <text className="cpu__entero" x={suya.ancho - 5} y={11} data-valor>
          {instruccion}
        </text>
        <g className="cpu__parte" {...pieza('instruccion/codigo')}>
          <rect x={3} y={PARTES.y} width={partida - 4} height={PARTES.alto} rx={2} />
          <text x={6} y={enMedio}>
            <tspan data-valor>{codigoDe(instruccion)}</tspan> <tspan>{orden ?? 'nada'}</tspan>
          </text>
        </g>
        <g className="cpu__parte" {...pieza('instruccion/direccion')}>
          <rect x={partida + 1} y={PARTES.y} width={suya.ancho - partida - 4} height={PARTES.alto} rx={2} />
          <text x={(partida + suya.ancho) / 2} y={enMedio} data-lado="centro" data-valor>
            {direccionDe(instruccion)}
          </text>
        </g>
      </g>
      <Registro id="dato" nombre="dato" valor={String(dato)} copia={mandos?.dato === true} pieza={pieza} />
      <Registro
        id="acumulador"
        nombre="acumulador"
        valor={String(acumulador)}
        copia={operacion !== null}
        pieza={pieza}
      />
      <Registro id="cero" nombre="cero" valor={acumulador === 0 ? '1' : '0'} copia={false} pieza={pieza} />
      <g
        className="cpu__alu"
        data-caja="alu"
        data-abierta={abierta?.startsWith('alu') === true ? '' : undefined}
        transform={enSuSitio(alu)}
        onClick={(evento) => {
          if (alAbrir === null) return;
          evento.preventDefault();
          alAbrir('alu');
        }}
        {...pieza('alu')}
      >
        <path className="puertas__canto" d={SILUETA_DE_LA_ALU} />
        <path className="puertas__cartulina" d={SILUETA_DE_LA_ALU} />
        <text className="cpu__valor" x={alu.ancho / 2} y={operacion === null ? 23 : 18}>
          ALU
        </text>
        {operacion !== null && (
          <text className="cpu__hace" x={alu.ancho / 2} y={32} {...largo(HACE[operacion])}>
            {HACE[operacion]}
          </text>
        )}
      </g>
    </g>
  );
}
