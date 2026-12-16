/**
 * Escenas de la mesa `lab02/coherencia` para el volumen 1 (`coherencia`, `mover-datos`) y el
 * volumen 6 (`patologias-concurrentes`).
 */
import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import type {
  AccionDeCoherencia,
  ConfiguracionDeCoherencia,
  EstadoDeCoherencia,
  OperacionDeCoherencia,
} from './motor.ts';

type EscenaCoherencia = Escenario<ConfiguracionDeCoherencia, EstadoDeCoherencia, AccionDeCoherencia>;

export function compararMenos(primero: number, segundo: number): 0 | 1 | 2 {
  if (primero < segundo) return 0;
  return segundo < primero ? 1 : 2;
}

export function siSeCumple(condicion: boolean): 0 | 1 {
  return condicion ? 0 : 1;
}

const leer = (nucleo: number, linea = 0, palabra: 0 | 1 = 0): OperacionDeCoherencia => ({
  nucleo,
  tipo: 'leer',
  linea,
  palabra,
  valor: 0,
});

const escribir = (nucleo: number, valor: number, linea = 0, palabra: 0 | 1 = 0): OperacionDeCoherencia => ({
  nucleo,
  tipo: 'escribir',
  linea,
  palabra,
  valor,
});

const inc = (nucleo: number, linea: number, palabra: 0 | 1): OperacionDeCoherencia => ({
  nucleo,
  tipo: 'incrementar',
  linea,
  palabra,
  valor: 0,
});

const dosLectores: EscenaCoherencia = {
  id: 'dos-lectores',
  titulo: 'Dos lectores de la misma línea',
  invitacion:
    'El núcleo 0 lee la línea 0 y después la lee el núcleo 1. Observa cómo pasa de exclusiva (E) a compartida (S) en MESI frente a MSI.',
  configuracion: {
    protocolo: 'mesi',
    nucleos: 2,
    lineas: 1,
    rotulosPalabras: [['dato', 'vecino']],
    guion: [leer(0), leer(1), leer(0)],
  },
  comparar: {
    rotulos: ['MESI', 'MSI'],
    configuracion: {
      protocolo: 'msi',
      nucleos: 2,
      lineas: 1,
      rotulosPalabras: [['dato', 'vecino']],
      guion: [leer(0), leer(1), leer(0)],
    },
  },
  horizonte: 3,
  fotogramas: [0, 1, 2, 3],
  prediccion: {
    pregunta: '¿En qué estado acaban las dos cachés cuando ambos núcleos han leído la línea sin escribirla?',
    opciones: [
      'Ambas en compartida (S)',
      'Una en modificada (M) y otra en inválida (I)',
      'Ambas en exclusiva (E)',
    ],
    segun: 'esta-historia',
    correcta: ([final]) =>
      siSeCumple(final.estado.caches[0]?.[0]?.estado === 'S' && final.estado.caches[1]?.[0]?.estado === 'S'),
    explicacion: ([final]) =>
      `Las dos cachés acaban en estado ${final.estado.caches[0]?.[0]?.estado ?? 'I'} y ${final.estado.caches[1]?.[0]?.estado ?? 'I'}, porque varias copias de solo lectura pueden convivir sin romper el invariante SWMR.`,
  },
};

const alguienEscribe: EscenaCoherencia = {
  id: 'alguien-escribe',
  titulo: 'Alguien escribe en una línea compartida',
  invitacion:
    'Los dos núcleos comparten la línea 0. Mira qué mensaje sale por el bus cuando el núcleo 0 escribe y qué ocurre al leer después el núcleo 1.',
  configuracion: {
    protocolo: 'mesi',
    nucleos: 2,
    lineas: 1,
    rotulosPalabras: [['x', 'y']],
    guion: [leer(0), leer(1), escribir(0, 42), leer(1)],
  },
  horizonte: 4,
  fotogramas: [0, 2, 3, 4],
  prediccion: {
    pregunta: '¿Qué valor lee el núcleo 1 en el último paso después de que el núcleo 0 haya escrito 42?',
    opciones: [
      'Lee 42 tras recibir la línea actualizada',
      'Lee 0 porque ya tenía su copia vieja',
      'No puede leerla',
    ],
    segun: 'esta-historia',
    correcta: ([final]) => siSeCumple(final.estado.caches[1]?.[0]?.palabras[0] === 42),
    explicacion: ([final]) =>
      `La escritura del núcleo 0 invalidó la copia del núcleo 1 (${final.estado.cuentas.invalidaciones} invalidación), así que su siguiente lectura pidió la línea por el bus y recibió el valor ${final.estado.caches[1]?.[0]?.palabras[0] ?? 0}.`,
  },
};

