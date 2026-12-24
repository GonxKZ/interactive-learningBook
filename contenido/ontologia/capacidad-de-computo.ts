import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'capacidad-de-computo',
  nombre: 'capacidad de cómputo',
  ingles: 'compute capability',
  variantes: ['capacidad de cálculo', 'sm_89'],
  necesidad:
    'Cada generación de GPU sabe hacer cosas que las de antes no saben. Un programa y su compilador necesitan saber con cuáles pueden contar.',
  definicion:
    'Las dos cifras con las que NVIDIA dice qué sabe hacer una GPU suya, como 8.9. Son la versión de sus SM, y al compilar se escriben sin el punto, `sm_89`.',
  frontera:
    'Dos GPU con el mismo número pueden ser muy distintas de tamaño. El número dice qué instrucciones hay y cuánto cabe en un SM, y no cuántos SM lleva ni a qué velocidad van.',
  falsosAmigos: [
    {
      palabra: 'capacidad de cómputo',
      idioma: 'es',
      aclaracion:
        'Fuera de aquí se dice de la potencia de un ordenador, las cuentas que hace por segundo. Esto es un número de versión.',
    },
    {
      palabra: 'CUDA 13.4',
      idioma: 'en',
      aclaracion:
        'Es la versión de las herramientas con las que se compila. Va por su cuenta, y una misma versión sirve para muchas capacidades.',
    },
  ],
  lenguajes: null,
  vecinos: [{ termino: 'sm', vinculo: 'presupone', explicacion: 'Es la versión del SM.' }],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§1.3.1' },
    { recurso: '17-2016-nvidia-pascal-gp100-whitepaper', lugar: 'pág. 16, tabla 2' },
  ],
});
