/**
 * Arriba, lo que tarda cada una según los números que haya y el punto en el que se cruzan. Debajo, con los de ahora, una barra
 * para cada una. La de la GPU dice en qué se le va el tiempo, y se ve encoger lo que cuesta llegar.
 */
import {
  corte,
  enLaCpu,
  enLaGpu,
  HILOS,
  reparto,
  tarda,
} from '#dominio/instrumentos/ins-cuando-gana-la-gpu/costes.ts';
import type { Trabajo } from '#dominio/instrumentos/ins-cuando-gana-la-gpu/costes.ts';
import { mesaDeQuienGana } from '#dominio/instrumentos/ins-cuando-gana-la-gpu/instrumento.ts';
import {
  corteEscrito,
  corteVisto,
  MAS_NUMEROS,
  numerosDe,
  PASOS,
  tiempoEscrito,
  tiempos,
  vecesEscritas,
} from '#dominio/instrumentos/ins-cuando-gana-la-gpu/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-cuando-gana-la-gpu/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { Grafica } from '../formas/Grafica.tsx';
import type { EjeEscrito, Serie } from '../formas/Grafica.tsx';
import { Valores } from '../formas/Valores.tsx';

type Props = PropsDeVista<typeof mesaDeQuienGana>;
type Con = Pick<Props, 'estado' | 'pieza'>;

const EN_X: EjeEscrito = {
  nombre: 'Cuántos números',
  desde: 1,
  // Un poco más allá del último, para que su rótulo quepa.
  hasta: 3 * MAS_NUMEROS,
  multiplica: true,
  base: 10_000,
  escribir: (numeros) => (numeros >= 1e6 ? `${numeroEscrito(numeros / 1e6)} M` : numeroEscrito(numeros)),
};
/** Cabe hasta lo que tarda un hilo de la CPU con cien senos de cada uno de los cien millones. */
const EN_Y: EjeEscrito = {
  nombre: 'Tiempo',
  desde: 0.1,
  hasta: 2e10,
  multiplica: true,
  base: 1000,
  escribir: tiempoEscrito,
};

const PUNTOS_POR_PASO = 4;
/** Los puntos de una curva hasta los números que hay ahora. */
function curva(estado: Estado, cuanto: (numeros: number) => number): Serie['puntos'] {
  const van = Math.max(0, estado.hechos - 1) * PUNTOS_POR_PASO;
  if (estado.hechos === 0) return [];
  return Array.from({ length: van + 1 }, (_, i) => {
    const numeros = 10 ** (i / PUNTOS_POR_PASO);
    return [numeros, cuanto(numeros)] as const;
  });
}

function Curvas({ estado, pieza }: Con) {
  const visto = corteVisto(estado);
  return (
    <Grafica
      series={[
        { nombre: 'la CPU', puntos: curva(estado, (numeros) => tarda(enLaCpu(estado), numeros)) },
        { nombre: 'la GPU', puntos: curva(estado, (numeros) => tarda(enLaGpu(estado), numeros)) },
      ]}
      ejeX={EN_X}
      ejeY={EN_Y}
      letrasDeY={4}
      {...(visto !== null && {
        punto: { id: 'cruce', x: visto, y: tarda(enLaCpu(estado), visto), texto: corteEscrito(visto) },
      })}
      pieza={pieza}
    />
  );
}

const PARTES = [
  { cual: 'calcular', nombre: 'calcular' },
  { cual: 'viajar', nombre: 'llevar y traer' },
  { cual: 'llegar', nombre: 'llegar' },
] as const;

/** Una barra por máquina, a la misma escala. La que más tarda ocupa todo el ancho. */
function Barras({ estado, pieza }: Con) {
  const { cpu, gpu } = tiempos(estado);
  const empezado = estado.hechos > 0;
  const deLaGpu = reparto(estado, numerosDe(estado));
  const mide = (ns: number): Medidas => ({ '--mide': empezado ? ns / Math.max(cpu, gpu) : 0 });
  return (
    <div className="gana">
      <p className="gana__leyenda" aria-hidden="true">
        {PARTES.filter(({ cual }) => estado.viajan || cual !== 'viajar').map(({ cual, nombre }) => (
          <span key={cual} data-en={cual}>
            {nombre}
          </span>
        ))}
      </p>
      <p className="gana__una" {...pieza('cpu')}>
        <span>la CPU</span>
        <span className="gana__barra" aria-hidden="true">
          <i data-en="calcular" style={mide(cpu)} />
        </span>
        <b data-valor>{empezado ? tiempoEscrito(cpu) : '…'}</b>
      </p>
      <p className="gana__una" {...pieza('gpu')}>
        <span>la GPU</span>
        <span className="gana__barra" aria-hidden="true">
          {PARTES.map(({ cual }) => (
            <i key={cual} data-en={cual} style={mide(deLaGpu[cual])} />
          ))}
        </span>
        <b data-valor>{empezado ? tiempoEscrito(gpu) : '…'}</b>
      </p>
    </div>
  );
}

function Vista({ estado, pieza, paso }: Props) {
  const { cpu, gpu } = tiempos(estado);
  const visto = corteVisto(estado);
  const nunca = corte(estado) === null && estado.hechos === PASOS;
  return (
    <Dibujo paso={paso}>
      <Curvas estado={estado} pieza={pieza} />
      <Barras estado={estado} pieza={pieza} />
      <Valores
        valores={[
          {
            id: 'gana',
            nombre: 'acaba antes',
            valor: estado.hechos === 0 ? '…' : `la ${cpu <= gpu ? 'CPU' : 'GPU'}, ×${vecesEscritas(estado)}`,
          },
          {
            id: 'corte',
            nombre: 'la GPU gana',
            valor: visto === null ? (nunca ? 'nunca' : 'todavía no') : `desde ${corteEscrito(visto)}`,
          },
        ]}
        letras={28}
        pieza={pieza}
      />
    </Dibujo>
  );
}

export default registrarVista(mesaDeQuienGana, {
  Vista,
  ajustes: [
    {
      id: 'senos',
      rotulo: 'Senos de cada número',
      clase: 'elegir',
      opciones: [1, 2, 5, 6, 7, 10, 20, 100].map((senos) => ({
        valor: String(senos),
        rotulo: String(senos),
      })),
      leer: ({ senos }) => String(senos),
      poner: (configuracion, valor) => ({ ...configuracion, senos: Number(valor) }),
    },
    {
      id: 'hilos',
      rotulo: 'Hilos en la CPU',
      clase: 'elegir',
      opciones: HILOS.map((hilos) => ({ valor: String(hilos), rotulo: String(hilos) })),
      leer: ({ hilos }) => String(hilos),
      poner: (configuracion, valor): Trabajo => ({ ...configuracion, hilos: valor === '1' ? 1 : 8 }),
    },
    {
      id: 'viajan',
      rotulo: 'Los números van y vuelven',
      ayuda: 'Si no, ya están en la memoria de la GPU y los senos se quedan allí.',
      clase: 'activar',
      leer: ({ viajan }) => viajan,
      poner: (configuracion, viajan) => ({ ...configuracion, viajan }),
    },
  ],
});
