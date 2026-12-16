/** Datos mínimos y correctos, a los que cada prueba les cambia lo que le interesa. */
import type { Diseccion } from '../../anatomia/diseccion.ts';
import type { Lamina } from '../../anatomia/lamina.ts';
import type { Pieza } from '../../anatomia/anatomia.ts';
import type { Ecuacion } from '../../explicaciones/ecuacion.ts';
import type { Secuencia } from '../../explicaciones/secuencia.ts';
import type { FichaDeLaboratorio } from '../../laboratorios/nucleo/motor.ts';
import type { Mito } from '../../mitos/mito.ts';
import type { Termino } from '../../ontologia/termino.ts';

export function termino(extra: Partial<Termino> = {}): Termino {
  return {
    id: 'pila',
    nombre: 'pila',
    ingles: 'stack',
    variantes: [],
    necesidad: 'Hace falta guardar datos de cada llamada.',
    definicion: 'Zona de memoria que crece y decrece con las llamadas.',
    frontera: 'No es el montículo.',
    falsosAmigos: [],
    lenguajes: null,
    vecinos: [],
    citas: [{ recurso: 'r-pila', lugar: '§3' }],
    ...extra,
  };
}

export function mito(extra: Partial<Mito> = {}): Mito {
  return {
    id: 6,
    creencia: 'Una variable es una caja.',
    porQueConvence: 'Porque así se enseña.',
    reto: {
      situacion: 'Un programa.',
      pregunta: '¿Qué imprime?',
      opciones: [
        { texto: 'Uno', razonamiento: 'Porque sí.', ocurriria: { clase: 'exito' } },
        {
          texto: 'Dos',
          razonamiento: 'Porque no.',
          ocurriria: { clase: 'no-compila', diagnostico: 'error' },
        },
      ],
    },
    contraejemplo: { ejemplo: 'ambito/colgante', paso: 'ejecutar' },
    queHaPasado: 'Pasó esto.',
    verdad: 'La verdad.',
    dondeSeRompe: 'Aquí.',
    citas: [{ recurso: 'r-mito', lugar: '§1' }],
    ...extra,
  };
}

export function pieza(id: string, extra: Partial<Pieza> = {}): Pieza {
  return {
    id,
    padre: null,
    nombre: id,
    categoria: 'ilustracion',
    queEs: `Qué es ${id}.`,
    porQue: `Por qué ${id}.`,
    ...extra,
  };
}

export function lamina(extra: Partial<Lamina> = {}): Lamina {
  return {
    id: 'lam-cpu',
    titulo: 'La CPU',
    pregunta: '¿Qué hay dentro?',
    omite: ['Los detalles eléctricos.'],
    fuentes: [{ recurso: 'r-cpu', lugar: 'cap. 1' }],
    piezas: [pieza('nucleo')],
    relaciones: [],
    recorridos: [],
    ...extra,
  };
}

export function diseccion(extra: Partial<Diseccion> = {}): Diseccion {
  return {
    id: 'dis-static',
    titulo: 'static',
    pregunta: '¿Qué hace static?',
    texto: 'static int x;',
    gramatica: 'declaración',
    tramos: {},
    seLee: 'Una variable estática.',
    fuentes: [{ recurso: 'r-c23', lugar: '§6.2.4' }],
    piezas: [pieza('especificador')],
    relaciones: [],
    recorridos: [],
    ...extra,
  };
}

export function ecuacion(extra: Partial<Ecuacion> = {}): Ecuacion {
  return {
    id: 'ec-amdahl',
    titulo: 'Ley de Amdahl',
    tex: 'S = 1/(1-p)',
    seLee: 'La aceleración.',
    simbolos: [
      {
        id: 'p',
        tex: 'p',
        nombre: 'fracción',
        seLee: 'pe',
        queEs: 'Lo que se paraleliza.',
        unidad: null,
        minimo: 0,
        maximo: 1,
        paso: 0.1,
        inicial: 0.5,
        escala: 'lineal',
      },
    ],
    resultado: { tex: 'S', nombre: 'aceleración', seLee: 'ese', unidad: null, queEs: 'Cuánto más rápido.' },
    calcular: (valores) => 1 / (1 - (valores['p'] ?? 0)),
    ejemplo: { valores: { p: 0.5 }, desarrollo: ['1/(1-0,5) = 2'] },
    limites: 'Supone un trabajo fijo.',
    cita: { recurso: 'r-amdahl', lugar: 'p. 483' },
    ...extra,
  };
}

export function secuencia(extra: Partial<Secuencia> = {}): Secuencia {
  return {
    id: 'sec-llamada',
    titulo: 'Una llamada',
    unidadDeTiempo: null,
    participantes: [
      { id: 'a', nombre: 'Quien llama', queEs: 'La función que llama.' },
      { id: 'b', nombre: 'Llamada', queEs: 'La función llamada.' },
    ],
    intercambios: [],
    actividades: [],
    citas: [],
    ...extra,
  };
}

export function ficha(extra: Partial<FichaDeLaboratorio> = {}): FichaDeLaboratorio {
  return {
    id: 'lab01',
    titulo: 'La caché',
    resumen: 'Una caché pequeña.',
    representa: ['Los aciertos y los fallos.'],
    omite: ['La coherencia.'],
    fuentes: [{ recurso: 'r-cache', lugar: 'cap. 2' }],
    ...extra,
  };
}
