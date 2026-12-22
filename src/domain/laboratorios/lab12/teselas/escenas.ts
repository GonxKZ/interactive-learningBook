/** Las escenas de la mesa `teselas`. Las respuestas y las cifras salen de los viajes que se han contado. */
import type { Escenario, Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { bytes, decimal } from '../comun/cifras.ts';
import { diferencia } from './atencion.ts';
import { minimoDeTraidos } from './cota.ts';
import type { AccionDeTeselas, Acabado, Cambio } from './montaje.ts';
import type { ConfiguracionDeTeselas, EstadoDeTeselas } from './motor.ts';
import { paraQuedarseQuieta } from './programa.ts';
import type { Atencion, Producto } from './programa.ts';
import { viajesDe } from './textos.ts';
import { MATRICES } from './viajes.ts';
import type { Matriz } from './toques.ts';

type Escena = Escenario<ConfiguracionDeTeselas, EstadoDeTeselas, AccionDeTeselas>;
type Acabada = Final<EstadoDeTeselas>;

const PRODUCTO: Producto = { que: 'producto', lado: 24, orden: 'ijk', tesela: 1, grande: 0 };
const ATENCION: Atencion = {
  que: 'atencion',
  posiciones: 24,
  ancho: 4,
  manera: 'guardada',
  tesela: 1,
};

const avanzar = (bucle: number): AccionDeTeselas => ({ tipo: 'avanzar', bucle });
const HASTA_EL_FINAL = avanzar(-1);
const cambiar = (cambio: Cambio): AccionDeTeselas => ({ tipo: 'cambiar', cambio });
const entero = (valor: number): string => decimal(valor, 0);

/** El último programa acabado que cumple una condición. */
function visto({ estado }: Acabada, cual: (acabado: Acabado) => boolean): Acabado {
  const acabado = estado.rastro.findLast(cual);
  if (acabado === undefined) throw new RangeError('Ese programa no ha acabado en esta historia');
  return acabado;
}

const traidos = ({ traidos: suyos }: Acabado): number => suyos.at(-1) ?? 0;

/** Cuántos números de una matriz han salido del estante en lo que hay puesto. */
const salidasDe = ({ estado }: Acabada, matriz: Matriz): number =>
  estado.trabajo.mesas.at(-1)?.viajes.traidos[MATRICES.indexOf(matriz)] ?? 0;

const traerYLlevar: Escena = {
  id: 'traer-y-llevar',
  titulo: 'Traer y llevar',
  invitacion:
    'Dos matrices de 24 × 24 están en un estante, y en la mesa caben 100 números. Para multiplicar hay que ir trayendo lo que haga falta. Mira cuántas veces sale cada uno.',
  configuracion: {
    programa: PRODUCTO,
    sitios: [100],
    guion: [
      avanzar(2),
      avanzar(2),
      avanzar(1),
      avanzar(2),
      avanzar(1),
      avanzar(1),
      avanzar(1),
      avanzar(0),
      avanzar(0),
      HASTA_EL_FINAL,
    ],
  },
  horizonte: 14,
  fotogramas: [0, 1, 3, 8],
  prediccion: {
    pregunta: '¿Cuántas veces sale del estante cada número de la matriz B?',
    opciones: ['Una', 'Dos o tres', 'Veinticuatro, una por cada fila del resultado'],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const veces = salidasDe(final, 'B') / PRODUCTO.lado ** 2;
      if (veces < 1.5) return 0;
      return veces < 4 ? 1 : 2;
    },
    explicacion: ([final]) => {
      const lado = PRODUCTO.lado ** 2;
      const [a, b] = [salidasDe(final, 'A'), salidasDe(final, 'B')];
      return `Sale ${entero(b / lado)} veces, y cada uno de A, ${a === lado ? 'una' : entero(a / lado)}. Una fila de A se usa ${entero(PRODUCTO.lado)} veces seguidas y cabe en la mesa. Un número de B no vuelve a hacer falta hasta la fila siguiente del resultado, y para entonces han pasado por la mesa los otros ${entero(lado - 1)} de B y hace mucho que salió.`;
    },
  },
};

