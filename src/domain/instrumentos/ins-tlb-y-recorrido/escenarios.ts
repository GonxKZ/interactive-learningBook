import type { Escenario, Final } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

const LEER: Accion = { tipo: 'leer' };

const base = { entradas: 8, reemplazo: 'la-mas-antigua', semilla: 7 } as const;

const enUnaVuelta = (paso: number): Configuracion => ({
  ...base,
  recorrido: { forma: 'array', enteros: 8 * 1024, paso, vueltas: 1 },
});

/** Un entero de cada página, dando vueltas a las mismas páginas. */
const unoPorPagina = (paginas: number, vueltas: number): Configuracion => ({
  ...base,
  recorrido: { forma: 'array', enteros: paginas * 1024, paso: 1024, vueltas },
});

const matriz = (orden: 'por-filas' | 'por-columnas'): Configuracion => ({
  ...base,
  recorrido: { forma: 'matriz', filas: 16, ancho: 1024, columnas: 4, orden },
});

const enDecimal = (numero: number): string => String(Math.round(numero * 1000) / 1000).replace('.', ',');

const lecturasDe = ({ estado }: Final<Estado>): number => estado.lecturas;

export const escenarios: readonly [Escena, ...Escena[]] = [
  {
    id: 'seguido',
    titulo: 'Uno detrás de otro',
    invitacion:
      'Un bucle lee 8192 enteros seguidos, que ocupan ocho páginas. Fíjate en qué ocurre al entrar en cada página y en todo lo que viene después.',
    configuracion: enUnaVuelta(1),
    horizonte: 16,
    fotogramas: [0, 1, 2, 16],
    comparar: { rotulos: ['Todos seguidos', 'Uno de cada 1024'], configuracion: enUnaVuelta(1024) },
    prediccion: {
      segun: 'esta-historia',
      pregunta: '¿Cuántas lecturas de memoria hacen falta, de media, para leer uno de esos enteros?',
      opciones: ['Una justa', 'Una y un poco más', 'Cinco'],
      correcta: ([{ estado }]) => {
        const media = estado.lecturas / estado.hechos;
        if (media === 1) return 0;
        return media < 2 ? 1 : 2;
      },
      explicacion: ([{ estado }]) =>
        `Salen ${enDecimal(estado.lecturas / estado.hechos)}. Hubo ${estado.fallos} fallos, uno al entrar en cada página, y cada uno añadió cuatro lecturas. Repartidas entre ${estado.hechos} enteros casi no se notan. La respuesta «cinco» sería la buena si cada lectura estrenara página.`,
    },
  },
  {
    id: 'una-pagina-de-mas',
    titulo: 'Una página de más',
    invitacion:
      'Hay ocho huecos y el bucle da cuatro vueltas a nueve páginas. Antes de cada lectura, busca qué traducción es la siguiente en salir y qué página se va a pedir.',
    configuracion: unoPorPagina(9, 4),
    horizonte: 36,
    fotogramas: [0, 8, 9, 10, 36],
    comparar: {
      rotulos: ['Se echa la más antigua', 'Se echa una al azar'],
      configuracion: { ...unoPorPagina(9, 4), reemplazo: 'al-azar' },
    },
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuál de las dos maneras de elegir a quién se echa acierta más en este bucle?',
      opciones: ['Echar la más antigua', 'Echar una al azar', 'Aciertan lo mismo'],
      correcta: ([antigua, azar]) => {
        if (antigua.estado.fallos === azar.estado.fallos) return 2;
        return antigua.estado.fallos < azar.estado.fallos ? 0 : 1;
      },
      explicacion: ([antigua, azar]) =>
        `Echando la más antigua hay ${antigua.estado.fallos} fallos en ${antigua.estado.hechos} lecturas, y echando una al azar, ${azar.estado.fallos}. En un bucle que da vueltas, la que lleva más tiempo sin usarse es la que se va a pedir enseguida.`,
    },
  },
  {
    id: 'filas-y-columnas',
    titulo: 'Por filas o por columnas',
    invitacion:
      'Una matriz de 16 filas, y cada fila ocupa una página. El bucle suma las cuatro primeras columnas. Mira en qué página cae cada lectura.',
    configuracion: matriz('por-columnas'),
    horizonte: 64,
    fotogramas: [0, 8, 16, 17, 64],
    comparar: { rotulos: ['Por columnas', 'Por filas'], configuracion: matriz('por-filas') },
    prediccion: {
      segun: 'las-dos-historias',
      pregunta:
        '¿Cuántas lecturas de memoria hace por columnas, si los 64 enteros son los mismos que por filas?',
      opciones: ['Las mismas', 'Más del doble', 'Dieciséis veces más'],
      correcta: ([columnas, filas]) => {
        const veces = lecturasDe(columnas) / lecturasDe(filas);
        if (veces === 1) return 0;
        return veces < 16 ? 1 : 2;
      },
      explicacion: ([columnas, filas]) =>
        `Por columnas son ${lecturasDe(columnas)} y por filas, ${lecturasDe(filas)}. Al bajar por una columna se pasa por 16 páginas antes de volver a la primera, y solo caben ocho, así que fallan las ${columnas.estado.fallos} lecturas. Por filas falla la primera de cada fila, ${filas.estado.fallos} en total.`,
    },
  },
  {
    id: 'volver-de-otro-proceso',
    titulo: 'Volver después de otro proceso',
    invitacion:
      'El bucle ha dado una vuelta a cuatro páginas y ha tenido que ceder el turno. Al volver, la TLB está vacía. Da la segunda vuelta.',
    configuracion: unoPorPagina(4, 2),
    preparacion: [LEER, LEER, LEER, LEER, { tipo: 'vaciar' }],
    horizonte: 4,
    fotogramas: [0, 1, 4],
    comparar: {
      rotulos: ['Se ha vaciado', 'Sigue como estaba'],
      configuracion: unoPorPagina(4, 2),
      preparacion: [LEER, LEER, LEER, LEER],
    },
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuántas lecturas de memoria de más cuesta haber vaciado la TLB?',
      opciones: ['Ninguna, porque las páginas siguen en la memoria', 'Cuatro', 'Dieciséis'],
      correcta: ([vaciada, intacta]) => {
        const demas = lecturasDe(vaciada) - lecturasDe(intacta);
        if (demas === 0) return 0;
        return demas <= 4 ? 1 : 2;
      },
      explicacion: ([vaciada, intacta]) =>
        `Son ${lecturasDe(vaciada) - lecturasDe(intacta)}, cuatro por cada una de las páginas que hay que volver a traducir. Los datos no se han movido. Lo que hay que volver a buscar es en qué marco están.`,
    },
  },
  {
    id: 'libre',
    titulo: 'Libre',
    invitacion:
      'Elige cuántos huecos hay, a quién se echa y cómo lee el bucle. En cualquier momento puedes vaciar la TLB o invalidar una página.',
    configuracion: unoPorPagina(12, 3),
    horizonte: 200,
    fotogramas: [0, 12, 36],
  },
];
