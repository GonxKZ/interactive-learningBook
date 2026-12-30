import type { Lamina } from '#dominio/anatomia/lamina.ts';

const ritchie = (lugar: string) => ({
  recurso: '05-1993-ritchie-hopl2-development-of-c-language-pdf',
  lugar,
});
const richards = (lugar: string) => ({ recurso: '05-2023-richards-bcpl-cintsys-manual', lugar });

const lamina: Lamina = {
  id: 'lam-genealogia-cpl-bcpl-b-c',
  titulo: 'De CPL a C, con la máquina de cada uno',
  pregunta: '¿Qué puso y qué quitó cada máquina?',
  omite: [
    'Entre medias hubo versiones de BCPL y de B para otras máquinas, como la GE-635, y no están dibujadas.',
    'De Algol 68 llegaron la manera de componer tipos y la suma que se guarda, y de FORTRAN, el sitio en el que se escriben las declaraciones. Aquí solo se ve la línea principal.',
    'Las fechas son las de cada relato. De NB no queda ningún programa que se pueda fechar.',
    'La lista de direcciones es la del manual de B, que es de cuando ya corría en la PDP-11, y hace `automatic = external + 100`. Detrás de `va`, de `x` y de `c` lleva además un dato, que aquí no está.',
    'Para eso mismo, Thompson cuenta tres instrucciones y no las escribe. Las de aquí son las que harían falta pasando por un registro.',
  ],
  fuentes: [
    ritchie('pp. 2 a 9'),
    richards('pp. 13 y 14'),
    { recurso: '05-1972-thompson-users-reference-to-b', lugar: '§12.0' },
    { recurso: '05-1967-richards-bcpl-reference-manual-mac-m-352', lugar: 'p. 1' },
  ],
  piezas: [
    {
      id: 'cpl',
      padre: null,
      nombre: 'CPL',
      categoria: 'observacion',
      queEs:
        'Un lenguaje de la familia de ALGOL, hecho entre Cambridge y Londres, con muchos tipos y muchas formas de definir cosas.',
      porQue: 'Tenía que servir para todo.',
      sinElla: 'BCPL no tendría de dónde recortar.',
      cita: richards('p. 13'),
    },
    {
      id: 'bcpl',
      padre: null,
      nombre: 'BCPL',
      categoria: 'observacion',
      queEs: 'Lo que quedó de CPL al quitarle los tipos. Todo es una palabra.',
      porQue: 'Lo que más costaba compilar era eso.',
      termino: 'lenguaje-sin-tipos',
      cita: { recurso: '05-1967-richards-bcpl-reference-manual-mac-m-352', lugar: 'p. 1' },
    },
    {
      id: 'ocode',
      padre: 'bcpl',
      nombre: 'OCODE',
      categoria: 'implementacion',
      queEs:
        'Las órdenes de una máquina de pila que no existe. El compilador escribe esto y otro programa lo pasa a la máquina de verdad.',
      porQue: 'Para estrenar una máquina basta con rehacer ese otro programa.',
      sinElla: 'Habría que buscar por todo el compilador lo que depende de la máquina.',
      cita: richards('§8, p. 181'),
    },
    {
      id: 'pdp-7',
      padre: null,
      nombre: 'La PDP-7',
      categoria: 'observacion',
      queEs: 'La máquina en la que empezó UNIX. 8K palabras de 18 bits.',
      porQue: 'En ella empezó Thompson en 1968, sin ningún programa que le sirviera.',
      sinElla: 'B no habría tenido que ser tan pequeño.',
      cita: ritchie('p. 2'),
    },
    {
      id: 'autoincremento',
      padre: 'pdp-7',
      nombre: 'Las celdas de autoincremento',
      ingles: 'auto-increment cells',
      categoria: 'implementacion',
      queEs: 'Unas pocas celdas que se suman 1 solas cada vez que se usan para llegar a otra.',
      porQue: 'Sirven para recorrer la memoria sin gastar instrucciones en sumar.',
      sinElla: 'A Thompson quizá no se le habría ocurrido `++`.',
      cita: ritchie('p. 5'),
    },
    {
      id: 'b',
      padre: null,
      nombre: 'B',
      categoria: 'observacion',
      queEs: 'BCPL apretado hasta que cupo. Sigue sin tener tipos.',
      porQue: 'Thompson quería escribir programas de sistema en algo mejor que ensamblador.',
      cita: ritchie('pp. 2 a 5'),
    },
    {
      id: 'hilo',
      padre: 'b',
      nombre: 'La lista de direcciones',
      ingles: 'threaded code',
      categoria: 'implementacion',
      queEs:
        'Lo que genera el compilador de B en vez de instrucciones. Cada dirección es la de un trozo ya hecho, y `b12`, por ejemplo, es el que suma.',
      porQue:
        'El compilador no tiene que elegir instrucciones ni registros. A cambio, los programas van más despacio.',
      sinElla: 'El compilador de B habría sido más grande, y casi no cabía.',
      cita: { recurso: '05-1972-thompson-users-reference-to-b', lugar: '§12.0' },
    },
    {
      id: 'mas-mas',
      padre: 'b',
      nombre: '`++`',
      categoria: 'observacion',
      queEs: 'Suma 1 a una variable, y da el valor de antes o el de después.',
      porQue: 'Al compilarlo salía más corto que `x=x+1`.',
      cita: ritchie('p. 5'),
    },
    {
      id: 'pdp-11',
      padre: null,
      nombre: 'La PDP-11',
      categoria: 'observacion',
      queEs: 'Palabras de 16 bits, y una dirección para cada byte.',
      porQue: 'Con ella, una letra tiene su propia dirección y un número con coma no cabe en una palabra.',
      sinElla: 'La palabra de B habría seguido valiendo para todo.',
      cita: ritchie('pp. 5 y 6'),
    },
    {
      id: 'nb',
      padre: null,
      nombre: 'NB',
      ingles: 'new B',
      categoria: 'observacion',
      queEs: 'B con `int` y `char`. Duró tan poco que nadie lo describió entero.',
      porQue:
        'Los arrays seguían siendo una celda con una dirección dentro, y eso no se podía meter en una estructura.',
      cita: ritchie('pp. 6 y 7'),
    },
    {
      id: 'c',
      padre: null,
      nombre: 'C',
      categoria: 'observacion',
      queEs:
        'Tipos que se componen, arrays que no guardan ninguna dirección y declaraciones que se escriben como el uso.',
      porQue: 'Con él se reescribió el núcleo de UNIX en el verano de 1973.',
      cita: ritchie('pp. 7 a 9'),
    },
    {
      id: 'instrucciones',
      padre: 'c',
      nombre: 'Instrucciones de la PDP-11',
      categoria: 'implementacion',
      queEs: 'Lo que genera su compilador, en lugar de la lista.',
      porQue: 'Con la lista, los programas iban demasiado despacio para escribir el sistema operativo.',
      cita: ritchie('p. 6'),
    },
  ],
  relaciones: [
    {
      tipo: 'transforma',
      desde: 'cpl',
      hacia: 'bcpl',
      explicacion: 'Pierde los tipos y casi todas las formas de definir.',
    },
    { tipo: 'transforma', desde: 'bcpl', hacia: 'b', explicacion: 'Pierde lo que no cabía en 8K.' },
    { tipo: 'transforma', desde: 'b', hacia: 'nb', explicacion: 'Gana dos tipos.' },
    { tipo: 'transforma', desde: 'nb', hacia: 'c', explicacion: 'Gana una manera de componerlos.' },
    {
      tipo: 'controla',
      desde: 'pdp-7',
      hacia: 'b',
      explicacion: 'Con tan poca memoria, el compilador tiene que ir de una pasada.',
    },
    {
      tipo: 'controla',
      desde: 'pdp-11',
      hacia: 'nb',
      explicacion: 'Al contar en bytes, pide distinguir una letra de un número.',
    },
    {
      tipo: 'controla',
      desde: 'autoincremento',
      hacia: 'mas-mas',
      explicacion: 'Seguramente dio la idea.',
    },
    { tipo: 'traduce', desde: 'bcpl', hacia: 'ocode', explicacion: 'Su compilador lo pasa a estas órdenes.' },
    {
      tipo: 'transforma',
      desde: 'hilo',
      hacia: 'instrucciones',
      explicacion: 'El compilador nuevo escribe código de la máquina.',
    },
  ],
  recorridos: [
    {
      id: 'los-tipos',
      titulo: 'Se van los tipos y vuelven',
      pasos: [
        { pieza: 'cpl', texto: 'Tiene muchos, y reglas para casarlos.' },
        { pieza: 'bcpl', texto: 'Se quitan. El compilador se hace pequeño.' },
        { pieza: 'b', texto: 'Sigue sin ellos, en una máquina en la que todo es una palabra.' },
        { pieza: 'pdp-11', texto: 'Esta máquina cuenta en bytes, y la palabra ya no vale para todo.' },
        { pieza: 'nb', texto: 'Vuelven dos, `int` y `char`.' },
        { pieza: 'c', texto: 'Se pueden combinar sin límite.' },
      ],
    },
    {
      id: 'el-mas-mas',
      titulo: 'El camino de `++`',
      pasos: [
        { pieza: 'autoincremento', texto: 'Unas celdas que se suman 1 solas.' },
        { pieza: 'mas-mas', texto: 'Thompson inventa el operador, que se puede poner delante o detrás.' },
        {
          pieza: 'pdp-11',
          texto:
            'Llega después. Tiene direccionamientos parecidos, y por eso mucha gente cree que `++` viene de aquí.',
        },
        { pieza: 'c', texto: 'Lo hereda tal cual.' },
      ],
    },
  ],
};

export default lamina;