const elTamanoJusto: Escena = {
  id: 'el-tamano-justo',
  titulo: 'El tamaño justo',
  invitacion:
    'Las mismas cuentas, ahora por teselas. Ve probando tamaños cada vez más grandes en una mesa donde caben 100 números, y mira cuándo dejan de bajar los viajes.',
  configuracion: {
    programa: { ...PRODUCTO, tesela: 2 },
    sitios: [100],
    guion: [HASTA_EL_FINAL, ...[4, 8, 12].flatMap((a) => [cambiar({ mando: 'tesela', a }), HASTA_EL_FINAL])],
  },
  horizonte: 12,
  fotogramas: [0, 1, 5, 7],
  prediccion: {
    pregunta: '¿Qué pasa al agrandar las teselas de 8 × 8 a 12 × 12?',
    opciones: ['Hacen falta menos viajes', 'Hacen falta los mismos', 'Hacen falta muchos más'],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const [ocho, doce] = [8, 12].map((lado) =>
        viajesDe(visto(final, ({ programa }) => programa.tesela === lado)),
      );
      const crece = (doce ?? 0) / (ocho ?? 1);
      if (crece < 0.95) return 0;
      return crece < 1.5 ? 1 : 2;
    },
    explicacion: ([final]) => {
      const de = (lado: number): number => viajesDe(visto(final, ({ programa }) => programa.tesela === lado));
      return `De 2 a 8 los viajes bajan de ${entero(de(2))} a ${entero(de(8))}, porque los números que se traen sirven para más cuentas. Con 12 suben a ${entero(de(12))}. La tesela de C tiene entonces 144 números y en la mesa caben 100: cuando se va a usar uno, ya ha salido para hacer sitio a los demás, y así en todas las vueltas. El mejor tamaño es el más grande que cabe, contando también lo que hace falta de A y de B a la vez.`;
    },
  },
};

const pareceQueCabe: Escena = {
  id: 'parece-que-cabe',
  titulo: 'Parece que cabe',
  invitacion:
    'En esta mesa caben 25 números. Una tesela de 4 × 4 tiene 16. Prueba con teselas de 2, de 3 y de 4, y mira cuál hace menos viajes.',
  configuracion: {
    programa: { ...PRODUCTO, tesela: 2 },
    sitios: [25],
    guion: [HASTA_EL_FINAL, ...[3, 4].flatMap((a) => [cambiar({ mando: 'tesela', a }), HASTA_EL_FINAL])],
  },
  horizonte: 10,
  fotogramas: [0, 1, 3, 5],
  prediccion: {
    pregunta: '¿Qué teselas hacen menos viajes en una mesa de 25 sitios?',
    opciones: ['Las de 2 × 2', 'Las de 3 × 3', 'Las de 4 × 4'],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const viajes = [2, 3, 4].map((lado) =>
        viajesDe(visto(final, ({ programa }) => programa.tesela === lado)),
      );
      return viajes.indexOf(Math.min(...viajes));
    },
    explicacion: ([final]) => {
      const de = (lado: number): string =>
        entero(viajesDe(visto(final, ({ programa }) => programa.tesela === lado)));
      const [deTres, deCuatro] = [3, 4].map(paraQuedarseQuieta);
      return `Las de 3, con ${de(3)}. Las de 2 hacen ${de(2)} y las de 4, ${de(4)}, aunque sus 16 números quepan de sobra. La tesela de C solo se queda quieta si caben con ella una columna de A, el número que la va sustituyendo y dos filas de B, la que se acaba de usar y la siguiente. Con teselas de 3 son ${entero(deTres ?? 0)} números y con teselas de 4, ${entero(deCuatro ?? 0)}: faltan ${entero((deCuatro ?? 0) - (final.estado.sitios[0] ?? 0))} sitios, y por ellos C va y vuelve en casi todas las cuentas.`;
    },
  },
};

