import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'wgsl',
  nombre: 'WGSL',
  ingles: 'WebGPU Shading Language',
  variantes: ['WebGPU Shading Language'],
  necesidad:
    'Una página web la abre cualquiera, con la GPU que tenga, y su código no puede leer la memoria de los demás programas.',
  definicion:
    'Lenguaje del W3C para los kernels y los sombreadores de WebGPU, la biblioteca con la que una página usa la GPU. Se manda como texto, y el navegador lo comprueba y lo traduce a lo que entienda el controlador.',
  frontera:
    'No tiene punteros que se puedan calcular ni enteros de 64 bits. Si se lee fuera de un búfer, el kernel recibe un cero o algún otro dato del mismo búfer, y lo de los demás no se toca.',
  falsosAmigos: [
    {
      palabra: 'shader',
      idioma: 'en',
      aclaracion:
        'Un sombreador de cálculo no sombrea nada. Se llama así porque el camino para programar la GPU se abrió para dibujar.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'spir-v',
      vinculo: 'se-distingue-de',
      explicacion: 'Es binario y lo recibe un controlador. WGSL es texto y lo recibe un navegador.',
    },
    {
      termino: 'subgrupo',
      vinculo: 'presupone',
      explicacion: 'Se pueden usar si la GPU los tiene, y hay que pedirlos.',
    },
  ],
  citas: [{ recurso: '17-2026-w3c-wgsl-spec', lugar: '§1.1, §6.5.7 y §17.12' }],
});
