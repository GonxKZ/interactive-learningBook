/** El método de Pratt, con una expresión y una tabla de fuerzas que se pueden cambiar. El motor es el analizador de L. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { FUERZAS_DE_L, motorPratt } from '#dominio/lenguaje-l/index.ts';
import type {
  Acabado,
  AccionDeGuion,
  ConfiguracionDePratt,
  EstadoDeGuion,
  SucesoDeLectura,
  TablaDeFuerzas,
  VistaDeLectura,
} from '#dominio/lenguaje-l/index.ts';

type Estado = EstadoDeGuion<VistaDeLectura, SucesoDeLectura>;

/** La tabla de L con otro `no`. */
export const conOtroNo = (no: number, { infijos, prefijos } = FUERZAS_DE_L): TablaDeFuerzas => ({
  infijos,
  prefijos: { ...prefijos, no },
});

const NO_DE_L = FUERZAS_DE_L.prefijos.no;
/** El `!` de C atrae más que cualquier operador de dos lados, como el cambio de signo. */
const NO_DE_C = FUERZAS_DE_L.prefijos['-'];

/** Lo que lleva escrito el último nodo que se hace, que es el que contiene a todos. */
const deFuera = ({ vista }: Estado): string => vista.nodos.at(-1)?.rotulo ?? '';

export const mesaDePratt: Mesa<ConfiguracionDePratt, Estado, AccionDeGuion, SucesoDeLectura | Acabado> = {
  ficha: {
    id: 'ins-pratt-de-l',
    titulo: 'Quién se queda con cada operando',
    resumen: 'Una expresión de L leída con el método de Pratt, con la fuerza de cada operador a la vista.',
    representa: [
      'Es el analizador de expresiones de L, con su tabla. Cada pilar mide lo que atrae su operador.',
      'El agua llega hasta la fuerza que pide la llamada que está leyendo. Si el operador que viene llega al agua o la pasa, se lo queda esa llamada. Si queda debajo, es de una de más afuera.',
    ],
    omite: [
      'Lo que valen las operaciones. Aquí solo se decide qué va con qué.',
      'Lo que hay alrededor de la expresión. Lo lee el descenso recursivo de antes.',
    ],
    fuentes: [{ recurso: '06-1973-pratt-top-down-operator-precedence', lugar: '§2.2 y §3' }],
  },
  motor: motorPratt,
  escenarios: [
    {
      id: 'no-a-igual-b',
      titulo: 'Qué se niega en `no a == b`',
      invitacion:
        'Las dos leen lo mismo, y solo cambia lo que atrae el `no`. Mira en cuál queda el `==` debajo del agua.',
      configuracion: { fuente: 'no a == b', fuerzas: FUERZAS_DE_L },
      comparar: {
        rotulos: ['El `no` de L', 'Uno como el `!` de C'],
        configuracion: { fuente: 'no a == b', fuerzas: conOtroNo(NO_DE_C) },
      },
      preparacion: [],
      horizonte: 20,
      // Al empezar, al comparar el `==`, con su nodo hecho y al acabar.
      fotogramas: [0, 6, 12, 15],
      prediccion: {
        pregunta: '¿En cuál de las dos se niega solo `a`?',
        opciones: ['En la del `no` de L', 'En la que hace como el `!` de C', 'En las dos'],
        segun: 'las-dos-historias',
        correcta: ([deL, deC]) => {
          const [enL, enC] = [deFuera(deL.estado) === '==', deFuera(deC.estado) === '=='];
          if (enL && enC) return 2;
          return enL ? 0 : 1;
        },
        explicacion: ([deL, deC]) =>
          `Con el \`no\` de L, el nodo de fuera es \`${deFuera(deL.estado)}\`, y se niega la comparación entera. Con el de C es \`${deFuera(deC.estado)}\`, y dentro está \`no a\`. El \`==\` atrae ${FUERZAS_DE_L.infijos['=='].fuerza}. Le sobra para los ${NO_DE_L} que pide el primero y no llega a los ${NO_DE_C} del segundo.`,
      },
    },
    {
      id: 'juntar-textos',
      titulo: 'Tres textos que se juntan',
      invitacion:
        'En L, `++` se agrupa por la izquierda. Cámbialo y mira qué operación queda dentro de la otra.',
      configuracion: { fuente: '"a" ++ "b" ++ "c"', fuerzas: FUERZAS_DE_L },
      preparacion: [],
      horizonte: 60,
      // Al empezar, al llegar al segundo `++`, con su nodo hecho y al acabar.
      fotogramas: [0, 9, 11, 18],
    },
  ],
};

export default registrar(mesaDePratt);
