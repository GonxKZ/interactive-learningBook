import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'prueba-de-tornasol',
  nombre: 'prueba de tornasol',
  ingles: 'litmus test',
  variantes: ['litmus test'],
  necesidad:
    'El texto de un modelo de memoria es largo y se presta a leerlo de dos maneras. Un programa de cuatro líneas con una pregunta concreta deja menos sitio para discutir.',
  definicion:
    'Programa de unos pocos hilos con uno, dos o tres accesos cada uno, y un resultado por el que se pregunta. El modelo lo permite o lo prohíbe.',
  frontera:
    'Ejecutarla en una máquina puede demostrar que un resultado está permitido, y no que está prohibido. Una colección de pruebas describe un modelo por ejemplos, así que siempre pueden quedar casos sin decidir.',
  falsosAmigos: [
    {
      palabra: 'litmus test',
      idioma: 'en',
      aclaracion:
        'En el inglés corriente es cualquier pregunta que por sí sola decide un asunto. El sentido viene del mismo papel de los químicos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'consistencia-de-memoria',
      vinculo: 'presupone',
      explicacion: 'Cada prueba le hace una pregunta a un modelo.',
    },
  ],
  citas: [
    { recurso: 'sewell-2010-x86tso', lugar: '§2 y §3.3' },
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§11.2.3, ejemplos 11-1 a 11-10' },
  ],
});
