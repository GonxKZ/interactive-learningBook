/** El corte del libro: sus ocho volúmenes, uno encima de otro, como las capas de un terreno. */
import type { PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import volumen1 from '#contenido/plan/volumen-1.ts';
import volumen2 from '#contenido/plan/volumen-2.ts';
import volumen3 from '#contenido/plan/volumen-3.ts';
import volumen4 from '#contenido/plan/volumen-4.ts';
import volumen5 from '#contenido/plan/volumen-5.ts';
import volumen6 from '#contenido/plan/volumen-6.ts';
import volumen7 from '#contenido/plan/volumen-7.ts';
import volumen8 from '#contenido/plan/volumen-8.ts';
import type { Diagrama } from '../diagrama.ts';
import type { Volumen } from '../tema.ts';

const CAPAS: readonly {
  readonly volumen: Volumen;
  readonly plan: PlanDeVolumen;
  readonly nombre: string;
  readonly cuenta: string;
}[] = [
  {
    volumen: 8,
    plan: volumen8,
    nombre: 'GPU',
    cuenta: 'Miles de hilos a la vez: CUDA desde C++ y los cálculos que mueven miles de datos a la vez',
  },
  {
    volumen: 7,
    plan: volumen7,
    nombre: 'Sistemas',
    cuenta: 'Juegos con 16 ms por imagen, patrones de diseño y máquinas que se ponen de acuerdo',
  },
  {
    volumen: 6,
    plan: volumen6,
    nombre: 'Datos, hilos y velocidad',
    cuenta: 'Cada estructura, en el papel y cronometrada. Varios hilos sobre el mismo dato',
  },
  {
    volumen: 5,
    plan: volumen5,
    nombre: 'Java, Python y Rust',
    cuenta: 'Otras maneras de programar, y quién libera la memoria en cada una',
  },
  {
    volumen: 4,
    plan: volumen4,
    nombre: 'C y C++',
    cuenta: 'Lo que dice la norma, y lo que hacen de verdad los objetos, los tipos y las plantillas',
  },
  {
    volumen: 3,
    plan: volumen3,
    nombre: 'Lenguajes',
    cuenta: 'De la gramática al programa cargado en memoria, haciendo un lenguaje por el camino',
  },
  {
    volumen: 2,
    plan: volumen2,
    nombre: 'Sistema operativo y memoria',
    cuenta: 'Quién reparte la máquina, cómo se traduce una dirección y dónde vive cada dato',
  },
  {
    volumen: 1,
    plan: volumen1,
    nombre: 'Silicio',
    cuenta: 'Del interruptor a la suma, y de ahí al procesador que se adelanta a su programa',
  },
];

const [IZQUIERDA, DERECHA] = [40, 880];
const ARRIBA = 40;
const ALTO = 66;

/** La línea ondulada que separa dos capas. Cada una se dobla a su manera, y siempre igual. */
function borde(cual: number): readonly (readonly [number, number])[] {
  const y = ARRIBA + ALTO * cual;
  if (cual === 0 || cual === CAPAS.length)
    return [
      [IZQUIERDA, y],
      [DERECHA, y],
    ];
  return Array.from({ length: 41 }, (_, i) => {
    const parte = i / 40;
    const onda = Math.sin(parte * 5.2 + cual * 1.9) * 3.6 + Math.sin(parte * 11 + cual * 3.1) * 1.6;
    return [IZQUIERDA + (DERECHA - IZQUIERDA) * parte, y + onda] as const;
  });
}
const linea = (puntos: readonly (readonly [number, number])[]): string =>
  puntos.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');

const total = CAPAS.reduce((suma, { plan }) => suma + plan.capitulos.length, 0);

const diagrama: Diagrama = {
  id: 'ocho-volumenes',
  cuenta: `Los ocho volúmenes del libro, apilados como las capas de un terreno. De abajo arriba: ${CAPAS.toReversed()
    .map(({ volumen, nombre, plan }) => `${volumen}, ${nombre}, ${plan.capitulos.length} capítulos`)
    .join('; ')}. En total, ${total} capítulos.`,
  ancho: 920,
  alto: ARRIBA + ALTO * CAPAS.length + 40,
  dibujar: (hoja) => {
    CAPAS.forEach(({ volumen, plan, nombre, cuenta }, i) => {
      const [techo, suelo] = [borde(i), borde(i + 1)];
      const capa = `M${linea(techo)}L${linea(suelo.toReversed())}Z`;
      hoja.trazo({ clase: 'camino', d: capa, relleno: `v${volumen}suave`, borde: null, grosor: 0 });
      const canto = (puntos: typeof techo): typeof techo => puntos.filter(([x]) => x <= IZQUIERDA + 42);
      const filo =
        i === 0
          ? ([
              [IZQUIERDA, ARRIBA],
              [IZQUIERDA + 40, ARRIBA],
            ] as const)
          : canto(techo);
      const pie =
        i === CAPAS.length - 1
          ? ([
              [IZQUIERDA, ARRIBA + ALTO * CAPAS.length],
              [IZQUIERDA + 40, ARRIBA + ALTO * CAPAS.length],
            ] as const)
          : canto(suelo);
      hoja.trazo({ clase: 'trama', d: `M${linea(filo)}L${linea(pie.toReversed())}Z`, volumen });
      hoja.trazo({
        clase: 'camino',
        d: `M${linea(techo)}`,
        relleno: null,
        borde: `v${volumen}`,
        grosor: 1.5,
      });
      const y = ARRIBA + ALTO * i;
      hoja.texto({ x: 100, y: y + 15, ancho: 40 }, String(volumen), {
        tamano: 27,
        cara: 'firme',
        tinta: `v${volumen}`,
      });
      hoja.texto({ x: 130, y: y + 10, ancho: 560 }, nombre, { tamano: 18, cara: 'firme', renglones: 1 });
      hoja.texto({ x: 130, y: y + 35, ancho: 600 }, cuenta, { tamano: 14.5, renglones: 1 });
      hoja.texto({ x: DERECHA - 16, y: y + 11, ancho: 120 }, `${plan.capitulos.length} capítulos`, {
        tamano: 14.5,
        ancla: 'end',
        cara: 'cursiva',
        tinta: 'secundaria',
      });
    });
    const abajo = ARRIBA + ALTO * CAPAS.length;
    hoja.trazo({
      clase: 'rect',
      zona: { x: IZQUIERDA, y: ARRIBA, ancho: DERECHA - IZQUIERDA, alto: ALTO * CAPAS.length },
      radio: 3,
      relleno: null,
      borde: 'firme',
      grosor: 1.5,
    });
  },
};
export default diagrama;
