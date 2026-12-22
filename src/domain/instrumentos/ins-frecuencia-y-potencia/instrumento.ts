/** `ins-frecuencia-y-potencia`: cuánto trabajo se puede hacer sin pasarse de un límite de calor. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { consumo, trabajoPorSegundo } from './modelo.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const LIMITE = 65_000;
const EMPIEZA = 2000;

const enDecimal = (numero: number): string => String(numero).replace('.', ',');
const ghz = ({ estado }: Final<Estado>): string => enDecimal(estado.frecuencia / 1000);
const trabajo = ({ estado }: Final<Estado>): string => enDecimal(trabajoPorSegundo(estado) / 1000);
const ganancia = (uno: Final<Estado>, dos: Final<Estado>): number =>
  trabajoPorSegundo(dos.estado) / trabajoPorSegundo(uno.estado) - 1;

/** Qué parte del calor es corriente que se escapa, en tantos por ciento. */
function parteDeLaFuga({ estado }: Final<Estado>): number {
  const { fuga, total } = consumo(estado);
  return Math.round((fuga / total) * 100);
}

function tramoDe(cuanto: number): number {
  if (cuanto <= 0) return 0;
  if (cuanto < 0.25) return 1;
  return cuanto <= 0.5 ? 2 : 3;
}

export const mesaDeFrecuenciaYPotencia: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-frecuencia-y-potencia',
    titulo: 'Más deprisa o más núcleos',
    resumen: 'Un procesador inventado con un límite de calor, para repartirlo entre frecuencia y núcleos.',
    representa: [
      'Que el gasto de trabajar crece con la frecuencia y con el cuadrado de la tensión.',
      'Que ir más deprisa pide más tensión, y que hay una tensión mínima de la que no se puede bajar.',
      'Que cada núcleo pierde algo de corriente aunque vaya despacio.',
    ],
    omite: [
      'Los números son inventados. Se parecen a los de un procesador de sobremesa y no salen de ninguno.',
      'Supone que el trabajo se reparte entre los núcleos sin perder nada. Casi ningún programa se deja.',
      'Supone que cada núcleo termina una instrucción por ciclo, vaya a la frecuencia que vaya. Uno de verdad espera más ciclos a la memoria cuanto más deprisa va.',
    ],
    fuentes: [{ recurso: '17-2025-eijkhout-intro-hpc-vol1', lugar: '§1.7.1, págs. 53-55' }],
  },
  motor,
  escenarios: [
    {
      id: 'el-mismo-calor',
      titulo: 'Un núcleo o dos, con el mismo límite de calor',
      invitacion:
        'Sube la frecuencia hasta que no quepa más calor. Luego prueba con otro número de núcleos y mira cuánto trabajo sale.',
      configuracion: { nucleos: 1, frecuencia: EMPIEZA, limite: LIMITE },
      comparar: {
        rotulos: ['Un núcleo', 'Dos núcleos'],
        configuracion: { nucleos: 2, frecuencia: EMPIEZA, limite: LIMITE },
      },
      horizonte: 18,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuánto trabajo más hacen dos núcleos que uno con el mismo límite de calor?',
        opciones: [
          'Ninguno, porque el calor es el mismo',
          'Menos de una cuarta parte más',
          'Entre una cuarta parte y la mitad más',
          'Más de la mitad más',
        ],
        correcta: ([uno, dos]) => tramoDe(ganancia(uno, dos)),
        explicacion: ([uno, dos]) =>
          `Un núcleo llega a ${ghz(uno)} GHz. Dos se quedan en ${ghz(dos)}, y entre los dos hacen un ${String(Math.round(ganancia(uno, dos) * 100))} % más. Los últimos GHz de un núcleo son los más caros, porque piden también más tensión.`,
      },
      fotogramas: [0, 6, 12],
    },
    {
      id: 'muchos-nucleos',
      titulo: 'Cuatro núcleos o dieciséis',
      invitacion: 'Si dos núcleos hacen más que uno, prueba con muchos. El límite de calor es el de antes.',
      configuracion: { nucleos: 4, frecuencia: EMPIEZA, limite: LIMITE },
      comparar: {
        rotulos: ['4 núcleos', '16 núcleos'],
        configuracion: { nucleos: 16, frecuencia: EMPIEZA, limite: LIMITE },
      },
      horizonte: 18,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Quiénes hacen más trabajo con el mismo límite de calor, los 4 núcleos o los 16?',
        opciones: ['Los 16', 'Los 4', 'Hacen el mismo'],
        correcta: ([pocos, muchos]) => {
          const cuanto = ganancia(pocos, muchos);
          if (cuanto === 0) return 2;
          return cuanto > 0 ? 0 : 1;
        },
        explicacion: ([pocos, muchos]) =>
          `Los 4 van a ${ghz(pocos)} GHz y terminan ${trabajo(pocos)} miles de millones de instrucciones por segundo. Los 16 tienen que bajar a ${ghz(muchos)} GHz y se quedan en ${trabajo(muchos)}. Ya tienen la tensión en su mínimo, así que por despacio que vayan cada instrucción les cuesta la misma energía. Y el ${String(parteDeLaFuga(muchos))} % de su calor es corriente que se escapa, que se paga por cada núcleo, trabaje mucho o poco.`,
      },
      fotogramas: [0, 1],
    },
  ],
};

export default registrar(mesaDeFrecuenciaYPotencia);
