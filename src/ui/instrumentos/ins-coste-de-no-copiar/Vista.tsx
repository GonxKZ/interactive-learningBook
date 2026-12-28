/** Un carril por vuelta, los tres a la misma escala: lo que se va en llevar datos, en esperar páginas y en calcular. */
import { mesaDeNoCopiar } from '#dominio/instrumentos/ins-coste-de-no-copiar/instrumento.ts';
import {
  enTiempo,
  enTiempoONada,
  idDeVuelta,
  ratosDe,
  seVaEn,
  total,
} from '#dominio/instrumentos/ins-coste-de-no-copiar/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-coste-de-no-copiar/motor.ts';
import {
  CAMBIOS,
  laMasLarga,
  MANERAS,
  VUELTAS,
} from '#dominio/instrumentos/ins-coste-de-no-copiar/vueltas.ts';
import type { Clase } from '#dominio/instrumentos/ins-coste-de-no-copiar/vueltas.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Carriles } from '../formas/Carriles.tsx';
import type { Tramo } from '../formas/Carriles.tsx';
import type { Marca } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { Valores } from '../formas/Valores.tsx';

type Props = PropsDeVista<typeof mesaDeNoCopiar>;

const MARCA: Readonly<Record<Clase, Marca>> = { copiar: 'usada', fallos: 'mal', calcular: 'activa' };
const NOMBRE: Readonly<Record<Clase, string>> = {
  copiar: 'llevar los datos',
  fallos: 'atender fallos',
  calcular: 'calcular',
};
const CLASES = ['copiar', 'fallos', 'calcular'] as const satisfies readonly Clase[];

/** Los ratos de una vuelta, puestos uno detrás de otro. Si una vuelta no se ha dado, su carril está vacío. */
const tramosDe = (estado: Estado, cual: number): readonly Tramo[] => {
  let ahora = 0;
  return (ratosDe(estado)[cual] ?? []).map(({ clase, ms }) => {
    const desde = ahora;
    ahora += ms;
    return { desde, hasta: ahora, marca: MARCA[clase], texto: NOMBRE[clase] };
  });
};

const Vista = ({ estado, pieza, paso }: Props) => {
  const nada = estado.dadas === 0;
  return (
    <Dibujo paso={paso}>
      <Carriles
        carriles={Array.from({ length: VUELTAS }, (_, cual) => ({
          id: idDeVuelta(cual),
          nombre: `vuelta ${String(cual + 1)}`,
          tramos: tramosDe(estado, cual),
        }))}
        hasta={laMasLarga(estado)}
        escribir={(ms) => (ms === 0 ? '0' : enTiempo(ms))}
        pieza={pieza}
      />
      <Valores
        valores={[
          ...CLASES.map((clase) => {
            const ms = seVaEn(estado, clase);
            return {
              id: clase,
              nombre: NOMBRE[clase],
              valor: nada ? '…' : enTiempoONada(ms),
              marca: ms === 0 ? ('apagada' as const) : MARCA[clase],
            };
          }),
          { id: 'total', nombre: 'el bucle entero', valor: nada ? '…' : enTiempo(total(estado)) },
        ]}
        letras={24}
        pieza={pieza}
      />
    </Dibujo>
  );
};

export default registrarVista(mesaDeNoCopiar, {
  Vista,
  ajustes: [
    {
      id: 'manera',
      rotulo: 'Cómo llegan los datos',
      clase: 'elegir',
      opciones: [
        { valor: 'copiar', rotulo: 'Con una copia' },
        { valor: 'fallos', rotulo: 'Ellos solos' },
        { valor: 'prefetch', rotulo: 'Avisando antes' },
      ],
      leer: ({ manera }) => manera,
      poner: (configuracion, valor) => ({
        ...configuracion,
        manera: MANERAS.find((cual) => cual === valor) ?? configuracion.manera,
      }),
    },
    {
      id: 'mib',
      rotulo: 'Cuántos son',
      clase: 'elegir',
      opciones: [
        { valor: '64', rotulo: '64 MiB' },
        { valor: '256', rotulo: '256 MiB' },
        { valor: '1024', rotulo: '1 GiB' },
      ],
      leer: ({ mib }) => String(mib),
      poner: (configuracion, valor) => ({ ...configuracion, mib: Number(valor) }),
    },
    {
      id: 'cambia',
      rotulo: 'Lo que toca la CPU en cada vuelta',
      clase: 'elegir',
      opciones: [
        { valor: 'nada', rotulo: 'Nada' },
        { valor: 'una', rotulo: 'Una página' },
        { valor: 'todo', rotulo: 'Todas' },
      ],
      leer: ({ cambia }) => cambia,
      poner: (configuracion, valor) => ({
        ...configuracion,
        cambia: CAMBIOS.find((cual) => cual === valor) ?? configuracion.cambia,
      }),
    },
  ],
});
