import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ipc',
  nombre: 'instrucciones por ciclo',
  ingles: 'instructions per cycle',
  variantes: ['IPC', 'instructions per cycle'],
  necesidad:
    'Desde que los procesadores terminan varias instrucciones en un ciclo, el [[cpi|CPI]] baja de 1 y cuesta leerlo. Es más cómodo contar cuántas salen por ciclo.',
  definicion:
    'Número de instrucciones que ha ejecutado un programa dividido entre los ciclos que ha durado. Es el inverso del CPI.',
  frontera:
    'Tiene un techo, que es el número de instrucciones que el núcleo puede poner en marcha en cada ciclo. Y sube también con trabajo inútil. Un bucle que espera dando vueltas puede tener un IPC altísimo.',
  falsosAmigos: [
    {
      palabra: 'IPC',
      idioma: 'en',
      aclaracion:
        'En sistemas operativos, las mismas siglas son *inter-process communication*, la comunicación entre procesos.',
    },
  ],
  lenguajes: null,
  vecinos: [{ termino: 'cpi', vinculo: 'se-distingue-de', explicacion: 'Se obtiene dándole la vuelta.' }],
  citas: [{ recurso: 'travisdowns-2019-speed-limits', lugar: '«Pipeline Width»' }],
});
