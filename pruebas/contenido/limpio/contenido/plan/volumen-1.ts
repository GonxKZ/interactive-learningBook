/**
 * Un libro pequeño y sin defectos para probar la lectura del contenido. Cada archivo es lo mínimo que
 * pide su tipo; ninguno importa nada en tiempo de ejecución, para que la carpeta pueda copiarse.
 * El volumen 2 tiene un capítulo sin escribir.
 */
import type { PlanDeCapitulo, PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';

const vacio = {
  dialogaCon: [],
  hitos: [],
  hiperaristas: [],
  seccionesOrigen: [],
  mitos: [],
  laboratorios: [],
  laminas: [],
  instrumentos: [],
  rayosx: [],
  lecturas: [],
  hilos: [],
} as const;

const memoria = {
  ...vacio,
  id: 'memoria',
  titulo: 'Dónde viven los datos',
  pregunta: '¿Qué es una dirección?',
  promesa: 'Sabrás qué guarda la memoria.',
  bloques: ['A'],
  temas: [{ id: 'bytes', compromiso: 'Qué es un byte y cómo se numera.' }],
  prerrequisitos: [],
  terminos: ['memoria'],
  fuentes: ['r-c23', 'r-cpp23'],
  laminas: ['lam-pila'],
  hitos: ['ms-1960-algol'],
} satisfies PlanDeCapitulo;

const ambito = {
  ...vacio,
  id: 'ambito',
  titulo: 'Ámbito y vida',
  pregunta: '¿Cuánto dura un nombre?',
  promesa: 'Sabrás distinguir el nombre de lo nombrado.',
  bloques: ['A', 'B'],
  temas: [{ id: 'ocultacion', compromiso: 'Qué pasa cuando un nombre tapa a otro.' }],
  prerrequisitos: ['memoria'],
  terminos: ['pila'],
  fuentes: ['r-c23', 'r-cpp23'],
  mitos: [6],
  laboratorios: ['lab01'],
  instrumentos: ['ins-texto'],
  rayosx: ['rx-nombre'],
} satisfies PlanDeCapitulo;

export default {
  numero: 1,
  nombre: 'Prueba',
  titulo: 'Un libro de prueba',
  resumen: 'Dos capítulos escritos.',
  carpetas: ['01_fundamentos_calculo_y_maquina'],
  capitulos: [memoria, ambito],
} satisfies PlanDeVolumen;
