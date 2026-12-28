import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { percentil, sinSalir, tarda } from './estado.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

const UNA_PARADA: Configuracion = { cliente: 'espera', cada: 10, servicio: 2, parada: 80, dura: 300 };
const LENTO: Configuracion = { ...UNA_PARADA, servicio: 12, parada: 0 };

const p90 = ({ peticiones }: Estado): number => percentil(peticiones.map(tarda), 90) ?? 0;
const ultima = ({ peticiones }: Estado): number => peticiones.map(tarda).at(-1) ?? 0;

/** Cuántas peticiones apuntan una medida distinta en cada historia. */
const distintas = (una: Estado, otra: Estado): number =>
  una.peticiones.filter((peticion, i) => tarda(peticion) !== otra.peticiones.map(tarda)[i]).length;

/** Qué lado pasa de un límite: ninguno, los dos, solo el segundo o solo el primero. */
function quienPasa(una: number, otra: number, limite: number): number {
  if (una > limite) return otra > limite ? 1 : 3;
  return otra > limite ? 2 : 0;
}

export const escenarios: readonly [Escena, ...Escena[]] = [
  {
    id: 'una-parada',
    titulo: 'Un servidor que se para una vez',
    invitacion:
      'El servidor contesta en 2 ms, y a mitad de la prueba se queda parado 80. Un cliente espera cada respuesta antes de volver a pedir. El otro pide cada 10 ms, pase lo que pase. Los dos apuntan lo que tardan sus peticiones, y nueve de cada diez no pasan de su p90.',
    configuracion: UNA_PARADA,
    comparar: {
      rotulos: ['Espera', 'A su hora'],
      configuracion: { ...UNA_PARADA, cliente: 'a-su-hora' },
    },
    horizonte: 30,
    fotogramas: [0, 11, 12, 17, 23],
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Qué p90 sale con cada uno?',
      opciones: [
        'Menos de 5 ms con los dos',
        'Más de 5 ms con los dos',
        'Menos de 5 ms con el que espera, y más con el otro',
        'Más de 5 ms con el que espera, y menos con el otro',
      ],
      correcta: ([espera, aSuHora]) => quienPasa(p90(espera.estado), p90(aSuHora.estado), 5),
      explicacion: ([espera, aSuHora]) =>
        `Con el que espera son ${p90(espera.estado)} ms, y con el otro, ${p90(aSuHora.estado)}. El que espera hace una sola petición lenta. Durante el resto de la parada se queda callado, y ${sinSalir(espera.estado)} de las que tocaban no llegan a salir. El otro sí las hace, y apunta lo que ha esperado cada una.`,
    },
  },
  {
    id: 'desde-su-hora',
    titulo: 'Esperar y contar desde la hora que tocaba',
    invitacion:
      'La misma parada con dos clientes. El primero pide a su hora. El segundo espera cada respuesta, y a cada petición le cuenta el tiempo desde la hora que le tocaba salir.',
    configuracion: { ...UNA_PARADA, cliente: 'a-su-hora' },
    comparar: {
      rotulos: ['A su hora', 'Corrige'],
      configuracion: { ...UNA_PARADA, cliente: 'corrige' },
    },
    horizonte: 30,
    fotogramas: [0, 11, 15, 21, 30],
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿En cuántas de las treinta peticiones apuntan los dos una medida distinta?',
      opciones: ['En ninguna', 'En algunas', 'En todas'],
      correcta: ([una, otra]) => {
        const cuantas = distintas(una.estado, otra.estado);
        if (cuantas === 0) return 0;
        return cuantas === una.estado.peticiones.length ? 2 : 1;
      },
      explicacion: ([una, otra]) =>
        `En ${distintas(una.estado, otra.estado) || 'ninguna'}. El servidor las atiende de una en una, así que a la segunda le da igual esperar en su cola o en la del cliente. Mientras se cuente desde la hora que tocaba, el tiempo es el mismo.`,
    },
  },
  {
    id: 'no-da-abasto',
    titulo: 'Un servidor que no da abasto',
    invitacion:
      'Ahora no se para nunca, pero con cada petición tarda 12 ms y toca una cada 10. Uno de los clientes espera y el otro pide a su hora.',
    configuracion: LENTO,
    comparar: { rotulos: ['Espera', 'A su hora'], configuracion: { ...LENTO, cliente: 'a-su-hora' } },
    horizonte: 30,
    fotogramas: [0, 5, 15, 25],
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuánto tarda la última petición de cada uno?',
      opciones: [
        'Menos de 50 ms las dos',
        'Más de 50 ms las dos',
        'Menos de 50 ms la del que espera, y más la del otro',
        'Más de 50 ms la del que espera, y menos la del otro',
      ],
      correcta: ([espera, aSuHora]) => quienPasa(ultima(espera.estado), ultima(aSuHora.estado), 50),
      explicacion: ([espera, aSuHora]) =>
        `La del que espera, ${ultima(espera.estado)} ms, como todas las suyas. La del otro, ${ultima(aSuHora.estado)}, porque cada una llega cuando la anterior no ha acabado y la cola crece 2 ms con cada petición. El que espera ha hecho ${espera.estado.peticiones.length} en vez de ${aSuHora.estado.peticiones.length}. Sin querer, ha bajado el ritmo hasta el que el servidor aguanta.`,
    },
  },
  {
    id: 'libre',
    titulo: 'Páralo tú',
    invitacion:
      'El cliente espera cada respuesta. Para el servidor cuando quieras, las veces que quieras, e intenta que el p90 no se entere.',
    configuracion: { ...UNA_PARADA, parada: 0 },
    horizonte: 40,
    fotogramas: [0, 30],
  },
];