const sinAvisarANadie: EscenaCoherencia = {
  id: 'sin-avisar-a-nadie',
  titulo: 'Sin avisar a nadie (el estado exclusivo)',
  invitacion:
    'El núcleo 0 lee una línea que nadie más tiene y enseguida escribe en ella. Compara los mensajes de bus entre MESI y MSI.',
  configuracion: {
    protocolo: 'mesi',
    nucleos: 2,
    lineas: 1,
    rotulosPalabras: [['dato', 'libre']],
    guion: [leer(0), escribir(0, 7)],
  },
  comparar: {
    rotulos: ['MESI (E → M sin bus)', 'MSI (S → M con GetM)'],
    configuracion: {
      protocolo: 'msi',
      nucleos: 2,
      lineas: 1,
      rotulosPalabras: [['dato', 'libre']],
      guion: [leer(0), escribir(0, 7)],
    },
  },
  horizonte: 2,
  fotogramas: [0, 1, 2],
  prediccion: {
    pregunta: '¿Qué protocolo envía menos mensajes por el bus cuando un solo núcleo lee y luego escribe?',
    opciones: ['MESI, gracias al paso silencioso de E a M', 'MSI', 'Envían exactamente los mismos mensajes'],
    segun: 'las-dos-historias',
    correcta: ([mesi, msi]) =>
      compararMenos(mesi.estado.cuentas.mensajesEnRed, msi.estado.cuentas.mensajesEnRed),
    explicacion: ([mesi, msi]) =>
      `MESI usa ${mesi.estado.cuentas.mensajesEnRed} mensajes (${mesi.estado.cuentas.transicionesSilenciosas} transición silenciosa de E a M) frente a ${msi.estado.cuentas.mensajesEnRed} en MSI, que tiene que emitir GetM aunque nadie más comparta la línea.`,
  },
};

const guionMismaLinea: readonly OperacionDeCoherencia[] = [
  inc(0, 0, 0),
  inc(1, 0, 1),
  inc(0, 0, 0),
  inc(1, 0, 1),
  inc(0, 0, 0),
  inc(1, 0, 1),
  inc(0, 0, 0),
  inc(1, 0, 1),
];

const guionLineasDistintas: readonly OperacionDeCoherencia[] = [
  inc(0, 0, 0),
  inc(1, 1, 0),
  inc(0, 0, 0),
  inc(1, 1, 0),
  inc(0, 0, 0),
  inc(1, 1, 0),
  inc(0, 0, 0),
  inc(1, 1, 0),
];

const dosContadoresUnaLinea: EscenaCoherencia = {
  id: 'dos-contadores-una-linea',
  titulo: 'Dos contadores en la misma línea',
  invitacion:
    'El núcleo 0 suma en contadorA y el núcleo 1 en contadorB. Ninguno toca la variable del otro, pero viven en la misma línea de 64 bytes.',
  configuracion: {
    protocolo: 'mesi',
    nucleos: 2,
    lineas: 1,
    rotulosPalabras: [['contadorA', 'contadorB']],
    guion: guionMismaLinea,
  },
  comparar: {
    rotulos: ['Misma línea (compartición falsa)', 'Líneas separadas (relleno de 64 B)'],
    configuracion: {
      protocolo: 'mesi',
      nucleos: 2,
      lineas: 2,
      rotulosPalabras: [
        ['contadorA', 'relleno'],
        ['contadorB', 'relleno'],
      ],
      guion: guionLineasDistintas,
    },
  },
  horizonte: 8,
  fotogramas: [0, 2, 4, 8],
  prediccion: {
    pregunta: '¿Qué versión provoca menos invalidaciones entre núcleos al sumar cuatro veces cada contador?',
    opciones: [
      'Los dos contadores en la misma línea',
      'Cada contador en su propia línea de 64 bytes',
      'Ninguna, porque no comparten variable',
    ],
    segun: 'las-dos-historias',
    correcta: ([juntas, separadas]) =>
      compararMenos(juntas.estado.cuentas.invalidaciones, separadas.estado.cuentas.invalidaciones),
    explicacion: ([juntas, separadas]) =>
      `En la misma línea la coherencia trabaja por bloques de 64 bytes y dispara ${juntas.estado.cuentas.invalidaciones} invalidaciones (${juntas.estado.cuentas.transferenciasDeLinea} transferencias); en líneas separadas hay ${separadas.estado.cuentas.invalidaciones} invalidaciones.`,
  },
};

