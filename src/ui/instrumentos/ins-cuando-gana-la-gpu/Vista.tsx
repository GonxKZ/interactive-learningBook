/** Lo que tarda cada una según los números que haya, y el punto en el que se cruzan. */
import {
  corte,
  enLaCpu,
  enLaGpu,
  HILOS,
  tarda,
} from '#dominio/instrumentos/ins-cuando-gana-la-gpu/costes.ts';
import type { Trabajo } from '#dominio/instrumentos/ins-cuando-gana-la-gpu/costes.ts';
import { mesaDeQuienGana } from '#dominio/instrumentos/ins-cuando-gana-la-gpu/instrumento.ts';
import {
  corteEscrito,
  corteVisto,
  MAS_NUMEROS,
  PASOS,
  tiempoEscrito,
  tiempos,
  vecesEscritas,
} from '#dominio/instrumentos/ins-cuando-gana-la-gpu/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-cuando-gana-la-gpu/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { Grafica } from '../formas/Grafica.tsx';
import type { EjeEscrito, Serie } from '../formas/Grafica.tsx';
import { Valores } from '../formas/Valores.tsx';

type Props = PropsDeVista<typeof mesaDeQuienGana>;

const EN_X: EjeEscrito = {
  nombre: 'Cuántos números',
  desde: 1,
  hasta: MAS_NUMEROS,
  multiplica: true,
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

function Vista({ estado, pieza, paso }: Props) {
  const { cpu, gpu } = tiempos(estado);
  const visto = corteVisto(estado);
  const empezado = estado.hechos > 0;
  const gana = `la ${cpu <= gpu ? 'CPU' : 'GPU'}, ×${empezado ? vecesEscritas(estado) : ''}`;
  return (
    <Dibujo paso={paso}>
      <Grafica
        series={[
          { nombre: 'la CPU', puntos: curva(estado, (numeros) => tarda(enLaCpu(estado), numeros)) },
          { nombre: 'la GPU', puntos: curva(estado, (numeros) => tarda(enLaGpu(estado), numeros)) },
        ]}
        ejeX={EN_X}
        ejeY={EN_Y}
        letrasDeY={4}
        {...(visto !== null && {
          punto: {
            id: 'cruce',
            x: visto,
            y: tarda(enLaCpu(estado), visto),
            texto: `${corteEscrito(visto)} números`,
          },
        })}
        pieza={pieza}
      />
      <Valores
        valores={[
          { id: 'cpu', nombre: 'la CPU', valor: empezado ? tiempoEscrito(cpu) : '…' },
          { id: 'gpu', nombre: 'la GPU', valor: empezado ? tiempoEscrito(gpu) : '…' },
          { id: 'gana', nombre: 'acaba antes', valor: empezado ? gana : '…' },
          {
            id: 'corte',
            nombre: 'la GPU gana',
            valor:
              visto !== null
                ? `desde ${corteEscrito(visto)}`
                : corte(estado) === null && estado.hechos === PASOS
                  ? 'nunca'
                  : 'todavía no',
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
