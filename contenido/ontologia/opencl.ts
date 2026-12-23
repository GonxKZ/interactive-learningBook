import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'opencl',
  nombre: 'OpenCL',
  ingles: 'Open Computing Language',
  variantes: ['Open Computing Language'],
  necesidad:
    'En un ordenador puede haber procesadores de varias marcas, y con lo que da cada fabricante habría que escribir el mismo cálculo una vez para cada uno.',
  definicion:
    'Norma de Khronos para calcular en CPU, GPU y otros procesadores. Tiene una biblioteca de C con la que se eligen los procesadores y se les mandan órdenes, y un lenguaje parecido a C para los kernels, que se compilan cuando el programa ya está en marcha.',
  frontera:
    'La versión de la biblioteca y la del lenguaje van por separado. Un controlador puede decir que es OpenCL 3.0 y admitir solo kernels de la 1.2, porque la 3.0 dejó casi todo lo de la 2 como opcional.',
  falsosAmigos: [
    {
      palabra: 'OpenGL',
      idioma: 'en',
      aclaracion: 'También es de Khronos y se lleva una letra. Sirve para dibujar.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'spir-v',
      vinculo: 'se-distingue-de',
      explicacion:
        'Es un formato para kernels ya compilados a medias, y OpenCL puede recibirlo si el controlador quiere.',
    },
    {
      termino: 'compilacion-jit',
      vinculo: 'se-implementa-con',
      explicacion: 'El kernel viaja como texto y lo compila el controlador al arrancar.',
    },
  ],
  citas: [{ recurso: '17-2026-khronos-opencl-3-0-spec', lugar: 'págs. 10 y 62' }],
});