const dosContadoresDosLineas: EscenaCoherencia = {
  id: 'dos-contadores-dos-lineas',
  titulo: 'Dos contadores en líneas distintas',
  invitacion:
    'Con 56 bytes de relleno entre contadorA y contadorB, cada núcleo conserva su línea en estado M tras el primer acceso.',
  configuracion: {
    protocolo: 'mesi',
    nucleos: 2,
    lineas: 2,
    rotulosPalabras: [
      ['contadorA', 'relleno'],
      ['contadorB', 'relleno'],
    ],
    guion: guionLineasDistintas,
  },
  horizonte: 8,
  fotogramas: [0, 2, 8],
  prediccion: {
    pregunta: '¿Cuántas invalidaciones se producen cuando cada contador ocupa su propia línea de 64 bytes?',
    opciones: ['Ninguna', 'Siete, una por cada cambio de turno', 'Dos'],
    segun: 'esta-historia',
    correcta: ([final]) => siSeCumple(final.estado.cuentas.invalidaciones === 0),
    explicacion: ([final]) =>
      `Se producen ${final.estado.cuentas.invalidaciones} invalidaciones porque las dos líneas tienen direcciones distintas y cada núcleo mantiene la suya en M desde el primer incremento.`,
  },
};

const falsoCompartirMesi: EscenaCoherencia = {
  id: 'falso-compartir-mesi',
  titulo: 'Compartición falsa en MESI',
  invitacion:
    'Seis incrementos alternos por núcleo sobre dos contadores contiguos frente a los mismos contadores separados por relleno.',
  configuracion: {
    protocolo: 'mesi',
    nucleos: 2,
    lineas: 1,
    rotulosPalabras: [['contadorA', 'contadorB']],
    guion: [...guionMismaLinea, inc(0, 0, 0), inc(1, 0, 1), inc(0, 0, 0), inc(1, 0, 1)],
  },
  comparar: {
    rotulos: ['Sin relleno (misma línea)', 'Con relleno (dos líneas)'],
    configuracion: {
      protocolo: 'mesi',
      nucleos: 2,
      lineas: 2,
      rotulosPalabras: [
        ['contadorA', 'relleno'],
        ['contadorB', 'relleno'],
      ],
      guion: [...guionLineasDistintas, inc(0, 0, 0), inc(1, 1, 0), inc(0, 0, 0), inc(1, 1, 0)],
    },
  },
  horizonte: 12,
  fotogramas: [0, 4, 8, 12],
  prediccion: {
    pregunta: '¿Qué disposición termina en menos ciclos con doce incrementos repartidos entre dos núcleos?',
    opciones: ['Sin relleno en la misma línea', 'Con relleno en dos líneas distintas', 'Tardan lo mismo'],
    segun: 'las-dos-historias',
    correcta: ([sinRelleno, conRelleno]) => compararMenos(sinRelleno.estado.ciclos, conRelleno.estado.ciclos),
    explicacion: ([sinRelleno, conRelleno]) =>
      `Sin relleno se acumulan ${sinRelleno.estado.cuentas.invalidaciones} invalidaciones y ${sinRelleno.estado.ciclos} ciclos; con relleno hay ${conRelleno.estado.cuentas.invalidaciones} invalidaciones y ${conRelleno.estado.ciclos} ciclos.`,
  },
};