const laCota: Escena = {
  id: 'la-cota',
  titulo: 'La línea que no se cruza',
  invitacion:
    'Hay un mínimo de viajes que no baja ningún orden de los bucles. Prueba otros órdenes con teselas de 8, y después otra mesa cuatro veces más pequeña, y busca la manera de cruzar la línea.',
  configuracion: {
    programa: { ...PRODUCTO, tesela: 8 },
    sitios: [100],
    guion: [
      HASTA_EL_FINAL,
      cambiar({ mando: 'orden', a: 'ikj' }),
      HASTA_EL_FINAL,
      cambiar({ mando: 'orden', a: 'kji' }),
      HASTA_EL_FINAL,
      cambiar({ mando: 'orden', a: 'ijk' }),
      cambiar({ mando: 'sitio', a: 25 }),
      HASTA_EL_FINAL,
      cambiar({ mando: 'tesela', a: 3 }),
      HASTA_EL_FINAL,
    ],
  },
  horizonte: 16,
  fotogramas: [0, 1, 5, 10],
  prediccion: {
    pregunta: '¿Cuánto baja el mínimo de viajes con una mesa cuatro veces más grande?',
    opciones: ['A la cuarta parte', 'A la mitad, más o menos', 'No baja'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const [pequena, grande] = [25, 100].map((sitio) => {
        const suyo = estado.rastro.find(({ sitios }) => sitios[0] === sitio);
        return suyo?.programa.que === 'producto' ? minimoDeTraidos(suyo.programa.lado, sitio) : 0;
      });
      const baja = (pequena ?? 0) / (grande ?? 1);
      if (baja > 3) return 0;
      return baja > 1.5 ? 1 : 2;
    },
    explicacion: ([final]) => {
      const de = (sitio: number, tesela: number): Acabado =>
        visto(
          final,
          ({ programa, sitios }) =>
            programa.que === 'producto' &&
            programa.orden === 'ijk' &&
            sitios[0] === sitio &&
            programa.tesela === tesela,
        );
      const minimo = (sitio: number): string => entero(Math.ceil(minimoDeTraidos(PRODUCTO.lado, sitio)));
      return `Con 25 sitios, en ningún orden se puede hacer trayendo menos de ${minimo(25)} números, y con 100, menos de ${minimo(100)}. Depende de la raíz del tamaño de la mesa, y por eso cuatro veces más sitio lo deja en la mitad. Está demostrado que no se puede bajar de ahí, pero no que se pueda llegar: las mejores teselas de cada una traen ${entero(traidos(de(25, 3)))} y ${entero(traidos(de(100, 8)))}. Cambiar el orden cambia cuántos vuelven, pero ninguno pasa al otro lado de la línea.`;
    },
  },
};

const dosMesas: Escena = {
  id: 'una-mesa-detras-de-otra',
  titulo: 'Una mesa detrás de otra',
  invitacion:
    'Ahora hay dos mesas: una muy pequeña, donde se hacen las cuentas, y otra más grande entre ella y el estante. Elige teselas para la pequeña y después trocea otra vez para la grande.',
  configuracion: {
    programa: { ...PRODUCTO, tesela: 3 },
    sitios: [25, 450],
    guion: [HASTA_EL_FINAL, cambiar({ mando: 'grande', a: 12 }), HASTA_EL_FINAL],
  },
  horizonte: 8,
  fotogramas: [0, 1, 3],
  prediccion: {
    pregunta: '¿Dónde se ahorran viajes al trocear por segunda vez?',
    opciones: ['Entre las dos mesas', 'Entre el estante y la mesa grande', 'En los dos sitios', 'En ninguno'],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const [una, dos] = [0, 12].map((lado) =>
        visto(final, ({ programa }) => programa.que === 'producto' && programa.grande === lado),
      );
      const ahorra = (n: number): boolean => (dos?.traidos[n] ?? 0) < 0.9 * (una?.traidos[n] ?? 0);
      if (ahorra(0)) return ahorra(1) ? 2 : 0;
      return ahorra(1) ? 1 : 3;
    },
    explicacion: ([final]) => {
      const de = (lado: number, n: number): string =>
        entero(
          visto(final, ({ programa }) => programa.que === 'producto' && programa.grande === lado).traidos[
            n
          ] ?? 0,
        );
      return `Del estante a la mesa grande pasan de traerse ${de(0, 1)} números a ${de(12, 1)}. A la mesa pequeña llegan ${de(0, 0)} con un nivel y ${de(12, 0)} con dos, más o menos los mismos, porque dentro de la tesela grande se sigue trabajando de 3 en 3. Cada tamaño de tesela arregla los viajes de una mesa. En la GPU, la memoria compartida hace de mesa pequeña y la L2, de grande.`;
    },
  },
};

