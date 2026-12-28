/**
 * Dos escaleras con la misma medida, que multiplica: el peldaño está a la altura de lo que tarda una lectura. Debajo, las
 * dos leyendo a la vez la cadena por la que van.
 */
import { mesaDeLaEscalera } from '#dominio/instrumentos/ins-escalera-de-latencias/instrumento.ts';
import {
  deAbajoArriba,
  enElPeldano,
  idDeCarrera,
  idDePeldano,
  MAQUINAS,
  medidoEn,
  PELDANOS,
  SEGUNDO,
  tiempoEscrito,
  vecesEscritas,
} from '#dominio/instrumentos/ins-escalera-de-latencias/motor.ts';
import type { Estado, Maquina } from '#dominio/instrumentos/ins-escalera-de-latencias/motor.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Carriles } from '../formas/Carriles.tsx';
import type { Tramo } from '../formas/Carriles.tsx';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo, Zona } from '../formas/Dibujo.tsx';
import { lugarEn } from '../formas/ejes.ts';

type Props = PropsDeVista<typeof mesaDeLaEscalera>;
type Con = Pick<Props, 'estado' | 'pieza'>;

/** Se deja sitio encima del peldaño más alto, para su rótulo. */
const EJE = { desde: 1, hasta: 600, multiplica: true };
const aLaAltura = (ns: number): Medidas => ({ '--y': lugarEn(EJE, ns) });
/** Lo que mide cada unidad de las que se escriben, en nanosegundos, y dónde van las rayas. */
const unidadDe = ({ enSegundos }: Estado): number => (enSegundos ? SEGUNDO : 1);
const marcasDe = (estado: Estado): readonly number[] =>
  (estado.enSegundos ? [1, 10, 60] : [1, 10, 100]).map((cuantas) => cuantas * unidadDe(estado));
const NOMBRES = { cpu: 'CPU', gpu: 'GPU' } as const;

function Escaleras({ estado, pieza }: Con) {
  const { subidos, comparadas } = estado;
  return (
    <div className="escaleras">
      <div className="escaleras__marcas" aria-hidden="true">
        {marcasDe(estado).map((ns) => (
          <i key={ns} style={aLaAltura(ns)}>
            {tiempoEscrito(ns, estado)}
          </i>
        ))}
        {comparadas && <u style={aLaAltura(medidoEn(estado, 'gpu', 1))} />}
      </div>
      {MAQUINAS.map((maquina) => (
        <div key={maquina} className="escaleras__una">
          <p {...pieza(maquina)}>
            <span>{NOMBRES[maquina]}</span>
            <b data-valor>{comparadas ? `×${vecesEscritas(deAbajoArriba(maquina))}` : '…'}</b>
          </p>
          <div>
            {PELDANOS.slice(0, subidos).map((peldano, cual) => (
              <span
                key={peldano.cadena}
                className="escaleras__peldano"
                style={aLaAltura(peldano[maquina].ns)}
                {...pieza(idDePeldano(maquina, cual))}
              >
                <b data-valor>
                  {peldano[maquina].sitio}, {enElPeldano(peldano[maquina].ns, estado)}
                </b>
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Las lecturas de una máquina en lo que la GPU hace una. La última puede quedarse a medias. */
function lecturasDe(estado: Estado, maquina: Maquina, hasta: number): readonly Tramo[] {
  const ns = medidoEn(estado, maquina, estado.subidos - 1);
  if (ns === 0) return [];
  return Array.from({ length: Math.ceil(hasta / ns - 1e-9) }, (_, i) => ({
    desde: i * ns,
    hasta: Math.min(hasta, (i + 1) * ns),
    marca: (i + 1) * ns > hasta ? 'vacia' : maquina === 'gpu' ? 'activa' : 'usada',
  }));
}

function Carrera({ estado, pieza }: Con) {
  const unidad = unidadDe(estado);
  const hasta = PELDANOS[Math.max(0, estado.subidos - 1)]?.gpu.ns ?? 1;
  return (
    <Zona titulo={`En lo que la GPU lee una casilla, en ${estado.enSegundos ? 'segundos' : 'ns'}`}>
      <Carriles
        carriles={MAQUINAS.map((maquina) => ({
          id: idDeCarrera(maquina),
          nombre: NOMBRES[maquina],
          tramos: lecturasDe(estado, maquina, hasta).map((tramo) => ({
            ...tramo,
            desde: tramo.desde / unidad,
            hasta: tramo.hasta / unidad,
          })),
        }))}
        hasta={hasta / unidad}
        pieza={pieza}
      />
    </Zona>
  );
}

const Vista = ({ estado, pieza, paso }: Props) => (
  <Dibujo paso={paso}>
    <Escaleras estado={estado} pieza={pieza} />
    <Carrera estado={estado} pieza={pieza} />
  </Dibujo>
);

export default registrarVista(mesaDeLaEscalera, {
  Vista,
  ajustables: ['tres-cadenas'],
  ajustes: [
    {
      id: 'medida',
      rotulo: 'La lectura más corta dura',
      ayuda: 'Un nanosegundo cuesta imaginárselo. Los demás tiempos crecen en la misma proporción.',
      clase: 'elegir',
      opciones: [
        { valor: 'lo-que-dura', rotulo: 'lo que dura, 1,4 ns' },
        { valor: 'un-segundo', rotulo: 'un segundo' },
      ],
      leer: ({ enSegundos }) => (enSegundos ? 'un-segundo' : 'lo-que-dura'),
      poner: (_, valor) => ({ enSegundos: valor === 'un-segundo' }),
    },
  ],
});
