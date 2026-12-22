import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cpi',
  nombre: 'ciclos por instrucción',
  ingles: 'cycles per instruction',
  variantes: ['CPI', 'cycles per instruction'],
  necesidad:
    'Dos programas con las mismas instrucciones pueden tardar tiempos muy distintos en el mismo procesador. Hacía falta una medida de cuánto cuesta cada una por término medio.',
  definicion:
    'Número de ciclos que ha durado un programa dividido entre el número de instrucciones que ha ejecutado. Es una media, y vale para ese programa en ese procesador.',
  frontera:
    'Un CPI bajo no quiere decir un programa rápido. Quien ejecuta el doble de instrucciones baratas puede tener la mitad de CPI y tardar lo mismo. Para comparar hace falta el tiempo.',
  falsosAmigos: [
    {
      palabra: 'latencia de una instrucción',
      idioma: 'es',
      aclaracion:
        'Es lo que tarda una suelta. En un cauce de cinco etapas, la latencia es de cinco ciclos y el CPI puede ser 1.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ipc',
      vinculo: 'se-distingue-de',
      explicacion: 'Es su inverso. Un CPI de 0,25 y un IPC de 4 dicen lo mismo.',
    },
  ],
  citas: [{ recurso: 'dive-into-systems-2020-c5-pipelining', lugar: '§5.7' }],
});