const laMatrizQueNuncaSeGuarda: Escena = {
  id: 'la-matriz-que-nunca-se-guarda',
  titulo: 'La matriz que nunca se guarda',
  invitacion:
    'La atención compara cada posición de un texto con todas las demás. Primero se guardan todos los parecidos, como dice la fórmula. Después se trocea, y al final se deja de guardarlos.',
  configuracion: {
    programa: ATENCION,
    sitios: [100],
    guion: [
      avanzar(2),
      avanzar(1),
      avanzar(0),
      avanzar(2),
      avanzar(0),
      HASTA_EL_FINAL,
      cambiar({ mando: 'tesela', a: 8 }),
      HASTA_EL_FINAL,
      cambiar({ mando: 'manera', a: 'sin-guardar' }),
      avanzar(3),
      avanzar(3),
      avanzar(2),
      avanzar(1),
      avanzar(0),
      HASTA_EL_FINAL,
    ],
  },
  horizonte: 20,
  fotogramas: [0, 3, 8, 12],
  prediccion: {
    pregunta: '¿Cambia el resultado si no se guarda la matriz de parecidos?',
    opciones: [
      'Sí, sale una aproximación',
      'No: salen los mismos números, salvo el redondeo',
      'Solo si el texto es largo',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) =>
      estado.programa.que === 'atencion' && diferencia(estado.programa) < 1e-9 ? 1 : 0,
    explicacion: ([final]) => {
      const de = (manera: Atencion['manera'], tesela: number): number =>
        viajesDe(
          visto(
            final,
            ({ programa }) =>
              programa.que === 'atencion' && programa.manera === manera && programa.tesela === tesela,
          ),
        );
      const [entera, troceada, sinGuardar] = [de('guardada', 1), de('guardada', 8), de('sin-guardar', 8)];
      const parecidos = ATENCION.posiciones ** 2;
      return `Salen los mismos: de una manera a la otra ningún número cambia ni en una milmillonésima. La softmax parece necesitar la fila entera, pero le basta con el mayor parecido y la suma, que se van corrigiendo. Los viajes bajan primero de ${entero(entera)} a ${entero(troceada)}, solo por trocear los dos productos. Al dejar de guardar los parecidos bajan a ${entero(sinGuardar)}: son ${entero((troceada - sinGuardar) / parecidos)} viajes menos por cada uno de los ${entero(parecidos)} parecidos, que se escribía al calcularlo, se leía y se escribía en la softmax y se volvía a leer para usarlo. Con 65 536 posiciones y números \`float\`, la matriz de parecidos ocuparía ${bytes(4 * 65_536 ** 2)}, más de lo que cabe en la memoria de esta GPU.`;
    },
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Libre',
  invitacion:
    'Elige el orden de los bucles, las teselas y lo que cabe en cada mesa. Busca el programa que hace menos viajes y mira a cuánto se queda de la línea.',
  configuracion: { programa: { ...PRODUCTO, tesela: 4 }, sitios: [64], guion: [avanzar(5), avanzar(2)] },
  horizonte: 40,
  fotogramas: [0, 2],
};

export const ESCENAS = [
  traerYLlevar,
  elTamanoJusto,
  pareceQueCabe,
  laCota,
  dosMesas,
  laMatrizQueNuncaSeGuarda,
  libre,
] as const;