const elQueTieneElDato: EscenaCoherencia = {
  id: 'el-que-tiene-el-dato',
  titulo: 'El que tiene el dato (MOESI)',
  invitacion:
    'El núcleo 0 modifica la línea 0 y luego la leen los núcleos 1 y 2. Compara cuántas escrituras llegan a la memoria con MOESI frente a MESI.',
  configuracion: {
    protocolo: 'moesi',
    nucleos: 3,
    lineas: 1,
    rotulosPalabras: [['dato', 'resto']],
    guion: [escribir(0, 99), leer(1), leer(2)],
  },
  comparar: {
    rotulos: ['MOESI (estado O)', 'MESI (vuelca a memoria)'],
    configuracion: {
      protocolo: 'mesi',
      nucleos: 3,
      lineas: 1,
      rotulosPalabras: [['dato', 'resto']],
      guion: [escribir(0, 99), leer(1), leer(2)],
    },
  },
  horizonte: 3,
  fotogramas: [0, 1, 2, 3],
  prediccion: {
    pregunta: '¿Qué protocolo evita escribir la línea sucia en la memoria cuando otros núcleos solo la leen?',
    opciones: [
      'MOESI, conservando la propiedad sucia en estado O',
      'MESI',
      'Los dos escriben una vez en memoria',
    ],
    segun: 'las-dos-historias',
    correcta: ([moesi, mesi]) =>
      compararMenos(moesi.estado.cuentas.escriturasEnMemoria, mesi.estado.cuentas.escriturasEnMemoria),
    explicacion: ([moesi, mesi]) =>
      `MOESI baja al núcleo 0 de M a O y sirve la línea caché a caché con ${moesi.estado.cuentas.escriturasEnMemoria} escrituras en memoria; MESI debe bajar a S y realiza ${mesi.estado.cuentas.escriturasEnMemoria} escritura en memoria.`,
  },
};

const guionMuchosNucleos: readonly OperacionDeCoherencia[] = [
  leer(0, 0, 0),
  leer(1, 0, 0),
  escribir(0, 5, 0, 0),
  leer(2, 1, 0),
  escribir(2, 9, 1, 0),
];

const muchosNucleos: EscenaCoherencia = {
  id: 'muchos-nucleos',
  titulo: 'Muchos núcleos (directorio frente a bus)',
  invitacion:
    'Cuatro núcleos trabajan en dos parejas independientes. Compara cuántas escuchas e interrupciones a cachés ajenas genera el directorio frente a un bus de difusión.',
  configuracion: {
    protocolo: 'directorio',
    nucleos: 4,
    lineas: 2,
    rotulosPalabras: [
      ['parejaA', 'libre'],
      ['parejaB', 'libre'],
    ],
    guion: guionMuchosNucleos,
  },
  comparar: {
    rotulos: ['Directorio (punto a punto)', 'Bus MESI (difusión)'],
    configuracion: {
      protocolo: 'mesi',
      nucleos: 4,
      lineas: 2,
      rotulosPalabras: [
        ['parejaA', 'libre'],
        ['parejaB', 'libre'],
      ],
      guion: guionMuchosNucleos,
    },
  },
  horizonte: 5,
  fotogramas: [0, 2, 3, 5],
  prediccion: {
    pregunta: '¿Qué organización molesta a menos cachés ajenas cuando cuatro núcleos trabajan por parejas?',
    opciones: [
      'El directorio, que solo avisa a los compartidores anotados',
      'El bus de difusión',
      'Generan el mismo número de escuchas',
    ],
    segun: 'las-dos-historias',
    correcta: ([dir, bus]) =>
      compararMenos(dir.estado.cuentas.escuchasDeBus, bus.estado.cuentas.escuchasDeBus),
    explicacion: ([dir, bus]) =>
      `El directorio apunta a los compartidores concretos y solo provoca ${dir.estado.cuentas.escuchasDeBus} consultas remotas; el bus difunde cada petición a los otros tres núcleos y suma ${bus.estado.cuentas.escuchasDeBus} escuchas.`,
  },
};

const libre: EscenaCoherencia = {
  id: 'libre',
  titulo: 'Libre',
  invitacion:
    'Cuatro núcleos y dos líneas bajo MESI: dispara lecturas, escrituras, incrementos o expulsiones desde cualquier núcleo y sigue cada transición.',
  configuracion: {
    protocolo: 'mesi',
    nucleos: 4,
    lineas: 2,
    rotulosPalabras: [
      ['contadorA', 'contadorB'],
      ['bandera', 'dato'],
    ],
    guion: [leer(0, 0, 0), escribir(0, 1, 0, 0), leer(1, 0, 0), inc(1, 0, 1)],
  },
  horizonte: 6,
  fotogramas: [0, 2, 4],
};

export const escenariosDeCoherencia: readonly [EscenaCoherencia, ...EscenaCoherencia[]] = [
  dosLectores,
  alguienEscribe,
  sinAvisarANadie,
  dosContadoresUnaLinea,
  dosContadoresDosLineas,
  falsoCompartirMesi,
  elQueTieneElDato,
  muchosNucleos,
  libre,
];
