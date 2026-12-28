import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'spir-v',
  nombre: 'SPIR-V',
  ingles: 'SPIR-V',
  variantes: [],
  necesidad:
    'Si cada controlador recibe el texto de los kernels, cada fabricante tiene que escribir su compilador entero, y un mismo texto puede valer en uno y fallar en otro.',
  definicion:
    'Formato binario de Khronos para kernels y sombreadores ya analizados y sin traducir todavía a una GPU concreta. Lo que el PTX es para NVIDIA, SPIR-V lo es para Vulkan y para algunos OpenCL. El controlador termina el trabajo.',
  frontera:
    'No lo ejecuta ninguna GPU tal cual. Tiene además dos maneras de escribirse que no se mezclan, una para OpenCL, con punteros, y otra para Vulkan, así que lo que se compila para OpenCL no vale para Vulkan.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'representacion-intermedia',
      vinculo: 'es-un',
      explicacion: 'Está escrita en una norma, para que la hagan unos y la lean otros.',
    },
  ],
  citas: [{ recurso: '17-2025-khronos-spirv-unified-spec', lugar: 'págs. 12 y 55 del PDF' }],
});
