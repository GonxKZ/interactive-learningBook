/**
 * A un lado, lo que pide un warp: cada renglón es una línea de 128 bytes con sitio para 32 contadores, y están llenos los que
 * toca. Al otro, lo que ha tardado cada reparto que se ha probado.
 */
import { mesaDeContadores } from '#dominio/instrumentos/ins-contencion-de-atomicos/instrumento.ts';
import {
  CARRILES,
  EN_UNA_LINEA,
  lineasPorWarp,
  MEDIDAS,
  ocupan,
  queToca,
  SITIOS,
  SUMAS,
  ULTIMA,
} from '#dominio/instrumentos/ins-contencion-de-atomicos/medidas.ts';
import {
  bytesEscritos,
  contadoresDe,
  sumasEscritas,
  tarda,
} from '#dominio/instrumentos/ins-contencion-de-atomicos/motor.ts';
import type { Accion, Estado } from '#dominio/instrumentos/ins-contencion-de-atomicos/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Dibujo, Zonas } from '../formas/Dibujo.tsx';
import { Grafica } from '../formas/Grafica.tsx';
import type { EjeEscrito } from '../formas/Grafica.tsx';
import { Valores } from '../formas/Valores.tsx';

type Props = PropsDeVista<typeof mesaDeContadores>;
type Con = Pick<Props, 'estado' | 'pieza'>;

/** Un contador en su sitio: el renglón de su línea y la columna que ocupa dentro. */
const casilla = (linea: number, sitio: number): string =>
  `M${String(sitio)} ${String(linea)}h0.78v0.7h-0.78z`;

function DeUnWarp({ estado, pieza }: Con) {
  const contadores = contadoresDe(estado);
  const lineas = contadores === 0 ? 0 : lineasPorWarp(contadores, estado.sitio);
  const tocados = Array.from({ length: queToca(contadores) }, (_, cual) =>
    estado.sitio === 'separados' ? casilla(cual, 0) : casilla(0, cual),
  );
  return (
    <div className="reparto" {...pieza('warp')}>
      <p>
        <b data-valor>
          {contadores === 0
            ? 'lo que pide un warp'
            : `un warp toca ${lineas === 1 ? 'una línea' : `${String(lineas)} líneas`}`}
        </b>
      </p>
      <svg viewBox={`0 0 ${String(EN_UNA_LINEA)} ${String(CARRILES)}`} aria-hidden="true">
        <path
          className="reparto__linea"
          d={Array.from(
            { length: CARRILES },
            (_, i) => `M0 ${String(i + 0.35)}h${String(EN_UNA_LINEA - 0.22)}`,
          ).join('')}
        />
        <path
          className="reparto__viaja"
          d={Array.from(
            { length: lineas },
            (_, i) => `M-0.2 ${String(i - 0.12)}h${String(EN_UNA_LINEA + 0.18)}v0.94H-0.2z`,
          ).join('')}
        />
        <path className="reparto__contador" d={tocados.join('')} />
      </svg>
    </div>
  );
}

const EN_X: EjeEscrito = {
  nombre: 'Contadores',
  desde: 1,
  hasta: 2 ** 20,
  multiplica: true,
  base: 32,
  escribir: (cuantos) =>
    cuantos >= 2 ** 20
      ? '1 M'
      : cuantos >= 1024
        ? `${String(Math.round(cuantos / 1024))} K`
        : String(cuantos),
};
const EN_Y: EjeEscrito = {
  nombre: 'Milisegundos',
  desde: 0.2,
  hasta: 50,
  multiplica: true,
  escribir: numeroEscrito,
};
const NOMBRES = { juntos: 'seguidos', separados: 'uno por línea' } as const;

function Tiempos({ estado, pieza }: Con) {
  const { hechas, cual } = estado;
  const ms = tarda(estado);
  return (
    <Grafica
      series={SITIOS.map((sitio) => ({
        nombre: NOMBRES[sitio],
        puntos: hechas[sitio].flatMap((una) => {
          const medida = MEDIDAS[una];
          return medida === undefined ? [] : [[medida.contadores, medida[sitio]] as const];
        }),
      }))}
      ejeX={EN_X}
      ejeY={EN_Y}
      letrasDeY={3}
      {...(cual !== null && {
        punto: { id: 'tarda', x: contadoresDe(estado), y: ms, texto: `${numeroEscrito(ms)} ms` },
      })}
      pieza={pieza}
    />
  );
}

const Vista = ({ estado, pieza, paso }: Props) => {
  const contadores = contadoresDe(estado);
  const hay = contadores > 0;
  return (
    <Dibujo paso={paso}>
      <Zonas ancho={14}>
        <DeUnWarp estado={estado} pieza={pieza} />
        <Tiempos estado={estado} pieza={pieza} />
      </Zonas>
      <Valores
        valores={[
          { id: 'cola', nombre: 'a cada contador', valor: hay ? sumasEscritas(SUMAS / contadores) : '…' },
          {
            id: 'ocupan',
            nombre: 'ocupan',
            valor: hay ? bytesEscritos(ocupan(contadores, estado.sitio)) : '…',
          },
        ]}
        letras={36}
        pieza={pieza}
      />
    </Dibujo>
  );
};

export default registrarVista(mesaDeContadores, {
  Vista,
  acciones: ({ sitio, cual }: Estado): readonly Accion[] =>
    cual === null
      ? []
      : [
          ...[cual - 1, cual + 1]
            .filter((otra) => otra >= 0 && otra <= ULTIMA)
            .map((otra): Accion => ({ tipo: 'medir', cual: otra })),
          { tipo: 'poner', sitio: sitio === 'juntos' ? 'separados' : 'juntos' },
        ],
});
