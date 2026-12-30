import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'decoracion-de-nombres',
  nombre: 'decoración de nombres',
  ingles: 'name mangling',
  variantes: ['nombre decorado', 'nombres decorados', 'mangling'],
  necesidad:
    'En C++ puede haber varias funciones `avanza`, en espacios de nombres distintos o con parámetros distintos. En la tabla de un objeto cada una necesita un nombre que no sea de otra.',
  definicion:
    'Escribir dentro del nombre de una función dónde está declarada y qué tipos recibe, siguiendo unas reglas fijas. `fisica::avanza(Particula &, float)` queda `_ZN6fisica6avanzaER9Particulaf`.',
  frontera:
    'Las reglas son de la ABI y no de la norma de C++, que no dice cómo se hace. El nombre no cuenta qué hay dentro de cada tipo, y el de una función corriente tampoco qué devuelve. Dos archivos que no estén de acuerdo en eso se enlazan sin protestar.',
  falsosAmigos: [
    {
      palabra: 'mangling',
      idioma: 'en',
      aclaracion:
        'En Python, `__saldo` escrito dentro de la clase `Cuenta` se convierte en `_Cuenta__saldo`. Se llama igual y sirve para que una subclase no lo pise sin querer.',
    },
    {
      palabra: 'decorador',
      idioma: 'es',
      aclaracion:
        'En Python es una función que envuelve a otra, y también es un patrón de diseño. No tienen que ver con los nombres.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Una función se llama en el objeto igual que en el código. Por eso no puede haber dos.' },
    cpp: {
      como: 'GCC y Clang siguen en Linux la ABI de Itanium. Con `extern "C"` no se decora.',
      codigo: 'void avanza(float);              // _Z6avanzaf\nextern "C" void frena(float);    // frena',
    },
    java: {
      noExiste:
        'El `.class` guarda el nombre y, en otro campo, un texto con los tipos, como `(FF)F`. No hace falta juntarlos.',
    },
    python: {
      noExiste: 'Una clase no puede tener dos métodos con el mismo nombre. El segundo tapa al primero.',
    },
    rust: {
      como: 'Decora todos los nombres, con el *crate* y unas letras que distinguen versiones. `#[unsafe(no_mangle)]` lo evita.',
    },
    cuda: { como: 'Como en C++. Los nombres de los núcleos también se decoran en el PTX.' },
  },
  vecinos: [
    {
      termino: 'simbolo',
      vinculo: 'presupone',
      explicacion: 'Lo que se decora es el nombre del símbolo. En tu código no cambia nada.',
    },
  ],
  citas: [
    { recurso: '06-2026-itanium-cxx-abi', lugar: '§5.1' },
    { recurso: '05-1993-stroustrup-hopl2-history-of-cpp-1979-1991', lugar: 'p. 20' },
  ],
});
