import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'barrido-lineal',
  nombre: 'barrido lineal',
  ingles: 'linear scan',
  variantes: ['linear scan register allocation'],
  necesidad:
    'Colorear un grafo reparte bien los registros y tarda. Un compilador que trabaja mientras el programa espera no puede permitirse tanto.',
  definicion:
    'Una manera de repartir los [[registro|registros]] recorriendo el programa una sola vez. De cada valor se apunta desde qué línea hasta qué línea hace falta, y al llegar a cada comienzo se le da un registro libre o se manda alguno a la [[pila]].',
  frontera:
    'En su forma más sencilla, un valor ocupa su registro desde la primera línea hasta la última aunque en medio no lo use nadie. Las versiones posteriores tienen en cuenta esos huecos.',
  falsosAmigos: [
    {
      palabra: 'linear search',
      idioma: 'en',
      aclaracion:
        'Buscar algo mirando los elementos uno por uno. Solo tienen en común que recorren algo una vez.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'asignacion-de-registros',
      vinculo: 'parte-de',
      explicacion: 'Es una de las maneras de hacerla.',
    },
    {
      termino: 'grafo-de-interferencia',
      vinculo: 'alternativa-a',
      explicacion: 'No necesita construir ninguno.',
    },
    {
      termino: 'compilacion-jit',
      vinculo: 'presupone',
      explicacion: 'Se pensó para compiladores que trabajan mientras el programa se ejecuta.',
    },
  ],
  citas: [
    { recurso: '06-1999-poletto-sarkar-linear-scan-register-allocation', lugar: 'p. 895, 898 y 899' },
    { recurso: '06-2010-wimmer-franz-linear-scan-register-allocation-ssa', lugar: 'p. 1 y 2' },
  ],
});
