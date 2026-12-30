import type { Lamina } from '#dominio/anatomia/lamina.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });
const abi = (lugar: string) => ({ recurso: 'system-v-2025-amd64-psabi', lugar });

const lamina: Lamina = {
  id: 'lam-tipo-como-contrato',
  titulo: 'Lo que decide el tipo en `int edad = 25;`',
  pregunta: '¿Qué sabe el compilador de `edad` antes de ejecutar nada, y para qué lo usa?',
  omite: [
    'Cómo se busca un nombre entre clases, espacios de nombres y funciones que se llaman igual. Aquí solo se tapa una `edad` con otra.',
    'La optimización. Un compilador que optimiza puede tener `edad` solo en un registro, o quitarla.',
    'Los tipos que hace uno mismo con `struct`, `class` o `enum`, y las direcciones.',
    'Los demás sistemas. Los tamaños y los registros son los de Linux en x86-64, y en otro sitio pueden cambiar.',
  ],
  fuentes: [
    cpp23('§6.8 y §7.6.5'),
    abi('§3.1.2, figura 3.1, y §3.2.3'),
    { recurso: '05-1993-ritchie-hopl2-development-of-c-language-pdf', lugar: 'p. 4, 6, 10 y 12' },
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§6.8.5' },
    { recurso: '07-spec-2026-gcc-cxx-status', lugar: '«P2795R5»' },
    { recurso: '07-spec-2026-clang-cxx-status', lugar: '«P2795R5»' },
    { recurso: 'agner-fog-2025-instruction-tables', lugar: '«Zen 4», p. 127' },
    { recurso: '09-2026-python-capi-structures', lugar: '«PyObject»' },
  ],
  piezas: [
    {
      id: 'declaracion',
      padre: null,
      nombre: 'La declaración',
      ingles: 'declaration',
      categoria: 'norma',
      queEs: 'La línea `int edad = 25;`. Presenta un nombre, dice de qué tipo es y le da un valor.',
      porQue:
        'Es donde el tipo se une al nombre. Desde aquí, todo lo que se haga con `edad` se compara con lo que pone.',
      sinElla: 'El nombre `edad` no querría decir nada y el programa no compilaría.',
      termino: 'declaracion',
      capitulo: 'declaradores',
      cita: cpp23('§6.2, párr. 1'),
    },
    {
      id: 'tipo',
      padre: 'declaracion',
      nombre: 'El tipo',
      ingles: 'type',
      categoria: 'norma',
      queEs: '`int`. Está escrito una vez y vale para `edad` hasta que deje de existir.',
      porQue: 'Con él, el compilador elige las instrucciones, reserva el sitio y rechaza lo que no encaja.',
      sinElla:
        'Con `auto` se puede no escribir, y entonces lo pone el compilador al ver el 25. Lo que no puede es faltar.',
      termino: 'tipo',
      capitulo: 'que-es-un-tipo',
      cita: cpp23('§6.8.2'),
    },
    {
      id: 'nombre',
      padre: 'declaracion',
      nombre: 'El nombre',
      ingles: 'identifier',
      categoria: 'norma',
      queEs: '`edad`. Con esa palabra la llama el resto del programa.',
      porQue: 'Sirve a quien escribe y al compilador. En el programa compilado ya no está.',
      sinElla: 'Habría que pedir el 25 por su dirección, como se hace en ensamblador.',
      termino: 'identificador',
      capitulo: 'ambito-y-vida',
    },
    {
      id: 'valor',
      padre: 'declaracion',
      nombre: 'El valor',
      ingles: 'value',
      categoria: 'norma',
      queEs: 'El 25. También tiene tipo, y es `int` porque un número entero escrito sin más lo es si cabe.',
      porQue: 'Es lo único de la línea que puede cambiar mientras el programa corre.',
      sinElla: 'En la memoria quedaría lo que hubiera antes, y no se sabe qué saldría al leerlo.',
      termino: 'valor',
      cita: cpp23('§5.13.2, tabla 8'),
    },
    {
      id: 'contrato',
      padre: null,
      nombre: 'Lo que dice `int`',
      categoria: 'norma',
      queEs:
        'Las tres cosas que quedan fijadas al escribir `int`, sus valores, sus operaciones y su representación.',
      porQue: 'Es lo que el compilador consulta en cada línea en la que sale `edad`.',
      sinElla: 'Cada `+` podría ser una suma de enteros, de números con decimales o de direcciones.',
      termino: 'tipo-fundamental',
    },
    {
      id: 'valores',
      padre: 'contrato',
      nombre: 'Los valores',
      categoria: 'implementacion',
      queEs: 'Los enteros que se pueden guardar en 32 bits.',
      porQue: 'Con un número finito de bits caben un número finito de valores, y hay que decir cuáles.',
      sinElla: 'No se sabría si un 40 000 cabe, ni qué número son cuatro bytes `ff`.',
      cifras: [
        {
          nombre: 'El menor y el mayor',
          valor: '−2 147 483 648 y 2 147 483 647',
          categoria: 'implementacion',
          matiz: 'con `int` de 32 bits',
          cita: cpp23('§6.8.2, párr. 1'),
        },
        {
          nombre: 'Lo que exige la norma',
          valor: '16 bits como poco',
          categoria: 'norma',
          cita: cpp23('§6.8.2, tabla 14'),
        },
      ],
      capitulo: 'enteros',
    },
    {
      id: 'operaciones',
      padre: 'contrato',
      nombre: 'Las operaciones',
      categoria: 'norma',
      queEs:
        'Lo que se puede hacer con un `int`. Se suma, se compara, se divide sin decimales y tiene resto.',
      porQue: 'El mismo signo hace cuentas distintas según el tipo. `25 / 2` da 12 y `25 / 2.0` da 12,5.',
      sinElla: 'El compilador no sabría cuál de las divisiones del procesador poner.',
      capitulo: 'operadores',
      cita: cpp23('§7.6.5, párr. 2 y 4'),
    },
    {
      id: 'representacion',
      padre: 'contrato',
      nombre: 'La representación',
      ingles: 'object representation',
      categoria: 'abi',
      queEs: 'Cuatro bytes, con el que menos vale delante. El 25 es `19 00 00 00`.',
      porQue: 'Dos programas compilados por separado solo se entienden si guardan un `int` igual.',
      sinElla: 'No se sabría cuánto sitio reservar ni qué bytes leer.',
      cabida: [{ cuantos: 4, de: 'bytes' }],
      termino: 'representacion-de-objeto',
      capitulo: 'objetos-y-valores',
      cita: abi('§3.1.2, figura 3.1'),
    },
    {
      id: 'objeto',
      padre: null,
      nombre: 'El objeto',
      ingles: 'object',
      categoria: 'implementacion',
      queEs: 'Los 4 bytes de la memoria donde está el 25 mientras el programa corre.',
      porQue: 'Es lo que hace el programa con la declaración. No lleva apuntado que sea un `int`.',
      sinElla: 'El 25 no tendría dónde quedarse entre una línea y la siguiente.',
      termino: 'objeto',
    },
    {
      id: 'funcion',
      padre: null,
      nombre: '`double mitad(int)`',
      ingles: 'function type',
      categoria: 'norma',
      queEs: 'Una función también tiene tipo. El de esta dice que recibe un `int` y devuelve un `double`.',
      porQue:
        'Con eso basta para comprobar una llamada sin ver el cuerpo de la función, que puede estar en otro archivo.',
      sinElla: 'El compilador no sabría en qué registro poner el número ni de cuál recoger el resultado.',
      termino: 'funcion',
      capitulo: 'funciones',
      cita: cpp23('§9.3.4.6'),
    },
    {
      id: 'entra',
      padre: 'funcion',
      nombre: 'Lo que entra',
      ingles: 'parameter',
      categoria: 'abi',
      queEs: 'Un `int`, que llega en el registro `edi`.',
      porQue: 'Si se le da otra cosa, el compilador busca una conversión, y si no la hay se niega.',
      sinElla:
        'Con `double mitad();`, como se escribía antes en C, valdría cualquier cosa entre los paréntesis.',
      cita: abi('§3.2.3, «Passing», regla 2'),
    },
    {
      id: 'sale',
      padre: 'funcion',
      nombre: 'Lo que sale',
      ingles: 'return type',
      categoria: 'abi',
      queEs: 'Un `double`, que vuelve en el registro `xmm0`.',
      porQue: '`mitad(edad)` es una expresión de tipo `double`, y se puede usar donde valga un `double`.',
      sinElla: 'Hasta tener el número no se sabría si `mitad(edad) % 2` está bien o mal.',
      cita: abi('§3.2.3, «Returning of Values», regla 4'),
    },
    {
      id: 'rechazo',
      padre: null,
      nombre: 'Lo que no pasa',
      ingles: 'type error',
      categoria: 'norma',
      queEs: '`edad = "veinticinco";` no compila, porque no hay manera de convertir un texto en un `int`.',
      porQue: 'Comparar lo que se da con lo que el tipo admite es lo que hace el compilador en cada línea.',
      sinElla: 'En `edad` quedaría un trozo de una dirección, y el fallo saldría lejos de esa línea.',
      capitulo: 'conversiones',
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'tipo',
      hacia: 'nombre',
      explicacion: 'Dice qué se puede esperar de `edad` en todo su ámbito.',
    },
    {
      tipo: 'alimenta',
      desde: 'valor',
      hacia: 'objeto',
      explicacion: 'El 25 se escribe en los 4 bytes al crear la variable.',
    },
    {
      tipo: 'apunta',
      desde: 'nombre',
      hacia: 'objeto',
      explicacion: 'Mientras existan, decir `edad` es hablar de esos 4 bytes.',
    },
    {
      tipo: 'describe',
      desde: 'contrato',
      hacia: 'tipo',
      explicacion: 'Escribir `int` es aceptar estas tres cosas de una vez.',
    },
    {
      tipo: 'controla',
      desde: 'representacion',
      hacia: 'objeto',
      explicacion: 'Fija cuántos bytes tiene y qué significa cada uno.',
    },
    {
      tipo: 'controla',
      desde: 'valores',
      hacia: 'valor',
      explicacion: 'Solo cabe un número de los que hay en la lista.',
    },
    {
      tipo: 'protege',
      desde: 'operaciones',
      hacia: 'objeto',
      explicacion: 'Con `edad` solo se puede hacer lo que un `int` admite.',
    },
    {
      tipo: 'invalida',
      desde: 'tipo',
      hacia: 'rechazo',
      explicacion: 'Un texto no está entre los valores de `int` ni se convierte en uno.',
    },
    {
      tipo: 'alimenta',
      desde: 'entra',
      hacia: 'sale',
      explicacion: 'La función recibe un `int` y de él saca un `double`.',
    },
    {
      tipo: 'alimenta',
      desde: 'objeto',
      hacia: 'entra',
      explicacion: 'En `mitad(edad)` se copia el 25 al registro `edi`.',
    },
  ],
  recorridos: [
    {
      id: 'una-variable',
      titulo: 'De la línea a los bytes',
      pasos: [
        {
          pieza: 'tipo',
          texto:
            'El compilador lee `int` y ya sabe las tres cosas del atril: qué números caben, qué cuentas se pueden hacer con ellos y cuántos bytes hacen falta.',
        },
        {
          pieza: 'nombre',
          texto:
            'Lee `edad` y la apunta junto a su tipo. Cuando vuelva a encontrarse esa palabra, aunque sea cien líneas más abajo, sabrá que es un `int`.',
        },
        {
          pieza: 'valor',
          texto: 'El 25 también es un `int`, y entra en el molde sin que haya que convertir nada.',
        },
        {
          pieza: 'representacion',
          texto: 'Como un `int` son cuatro bytes, le busca sitio para cuatro. De momento están vacíos.',
        },
        {
          pieza: 'objeto',
          texto:
            'Hasta aquí no se había ejecutado nada. Al ponerse en marcha el programa, una instrucción escribe el 25. `DWORD` son cuatro bytes, y también eso ha salido del tipo.',
        },
      ],
    },
    {
      id: 'otro-tipo',
      titulo: 'El mismo 25, con otro tipo delante',
      pasos: [
        {
          pieza: 'representacion',
          texto:
            'Con `short` bastan dos bytes. El 25 sigue siendo un `19`, y detrás le queda un cero en vez de tres.',
        },
        {
          pieza: 'valores',
          texto:
            'El mayor que cabe es el 32 767. Si después le das un 40 000, Clang avisa de que no entra, y en la memoria queda −25 536.',
        },
        {
          pieza: 'objeto',
          texto:
            'Un `char` es un solo byte, y está pensado para letras. Por eso `println` escribe el carácter que lleva el número 25 en la tabla, y ese no tiene dibujo.',
        },
        {
          pieza: 'tipo',
          texto:
            '`double` tiene otra forma. El 25 pasa a ser un 25.0 y ocupa ocho bytes, y el `19` ya no está en ninguno.',
        },
        {
          pieza: 'valores',
          texto:
            'A cambio caben los decimales. Un 25,5 entra tal cual, y de los ocho bytes solo ha cambiado uno.',
        },
      ],
    },
    {
      id: 'con-auto',
      titulo: 'Dejar que lo escriba el compilador',
      pasos: [
        {
          pieza: 'tipo',
          texto:
            '`auto` no dice ningún tipo, y el molde no tiene hueco todavía. El compilador tiene que mirar lo que hay a la derecha.',
        },
        {
          pieza: 'valor',
          texto:
            'Hay un 25, que es un `int`, y el molde se queda con su forma. A partir de ahora es como si lo hubieras escrito tú.',
        },
        { pieza: 'tipo', texto: 'Con un 70,5 a la derecha habría puesto `double`.' },
        {
          pieza: 'objeto',
          texto:
            'Lo que pone ya no cambia. Si más tarde le das un 30,9, `edad` se queda con 30, porque sigue siendo un `int`.',
        },
        {
          pieza: 'declaracion',
          texto:
            'Sin nada a la derecha no tiene de dónde sacarlo. No espera a ver qué guardas en la línea siguiente, y el programa no compila.',
        },
      ],
    },
    {
      id: 'otra-edad',
      titulo: 'Otra `edad`, dentro de unas llaves',
      pasos: [
        {
          pieza: 'declaracion',
          texto:
            'Una llave abre un sitio nuevo, y en él se puede declarar otra `edad`. Esta es un texto. La de fuera sigue donde estaba.',
        },
        {
          pieza: 'nombre',
          texto:
            'Hasta que la llave se cierre, `edad` es la de dentro. A la otra la tapa, y desde aquí no hay manera de nombrarla.',
        },
        {
          pieza: 'objeto',
          texto: 'Al cerrarla, la de dentro desaparece, y `edad` vuelve a ser la de antes, con su 25.',
        },
        {
          pieza: 'rechazo',
          texto: 'En el mismo sitio no puede haber dos, y da igual que las dos digan `int`.',
        },
      ],
    },
    {
      id: 'sin-valor',
      titulo: 'Declararla y no darle valor',
      pasos: [
        {
          pieza: 'objeto',
          texto:
            'Una función ha guardado un 1234 en una variable suya, `nota`. Al terminar, esos cuatro bytes quedan libres, pero nadie los borra.',
        },
        {
          pieza: 'declaracion',
          texto:
            'La siguiente función declara `edad` sin darle nada, y le tocan los mismos cuatro. La línea reserva el sitio y no escribe en él.',
        },
        {
          pieza: 'valor',
          texto:
            'Si la lees así, sale el 1234 que había dejado la otra. Con otras opciones del compilador puede salir cualquier cosa.',
        },
        {
          pieza: 'rechazo',
          texto:
            'La línea está bien escrita y compila. Con `-Wall`, tanto GCC como Clang avisan de que estás usando algo a lo que no has dado valor.',
        },
      ],
    },
    {
      id: 'en-otro-archivo',
      titulo: 'Una `edad` que está en otro archivo',
      pasos: [
        {
          pieza: 'declaracion',
          texto:
            '`extern` quiere decir que la variable está en otro archivo. Aquí no se reserva ni un byte, y el compilador apunta de todos modos que es un `int`.',
        },
        {
          pieza: 'tipo',
          texto:
            'Con eso le basta para compilar `edad / 2`. No sabe cuánto vale ni dónde está, pero sí que es una división de enteros y que dará un entero.',
        },
        {
          pieza: 'objeto',
          texto:
            'Después, el enlazador junta los dos archivos y encuentra en el otro los cuatro bytes, con su 25.',
        },
        {
          pieza: 'rechazo',
          texto:
            'Si no está en ninguno, este archivo compila igual, y es el enlazador quien dice que no la encuentra.',
        },
      ],
    },
    {
      id: 'una-errata',
      titulo: 'Escribir `edda` donde iba `edad`',
      pasos: [
        {
          pieza: 'nombre',
          texto:
            'En C++ nadie ha declarado `edda`, y el programa no compila. GCC busca entre los nombres que conoce y te propone el que más se le parece.',
        },
        {
          pieza: 'declaracion',
          texto: 'En Python no se declara nada, así que `edda = 30` crea otra variable.',
        },
        {
          pieza: 'objeto',
          texto:
            'Y `edad` sigue con su 25. No ha habido ningún error, y te enteras cuando el 30 no sale donde lo esperabas.',
        },
      ],
    },
    {
      id: 'en-python',
      titulo: 'La misma `edad`, en Python',
      pasos: [
        {
          pieza: 'objeto',
          texto:
            'Python crea un objeto que lleva encima su propio tipo, y por eso ocupa 28 bytes. El nombre solo apunta a él.',
        },
        {
          pieza: 'nombre',
          texto:
            'En la línea siguiente le das un texto, y el nombre se va con él. Nadie protesta, porque `edad` nunca dijo qué iba a guardar.',
        },
        {
          pieza: 'rechazo',
          texto:
            'El error llega con el programa en marcha, cuando intenta dividir un texto entre 2. Si no pasa por esa línea, no llega nunca.',
        },
      ],
    },
    {
      id: 'lo-que-trae',
      titulo: 'El tipo que trae cada cosa escrita',
      pasos: [
        { pieza: 'valor', texto: 'Un 25 a secas es un `int`, y son cuatro bytes.' },
        {
          pieza: 'valor',
          texto:
            'Con `.0` detrás vale lo mismo y es un `double`. Ocupa ocho, y no se parecen en nada a los de antes.',
        },
        {
          pieza: 'valor',
          texto:
            'Entre comillas simples va un solo carácter, y lo que se guarda es su número en la tabla. El del `2` es el 50, que en hexadecimal se escribe `32`.',
        },
        {
          pieza: 'valor',
          texto:
            'Entre comillas dobles va un texto. Aquí son el `2`, el `5` y un cero que marca dónde acaba, y ya no es un número con el que se pueda hacer una cuenta.',
        },
        {
          pieza: 'valor',
          texto:
            'El 3 000 000 000 no cabe en un `int`. El compilador le da el siguiente en el que quepa, `long`, sin que se lo pidas.',
        },
      ],
    },
    {
      id: 'partir-en-dos',
      titulo: 'Partir 25 entre 2',
      pasos: [
        {
          pieza: 'operaciones',
          texto:
            'Con un entero a cada lado, `/` es la división de enteros, y da otro entero. El medio que falta lo ha tirado.',
        },
        {
          pieza: 'operaciones',
          texto: 'Lo que sobra se pide aparte, con `%`. Dos veces 12 son 24, y hasta 25 queda 1.',
        },
        {
          pieza: 'valor',
          texto:
            'Basta con que uno lleve decimales. El compilador convierte el otro y divide dos `double`. Lo que ha convertido es una copia, y `edad` sigue siendo un `int`.',
        },
        {
          pieza: 'operaciones',
          texto:
            'Si `edad` fuera un `double` no habría resto que pedir. En su lista no está `%`, y el programa no compila.',
        },
      ],
    },
    {
      id: 'borrar-una-cifra',
      titulo: 'Partir entre dos sin dividir',
      pasos: [
        {
          pieza: 'operaciones',
          texto: 'Un 25 en binario es `11001`. Aquí lleva tres ceros delante, para llenar un byte.',
        },
        {
          pieza: 'operaciones',
          texto:
            'Si le quitas la última cifra y corres las demás un puesto, queda 12, que es lo que da la división. Para el procesador es mucho más rápido que dividir.',
        },
        {
          pieza: 'operaciones',
          texto:
            'Con un −25 no sale bien. Quedaría −13, y en C++ la división se corta hacia el cero, así que tiene que dar −12.',
        },
        {
          pieza: 'operaciones',
          texto:
            'Por eso GCC, cuando el número es negativo, le suma uno antes de correr las cifras. En total escribe cuatro instrucciones, y ninguna divide.',
        },
      ],
    },
    {
      id: 'la-otra-division',
      titulo: 'Dividir con la instrucción que no es',
      pasos: [
        {
          pieza: 'contrato',
          texto:
            'En ensamblador, la división la eliges tú. `idiv` es la de los enteros, y con un 25 y un 2 deja un 12.',
        },
        {
          pieza: 'contrato',
          texto:
            '`divss` es la de los `float`. El procesador la hace con los mismos bytes sin quejarse, y lo que deja es un 12,5 escrito a la manera de un `float`.',
        },
        {
          pieza: 'representacion',
          texto:
            'Si después lees esos cuatro bytes como un entero, sale un disparate. No había nadie que llevara la cuenta de qué eran.',
        },
      ],
    },
    {
      id: 'el-mayor',
      titulo: 'Sumarle uno al mayor',
      pasos: [
        {
          pieza: 'valores',
          texto:
            'El mayor que cabe en un `int` es 2 147 483 647. En binario son un cero y treinta y un unos.',
        },
        {
          pieza: 'operaciones',
          texto:
            'Al sumarle uno, en esta máquina da la vuelta y sale el menor de todos. La norma no promete ni eso, porque el resultado no está en la lista.',
        },
        {
          pieza: 'contrato',
          texto:
            'GCC cuenta con que no va a ocurrir. Si le preguntas si `edad + 1` es mayor que `edad`, contesta que sí sin hacer la suma.',
        },
        {
          pieza: 'contrato',
          texto: 'Si compilas con `-fsanitize=undefined`, el programa vigila cada cuenta, y en esta se para.',
        },
        {
          pieza: 'valores',
          texto: 'Un `unsigned` sí tiene dicho lo que ocurre. Después del último viene el cero.',
        },
      ],
    },
    {
      id: 'el-reloj',
      titulo: 'Contar los segundos con un `int`',
      pasos: [
        {
          pieza: 'valores',
          texto:
            'Muchos sistemas llevan la hora contando los segundos que han pasado desde que empezó 1970. El 0 es ese instante.',
        },
        {
          pieza: 'valores',
          texto: 'El último que cabe en un `int` llega al 19 de enero de 2038, de madrugada.',
        },
        {
          pieza: 'valores',
          texto:
            'Si un segundo después el contador da la vuelta, el reloj marca diciembre de 1901. En este Linux, `time_t`, el tipo con el que se cuentan, tiene ocho bytes.',
        },
      ],
    },
    {
      id: 'sin-signo',
      titulo: 'Cuatro bytes `ff`, leídos con dos tipos',
      pasos: [
        {
          pieza: 'objeto',
          texto: 'Un −1 se guarda con los 32 bits a uno, que en hexadecimal son cuatro `ff`.',
        },
        { pieza: 'operaciones', texto: 'Es menor que 1, y el programa contesta que sí.' },
        {
          pieza: 'tipo',
          texto:
            'Ahora cambia solo la palabra de delante. En la memoria está lo mismo que antes, y significa 4 294 967 295.',
        },
        {
          pieza: 'operaciones',
          texto:
            'La misma comparación sale falsa. Con un `int`, GCC mira si es cero o menos. Un `unsigned` no tiene negativos, y ahí mira solo si es cero.',
        },
      ],
    },
    {
      id: 'los-mismos-bytes',
      titulo: 'Leer los mismos bytes con dos tipos',
      pasos: [
        {
          pieza: 'representacion',
          texto:
            'Estos son los bytes de un 25 entero. Leídos como un `float`, son un número con 43 ceros detrás de la coma.',
        },
        {
          pieza: 'representacion',
          texto: 'Los de un `float` que vale 25 son otros. Leídos como un `int`, pasan de mil millones.',
        },
        { pieza: 'representacion', texto: 'Y con estos cuatro alguien había escrito «hola».' },
      ],
    },
    {
      id: 'no-encaja',
      titulo: 'Guardar un texto en `edad`',
      pasos: [
        {
          pieza: 'valores',
          texto:
            'A la derecha hay un texto, y en la lista de `int` solo hay números. Antes de decir que no, el compilador mira si lo puede convertir.',
        },
        {
          pieza: 'rechazo',
          texto:
            'Son once letras seguidas y un cero. C++ sabe convertir eso en la dirección de la primera, que es un `const char*`.',
        },
        {
          pieza: 'rechazo',
          texto: 'De una dirección a un `int` ya no hay paso. GCC lo dice, y no hay programa que ejecutar.',
        },
        {
          pieza: 'objeto',
          texto:
            'En C se le puede pedir a GCC que lo deje pasar. Guarda la mitad de la dirección, que cambia cada vez, y con ella el número.',
        },
      ],
    },
    {
      id: 'con-decimales',
      titulo: 'Guardar 25,9 en `edad`',
      pasos: [
        { pieza: 'valor', texto: 'Un 25,9 es un `double`, y no tiene la forma del molde.' },
        {
          pieza: 'objeto',
          texto:
            'Esta vez sí hay conversión. Le quita los decimales, sin redondear, y en `edad` queda un 25.',
        },
        {
          pieza: 'rechazo',
          texto:
            'Clang avisa de que el número ha cambiado. GCC no dice nada, salvo que compiles con `-Wconversion`.',
        },
        {
          pieza: 'rechazo',
          texto:
            'Si das el valor entre llaves, C++ no deja que se pierda nada por el camino, y ninguno de los dos lo compila.',
        },
        {
          pieza: 'entra',
          texto:
            'Al llamar a una función se convierte igual. A `mitad` le llega un 25, y devuelve 12,5 en lugar de 12,95.',
        },
      ],
    },
    {
      id: 'una-llamada',
      titulo: 'Comprobar `mitad(edad)` sin ejecutarla',
      pasos: [
        {
          pieza: 'nombre',
          texto:
            'El compilador no sabe cuánto vale `edad`, pero sí que es un `int`. Trabaja con la forma, y el taco está en blanco.',
        },
        { pieza: 'entra', texto: '`mitad` pide un `int`, y encaja.' },
        {
          pieza: 'sale',
          texto:
            'De ella sale un `double`, así que `mitad(edad)` es un `double`. No se ha calculado nada todavía.',
        },
        {
          pieza: 'sale',
          texto:
            '`sizeof` pregunta cuánto ocupa y contesta 8. En este programa nadie ha escrito el cuerpo de `mitad`, y funciona, porque para contestar no hay que llamarla.',
        },
        {
          pieza: 'rechazo',
          texto:
            'La forma basta también para decir que no. `%` pide enteros, y a la izquierda hay un `double`.',
        },
      ],
    },
    {
      id: 'al-ejecutarla',
      titulo: 'Lo que viaja al llamar a `mitad(edad)`',
      pasos: [
        {
          pieza: 'objeto',
          texto:
            'El programa está en marcha y `edad` vale 25. `mitad` tiene ya su cuerpo, que venía en otro archivo.',
        },
        {
          pieza: 'entra',
          texto:
            'El 25 se copia en `edi`, un registro del procesador, que es donde la función lo va a buscar. El de la memoria se queda donde estaba.',
        },
        {
          pieza: 'funcion',
          texto: 'Dentro se divide entre `2.0`, que es un `double`, y el 25 se convierte antes.',
        },
        {
          pieza: 'sale',
          texto: 'El 12,5 vuelve en `xmm0`, uno de los registros para números con decimales.',
        },
        {
          pieza: 'valor',
          texto: 'Quien la ha llamado lo guarda en un `int`, y es ahí donde se pierde el medio.',
        },
      ],
    },
    {
      id: 'otra-firma',
      titulo: 'Dos archivos que no dicen lo mismo de `mitad`',
      pasos: [
        {
          pieza: 'funcion',
          texto:
            'El archivo que llama dice que `mitad` pide un `int`. En el otro, quien la escribió puso un `double`. Se compilan por separado, y los dos compilan.',
        },
        {
          pieza: 'entra',
          texto:
            'El primero deja el 25 en `edi`. La función espera un `double`, y esos llegan en `xmm0`, así que coge lo que hubiera allí.',
        },
        {
          pieza: 'sale',
          texto:
            'En C se enlaza sin un solo aviso. Sale un número que no viene a cuento, y cada vez es otro.',
        },
        {
          pieza: 'rechazo',
          texto:
            'C++ añade los tipos al nombre que le da al enlazador. Se pide `_Z5mitadi`, el que hay se llama `_Z5mitadd`, y no se llega a hacer el programa.',
        },
      ],
    },
  ],
};

export default lamina;
