import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { momento, pausas, sinPausas } from './estado.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

const A = { nombre: 'A', trozos: 4, dura: 4 } as const;
const B = { nombre: 'B', trozos: 2, dura: 4 } as const;
const COMO_ESTA: Configuracion = { hilos: [A, B], perdon: null };

export const escenarios: readonly [Escena, ...Escena[]] = [
  {
    id: 'b-mas-rapida',
    titulo: 'La función de B, el doble de rápida',
    invitacion:
      'Dos hilos salen a la vez y la ronda acaba cuando acaban los dos. A tarda 16 ms y B, 8, así que un perfil dirá que la función de B se lleva un tercio del tiempo de procesador. En la segunda ronda la hemos hecho el doble de rápida.',
    configuracion: COMO_ESTA,
    comparar: {
      rotulos: ['Como está', 'B, la mitad'],
      configuracion: { ...COMO_ESTA, hilos: [A, { ...B, dura: 2 }] },
    },
    horizonte: 12,
    fotogramas: [0, 3, 5, 8],
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuánto baja lo que dura la ronda?',
      opciones: ['Nada', 'Menos de un tercio', 'Un tercio o más'],
      correcta: ([antes, despues]) => {
        const baja = momento(antes.estado) - momento(despues.estado);
        if (baja <= 0) return 0;
        return baja * 3 < momento(antes.estado) ? 1 : 2;
      },
      explicacion: ([antes, despues]) =>
        `Pasa de ${momento(antes.estado)} ms a ${momento(despues.estado)}. La ronda dura lo que tarda el último en acabar. Si no se ha tocado al último, el otro solo consigue esperar más.`,
    },
  },
  {
    id: 'perdonar',
    titulo: 'Acelerar el hilo A sin tocar su código',
    invitacion:
      'En la primera ronda, cada trozo de A dura 3 ms en vez de 4. En la segunda A sigue igual, y cada vez que acaba un trozo hacemos que B se pare 1 ms.',
    configuracion: { ...COMO_ESTA, hilos: [{ ...A, dura: 3 }, B] },
    comparar: {
      rotulos: ['Un cuarto menos', 'Un cuarto perdonado'],
      configuracion: { ...COMO_ESTA, perdon: { a: 'A', ms: 1 } },
    },
    horizonte: 14,
    fotogramas: [0, 3, 6, 8],
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuánto más tarda la segunda en acabar?',
      opciones: ['Nada', 'Lo mismo que suman las pausas', 'Algo, pero no lo que suman las pausas'],
      correcta: ([deVerdad, perdonada]) => {
        const mas = momento(perdonada.estado) - momento(deVerdad.estado);
        if (mas === 0) return 0;
        return mas === pausas(perdonada.estado) ? 1 : 2;
      },
      explicacion: ([deVerdad, perdonada]) =>
        `La primera acaba en el ms ${momento(deVerdad.estado)}, y la segunda, en el ${momento(perdonada.estado)}. Las pausas suman ${pausas(perdonada.estado)}, y al descontarlas quedan ${sinPausas(perdonada.estado)}. A no ha ido más deprisa, pero al lado de B sí, y con eso basta para saber qué pasaría.`,
    },
  },
  {
    id: 'hasta-donde',
    titulo: 'Acelerar el hilo A todavía más',
    invitacion:
      'Ahora sí tocamos la función de A. En la primera ronda cada trozo dura la mitad, 2 ms. En la segunda lo dejamos en 1.',
    configuracion: { ...COMO_ESTA, hilos: [{ ...A, dura: 2 }, B] },
    comparar: {
      rotulos: ['A, la mitad', 'A, la cuarta parte'],
      configuracion: { ...COMO_ESTA, hilos: [{ ...A, dura: 1 }, B] },
    },
    horizonte: 12,
    fotogramas: [0, 4, 8],
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Qué ronda acaba antes?',
      opciones: ['La primera', 'La segunda', 'Las dos a la vez'],
      correcta: ([mitad, cuarta]) => {
        const diferencia = momento(mitad.estado) - momento(cuarta.estado);
        if (diferencia === 0) return 2;
        return diferencia > 0 ? 1 : 0;
      },
      explicacion: ([mitad, cuarta]) =>
        momento(mitad.estado) === momento(cuarta.estado)
          ? `Las dos acaban en el ms ${momento(cuarta.estado)}. Con A en la mitad, B ya tarda lo mismo, y desde ahí quien manda es B.`
          : `La primera acaba en el ms ${momento(mitad.estado)}, y la segunda, en el ${momento(cuarta.estado)}. Mientras A siga siendo la última, lo que se le quite se nota.`,
    },
  },
  {
    id: 'libre',
    titulo: 'Reparte tú las mejoras',
    invitacion:
      'Son tres hilos, de 16, 12 y 4 ms. Cada mejora quita 1 ms a todos los trozos de un hilo que aún no hayan empezado. Tienes cuatro para repartir antes de que arranque la ronda. ¿Hasta cuánto la bajas?',
    configuracion: {
      hilos: [A, { ...B, trozos: 3 }, { nombre: 'C', trozos: 1, dura: 4 }],
      perdon: null,
    },
    horizonte: 20,
    fotogramas: [0, 11],
  },
];
