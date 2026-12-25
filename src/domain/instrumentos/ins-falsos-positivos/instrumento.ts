import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { falsosDe, llenoDe, motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const CUAL = ['El de siete', 'El de catorce', 'Los dos lo mismo'] as const;
const CUANTO = ['El doble', 'Unas cinco veces más', 'Más de diez veces más'] as const;

const DIEZ_BITS: Configuracion = { bitsPorClave: 10, sitios: 7, claves: 64, seGuardan: false };

export const mesaDelFiltro: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-falsos-positivos',
    titulo: 'Un filtro que se llena',
    resumen:
      'Se meten claves en un filtro de Bloom pequeño, se pregunta por mil que no están y se cuentan las que reciben un «quizá».',
    representa: [
      'Qué parte de los bits queda a uno según los que pide cada clave.',
      'Cuántas de las que no están reciben un «quizá», contadas una a una y con la fórmula.',
      'Lo que pasa cuando entran más claves de las previstas.',
    ],
    omite: [
      'Las claves son números y no contraseñas. Lo único que hace el filtro con ellas es revolverlas.',
      'Uno de verdad tiene millones de bits, y lo que se cuenta en él se parece mucho más a la fórmula.',
      'Lo que cuesta mirar cada sitio. Cada uno es una lectura en una parte distinta de la memoria.',
    ],
    fuentes: [{ recurso: 'broder-mitzenmacher-2005-bloom', lugar: 'pp. 3-5' }],
  },
  motor,
  escenarios: [
    {
      id: 'siete-o-catorce',
      titulo: 'Siete sitios o catorce',
      invitacion:
        'Los dos filtros tienen diez bits por clave y les entran las mismas. Uno pone a uno siete sitios por clave, y el otro, catorce. Mira cuánto se llena cada uno.',
      configuracion: DIEZ_BITS,
      comparar: { rotulos: ['Con siete', 'Con catorce'], configuracion: { ...DIEZ_BITS, sitios: 14 } },
      horizonte: 20,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuál dice más veces «quizá» a una clave que no está?',
        opciones: CUAL,
        correcta: ([siete, catorce]) => {
          const [uno, otro] = [falsosDe(siete.estado).length, falsosDe(catorce.estado).length];
          return uno === otro ? 2 : uno > otro ? 0 : 1;
        },
        explicacion: ([siete, catorce]) =>
          `De mil, el de siete lo dice ${String(falsosDe(siete.estado).length)} veces, y el de catorce, ${String(falsosDe(catorce.estado).length)}. El segundo mira el doble de sitios, y también llena el doble. Con siete acaba al ${String(llenoDe(siete.estado))} % y con catorce al ${String(llenoDe(catorce.estado))}, y entonces cada bit que se mira ya dice poco.`,
      },
      fotogramas: [0, 8, 18],
    },
    {
      id: 'se-llena',
      titulo: 'Más claves de las previstas',
      invitacion:
        'Los dos se han hecho para 64 claves. En el segundo entran 128, y nadie avisa de que ya no caben.',
      configuracion: DIEZ_BITS,
      comparar: {
        rotulos: ['Las previstas', 'El doble'],
        configuracion: { ...DIEZ_BITS, claves: 128 },
      },
      horizonte: 20,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuánto más falla con el doble de claves?',
        opciones: CUANTO,
        correcta: ([justo, pasado]) => {
          const veces = falsosDe(pasado.estado).length / Math.max(1, falsosDe(justo.estado).length);
          return veces > 10 ? 2 : veces > 3 ? 1 : 0;
        },
        explicacion: ([justo, pasado]) =>
          `Pasa de ${String(falsosDe(justo.estado).length)} de cada mil a ${String(falsosDe(pasado.estado).length)}. Los bits a uno suben del ${String(llenoDe(justo.estado))} al ${String(llenoDe(pasado.estado))} %, y para que falle tienen que estar a uno los siete que se miran. Al multiplicarlo siete veces, esa diferencia crece muchísimo.`,
      },
      fotogramas: [0, 8, 18],
    },
    {
      id: 'libre',
      titulo: 'Busca el mejor',
      invitacion:
        'Elige los bits que le tocan a cada clave y prueba con más sitios y con menos. Lo que da cada número se queda apuntado abajo.',
      configuracion: { bitsPorClave: 10, sitios: 2, claves: 64, seGuardan: true },
      horizonte: 20,
      fotogramas: [0, 8, 18],
    },
  ],
};

export default registrar(mesaDelFiltro);
