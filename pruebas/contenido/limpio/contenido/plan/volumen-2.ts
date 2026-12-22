import type { PlanDeCapitulo, PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';

const sinEscribir = {
  id: 'sin-escribir',
  titulo: 'Hilos',
  pregunta: '¿Qué es un hilo?',
  promesa: 'Sabrás qué comparte un hilo.',
  bloques: ['C'],
  temas: [{ id: 'hilos', compromiso: 'Qué es un hilo.' }],
  prerrequisitos: ['ambito'],
  dialogaCon: [],
  hitos: [],
  hiperaristas: [],
  seccionesOrigen: [],
  terminos: ['hilo'],
  mitos: [],
  laboratorios: [],
  laminas: [],
  instrumentos: [],
  rayosx: [],
  fuentes: ['r-c23', 'r-cpp23'],
  lecturas: [],
  hilos: [],
} satisfies PlanDeCapitulo;

export default {
  numero: 2,
  nombre: 'Prueba',
  titulo: 'Un volumen por escribir',
  resumen: 'Un capítulo que aún no tiene texto.',
  carpetas: ['01_fundamentos_calculo_y_maquina'],
  capitulos: [sinEscribir],
} satisfies PlanDeVolumen;
