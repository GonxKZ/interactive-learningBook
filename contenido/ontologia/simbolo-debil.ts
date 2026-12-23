import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'simbolo-debil',
  nombre: 'símbolo débil',
  ingles: 'weak symbol',
  variantes: ['símbolos débiles', 'definición débil', 'referencia débil'],
  necesidad:
    'A veces se quiere dar una función por si nadie trae otra, o usar una solo si existe. Con los nombres corrientes, lo primero sería una definición repetida, y lo segundo, un nombre sin definir.',
  definicion:
    'Un [[simbolo|símbolo]] marcado para que no obligue a nadie. Si es una definición, cede ante otra corriente con el mismo nombre. Si es un uso sin definición, el enlazador no protesta y su dirección vale 0.',
  frontera:
    'No hace que el enlazador salga a buscar otra definición a una [[biblioteca-estatica|biblioteca estática]]. Y solo cuenta al enlazar. Entre bibliotecas compartidas gana la primera que se encuentre, sea débil o no.',
  falsosAmigos: [
    {
      palabra: 'puntero débil',
      idioma: 'es',
      aclaracion: 'El de C++ o el de Rust apunta a un objeto sin alargarle la vida. No tiene nada que ver.',
    },
  ],
  lenguajes: {
    c: { como: 'No está en la norma. En GCC y en Clang es el atributo `weak`.' },
    cpp: {
      como: 'Además del atributo, los compiladores ponen débiles las funciones `inline` y las de plantilla, para que puedan repetirse.',
    },
    java: { noExiste: 'No hay enlazado con símbolos.' },
    python: { noExiste: 'Se comprueba con `hasattr` o capturando `ImportError`.' },
    rust: { noExiste: 'No se puede pedir en la versión estable del lenguaje.' },
    cuda: { como: 'En el código de la GPU se escribe `__weak__` delante de la función.' },
  },
  vecinos: [
    {
      termino: 'resolucion-de-simbolos',
      vinculo: 'parte-de',
      explicacion: 'Es una de las cosas que se miran para elegir entre dos definiciones.',
    },
  ],
  citas: [
    { recurso: '06-2007-taylor-linkers-complete-20-parts', lugar: 'parte 5' },
    { recurso: '06-2021-maskray-symbol-processing', lugar: '«Archive processing»' },
    { recurso: '03-especificacion-2011-drepper-dsohowto', lugar: '§1.5.2' },
  ],
});
