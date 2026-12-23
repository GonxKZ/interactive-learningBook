import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'regla-como-si',
  nombre: 'regla «como si»',
  ingles: 'as-if rule',
  variantes: ['regla como si', 'como si', 'as-if rule', 'as-if'],
  necesidad:
    'Un compilador que hiciera cada línea al pie de la letra daría programas muy lentos. Si puede cambiarlos, hace falta saber qué es lo que no puede cambiar.',
  definicion:
    'Una implementación puede hacer con un programa lo que quiera mientras su comportamiento observable sea el que tendría en la máquina abstracta de la norma. En C lo observable son los accesos `volatile`, lo que queda escrito en los archivos y lo que se intercambia con quien usa el programa.',
  frontera:
    'El tiempo que tarda, la memoria que gasta y lo que se ve con un depurador no cuentan. Si el programa tiene comportamiento indefinido, la norma no dice cuál es su comportamiento observable y la regla no protege de nada.',
  falsosAmigos: [
    {
      palabra: 'optimización',
      idioma: 'es',
      aclaracion:
        'Mucha gente cree que optimizar es otra manera de ejecutar el programa, menos fiel. Para la norma, sin optimizar y optimizado son igual de correctos.',
    },
  ],
  lenguajes: {
    c: { como: 'No le pone nombre. Está en el apartado que describe la máquina abstracta.' },
    cpp: {
      como: 'La norma la nombra en una nota. Permite además quitar algunas copias de objetos aunque se note, porque el constructor deja de ejecutarse.',
    },
    java: {
      como: 'Dentro de un hilo tiene que parecer que las acciones van en el orden del programa. La máquina virtual puede cambiar todo lo demás mientras el programa corre.',
    },
    python: {
      como: 'CPython apenas cambia el programa. Precalcula algunas constantes y quita alguna rama que no se puede tomar.',
    },
    rust: { como: 'Con las mismas ideas que C, y el mismo LLVM por debajo en `rustc`.' },
    cuda: { como: 'La de C++, por separado para la CPU y para la GPU.' },
  },
  vecinos: [
    {
      termino: 'volatile',
      vinculo: 'presupone',
      explicacion: 'Sus accesos son lo único de la memoria que hay que hacer tal como está escrito.',
    },
    {
      termino: 'efecto-secundario',
      vinculo: 'presupone',
      explicacion: 'Una cuenta sin efectos cuyo resultado no se usa se puede dejar de hacer.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§5.1.2.4, párrs. 4 y 6' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§4.1.2, nota al pie del párr. 1' },
  ],
});
