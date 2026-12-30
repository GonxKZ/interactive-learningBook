import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'copia-asincrona',
  nombre: 'copia asíncrona',
  ingles: 'asynchronous copy',
  variantes: ['LDGSTS', 'cp.async', 'memcpy_async'],
  necesidad:
    'Para llevar un dato de la memoria global a la compartida, un hilo lo carga en un registro y luego lo escribe. El registro queda ocupado todo el rato que el dato está de camino.',
  definicion:
    'Instrucción que copia de la memoria global a la compartida sin pasar por los registros. El hilo la lanza, sigue con otra cosa y más tarde espera a que haya acabado.',
  frontera:
    'Solo va en ese sentido y mueve 4, 8 o 16 bytes por hilo. Existe desde Ampere. Que haya acabado la copia de un hilo no dice nada de las de los demás.',
  falsosAmigos: [
    {
      palabra: 'asíncrona',
      idioma: 'es',
      aclaracion:
        'La GPU entera ya es asíncrona para la CPU, que lanza un kernel y no lo espera. Aquí el que no espera es un hilo del kernel.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'memoria-compartida-de-bloque', vinculo: 'presupone', explicacion: 'Es siempre el destino.' },
    {
      termino: 'barrera-de-bloque',
      vinculo: 'se-distingue-de',
      explicacion:
        'Esperar a la copia propia no basta para leer lo que ha traído otro hilo. Hace falta también la barrera.',
    },
    {
      termino: 'tma',
      vinculo: 'se-distingue-de',
      explicacion: 'La TMA copia una tesela entera con una sola orden.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§4.13.1' },
    { recurso: '17-2026-nvidia-ptx-isa-9-5', lugar: '§9.7.10.28.3.1' },
    { recurso: '17-2020-nvidia-ampere-a100-whitepaper', lugar: 'pág. 17' },
  ],
});
