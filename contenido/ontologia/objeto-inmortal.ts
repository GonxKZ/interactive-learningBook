import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'objeto-inmortal',
  nombre: 'objeto inmortal',
  ingles: 'immortal object',
  variantes: ['objetos inmortales'],
  necesidad:
    'Hay objetos que usa todo el programa y que nunca se van a destruir, como `None`. Contar sus referencias no sirve para nada y obliga a escribir en ellos cada vez que alguien los nombra, con lo que se copian páginas compartidas y los núcleos se quitan la misma línea de caché.',
  definicion:
    'En CPython, objeto cuyo contador de referencias no se cambia. Se le reconoce porque el contador tiene un valor enorme, y no se libera mientras el intérprete está en marcha.',
  frontera:
    'No es lo mismo que inmutable. El número 257 no puede cambiar de valor y se destruye cuando nadie lo usa. Tampoco es una propiedad del lenguaje. La referencia de Python no la nombra, y qué objetos lo son cambia de una versión de CPython a otra.',
  falsosAmigos: [
    {
      palabra: 'static',
      idioma: 'en',
      aclaracion:
        'En C, un objeto con duración estática también existe todo el programa. Ahí lo decide quien escribe la declaración, y no hay ningún contador.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'No hay contador que dejar quieto. Lo más parecido es una variable `static`, que existe hasta que acaba el programa.',
    },
    cpp: {
      noExiste:
        'Un `std::shared_ptr` cuenta siempre. Para algo que no se destruye se usa un objeto `static` y se pasa por referencia.',
    },
    java: {
      noExiste:
        'La JVM no cuenta referencias. Un objeto apuntado desde un campo `static` se queda mientras su clase siga cargada.',
    },
    python: {
      como: 'En CPython lo son, desde la versión 3.12, `None`, `True`, `False`, los enteros pequeños (de −5 a 256 en la 3.14) y las clases propias del intérprete.',
      codigo: 'import sys\nsys._is_immortal(None)   # True\nsys._is_immortal(257)    # False',
    },
    rust: {
      noExiste:
        "`Rc` y `Arc` cuentan siempre. Una referencia `&'static T` lleva a algo que dura todo el programa, sin contador.",
    },
    cuda: { noExiste: 'En el código de la GPU no hay conteo de referencias.' },
  },
  vecinos: [
    {
      termino: 'conteo-de-referencias',
      vinculo: 'presupone',
      explicacion: 'Es la excepción, el objeto que se queda fuera de la cuenta.',
    },
    {
      termino: 'objeto',
      vinculo: 'es-un',
      explicacion:
        'Es un objeto como los demás, con su cabecera y su tipo. Solo cambia lo que hay en el contador.',
    },
  ],
  citas: [
    { recurso: '09-2022-pep-0683-immortal-objects', lugar: '«Abstract» y «Implementation Summary»' },
    { recurso: '09-2026-python-glossary', lugar: '«immortal»' },
    { recurso: '09-2026-cpython-include-refcount', lugar: 'comentario sobre `_Py_IMMORTAL_INITIAL_REFCNT`' },
  ],
});
