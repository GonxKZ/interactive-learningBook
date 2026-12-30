import type { Lamina } from '#dominio/anatomia/lamina.ts';

const milner = (lugar: string) => ({ recurso: '05-1978-milner-theory-of-type-polymorphism', lugar });
const EN_W = milner('§4.1, p. 366');
const ROBINSON = milner('§4.1, p. 365');

const lamina: Lamina = {
  id: 'lam-unificacion-paso-a-paso',
  titulo: 'De tres letras a un tipo',
  pregunta: '¿Qué dice cada trozo de `fn f => fn g => fn x => f (g x)`, y cómo se junta todo?',
  omite: [
    'Las letras se numeran en el orden en que las pone el programa de este capítulo. Con otros números saldría el mismo tipo.',
    'Aquí se apuntan primero las dos igualdades y se resuelven después. Milner las resuelve según salen.',
    'No hay ningún `let`, así que no se ve cuándo queda libre una letra.',
    'Al usar la función se comprueban los tipos y después se calcula. Aquí se ve en el mismo dibujo.',
  ],
  fuentes: [EN_W, ROBINSON],
  piezas: [
    {
      id: 'parametros',
      padre: null,
      nombre: 'Los parámetros',
      categoria: 'ilustracion',
      queEs: 'Los tres nombres que hay delante de las flechas `=>`. Aparecen sin que se sepa nada de ellos.',
      porQue: 'A cada uno le toca una letra nueva, y con ella se queda en todo el cuerpo de la función.',
      sinElla: 'No habría de quién averiguar nada.',
      cita: EN_W,
    },
    {
      id: 'parametros/f',
      padre: 'parametros',
      nombre: '`f`, de tipo `t1`',
      categoria: 'ilustracion',
      queEs: 'La función que se llama la última.',
      porQue: 'Que es una función se sabe por la llamada de fuera. Aquí todavía no.',
      sinElla: 'Lo que diera `g` sería ya el resultado.',
    },
    {
      id: 'parametros/g',
      padre: 'parametros',
      nombre: '`g`, de tipo `t2`',
      categoria: 'ilustracion',
      queEs: 'La función que se llama la primera, con `x`.',
      porQue: 'Lo que devuelva tiene que servirle a `f`.',
      sinElla: 'Se le daría `x` directamente a `f`.',
    },
    {
      id: 'parametros/x',
      padre: 'parametros',
      nombre: '`x`, de tipo `t3`',
      categoria: 'ilustracion',
      queEs: 'El dato. No se usa para nada más que para dárselo a `g`.',
      porQue: 'Como solo se le da a `g`, lo único que se sabrá de él es que a `g` le vale.',
      sinElla: 'No habría a qué aplicar las funciones.',
    },
    {
      id: 'llamadas',
      padre: null,
      nombre: 'Las llamadas',
      categoria: 'ilustracion',
      queEs: 'Los dos sitios en los que una función recibe algo. Son los únicos que dan información.',
      porQue: 'Si algo se usa como función, tiene que serlo, y tiene que aceptar lo que se le da.',
      sinElla: 'Las letras se quedarían como están. En `fn x => x` no hay ninguna.',
      cita: EN_W,
    },
    {
      id: 'llamadas/dentro',
      padre: 'llamadas',
      nombre: '`g x`',
      categoria: 'ilustracion',
      queEs: 'Se le da `x` a `g`. A lo que sale se le pone una letra nueva, `t4`.',
      porQue: 'De lo que devuelve `g` no se sabe nada todavía, y hace falta un nombre para hablar de ello.',
      sinElla: 'Lo que recibe `f` no tendría nada que ver con `x`.',
    },
    {
      id: 'llamadas/fuera',
      padre: 'llamadas',
      nombre: '`f (g x)`',
      categoria: 'ilustracion',
      queEs: 'Se le da a `f` lo que ha salido de `g`. El resultado es `t5`.',
      porQue: 'Es el cuerpo de la función, así que `t5` es lo que devuelve el programa entero.',
      sinElla: 'El programa devolvería lo que da `g`.',
    },
    {
      id: 'igualdades',
      padre: null,
      nombre: 'Las igualdades',
      categoria: 'ilustracion',
      queEs: 'Lo que tiene que ser verdad para que las dos llamadas estén bien.',
      porQue: 'Cada llamada deja una. Resolverlas es encontrar qué poner en las letras.',
      sinElla: 'Habría que aceptar cualquier programa, o adivinar.',
      cita: ROBINSON,
    },
    {
      id: 'igualdades/una',
      padre: 'igualdades',
      nombre: '`t2 = t3 -> t4`',
      categoria: 'ilustracion',
      queEs: '`g` recibe un `t3`, el tipo de `x`, y da un `t4`.',
      porQue: 'A la izquierda hay una letra sola. Basta con apuntar que `t2` es lo de la derecha.',
      sinElla: '`g` podría no ser una función.',
    },
    {
      id: 'igualdades/otra',
      padre: 'igualdades',
      nombre: '`t1 = t4 -> t5`',
      categoria: 'ilustracion',
      queEs: '`f` recibe un `t4`, lo que ha dado `g`, y da un `t5`.',
      porQue: 'El `t4` sale en las dos, y es lo que une a `f` con `g`.',
      sinElla: '`f` podría esperar algo distinto de lo que da `g`.',
    },
    {
      id: 'tipo',
      padre: null,
      nombre: "`('a -> 'b) -> ('c -> 'a) -> 'c -> 'b`",
      ingles: 'principal type',
      categoria: 'ilustracion',
      queEs: 'El tipo del programa, con las letras que han quedado sin resolver.',
      porQue: 'De `t3`, `t4` y `t5` no ha dicho nada nadie, así que pueden ser cualquier cosa.',
      sinElla: 'Quien usara la función no sabría qué puede darle.',
      cita: ROBINSON,
    },
    {
      id: 'tipo/f',
      padre: 'tipo',
      nombre: "`('a -> 'b)`",
      categoria: 'ilustracion',
      queEs: 'Lo que tiene que ser `f`. Era `t1`, y se ha cambiado por `t4 -> t5`.',
      porQue: "La `'a` es lo que antes se llamaba `t4`.",
      sinElla: 'No se sabría que el primer dato es una función.',
    },
    {
      id: 'tipo/g',
      padre: 'tipo',
      nombre: "`('c -> 'a)`",
      categoria: 'ilustracion',
      queEs: 'Lo que tiene que ser `g`. Era `t2`, y se ha cambiado por `t3 -> t4`.',
      porQue: "Da una `'a`, la misma que recibe `f`.",
      sinElla: 'Se podrían componer dos funciones que no encajan.',
    },
    {
      id: 'tipo/x',
      padre: 'tipo',
      nombre: "`'c`",
      categoria: 'ilustracion',
      queEs: 'El dato. Sigue siendo una letra, la que era `t3`.',
      porQue: 'Vale lo que sea, con tal de que `g` lo acepte.',
      sinElla: 'Haría falta otra función para cada tipo de dato.',
    },
    {
      id: 'tipo/sale',
      padre: 'tipo',
      nombre: "`'b`",
      categoria: 'ilustracion',
      queEs: 'Lo que devuelve, lo mismo que dé `f`. Era `t5`.',
      porQue: 'El programa no toca el resultado de `f`.',
      sinElla: 'No se sabría qué hacer con lo que sale.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'parametros/x',
      hacia: 'llamadas/dentro',
      explicacion: 'Es lo que se le da a `g`.',
    },
    {
      tipo: 'controla',
      desde: 'parametros/g',
      hacia: 'llamadas/dentro',
      explicacion: 'Es la función que se llama.',
    },
    {
      tipo: 'alimenta',
      desde: 'llamadas/dentro',
      hacia: 'llamadas/fuera',
      explicacion: 'Lo que da `g`, de tipo `t4`, es lo que recibe `f`.',
    },
    {
      tipo: 'controla',
      desde: 'parametros/f',
      hacia: 'llamadas/fuera',
      explicacion: 'Es la función que se llama.',
    },
    {
      tipo: 'acuerda',
      desde: 'llamadas/dentro',
      hacia: 'igualdades/una',
      explicacion: 'Lo que es `g` y cómo se la usa tienen que ser lo mismo.',
      cita: EN_W,
    },
    {
      tipo: 'acuerda',
      desde: 'llamadas/fuera',
      hacia: 'igualdades/otra',
      explicacion: 'Lo mismo con `f`.',
      cita: EN_W,
    },
    {
      tipo: 'transforma',
      desde: 'igualdades/una',
      hacia: 'tipo/g',
      explicacion: 'Donde ponía `t2` se pone `t3 -> t4`.',
    },
    {
      tipo: 'transforma',
      desde: 'igualdades/otra',
      hacia: 'tipo/f',
      explicacion: 'Donde ponía `t1` se pone `t4 -> t5`.',
    },
    {
      tipo: 'acuerda',
      desde: 'tipo/g',
      hacia: 'tipo/f',
      explicacion: "La `'a` que da una es la que recibe la otra.",
    },
    {
      tipo: 'alimenta',
      desde: 'parametros/x',
      hacia: 'tipo/x',
      explicacion: 'Su letra llega al final sin que nadie la haya cambiado.',
    },
    {
      tipo: 'alimenta',
      desde: 'llamadas/fuera',
      hacia: 'tipo/sale',
      explicacion: 'El resultado de esta llamada es el del programa.',
    },
  ],
  recorridos: [
    {
      id: 'del-programa-al-tipo',
      titulo: 'Del programa al tipo',
      pasos: [
        { pieza: 'parametros', texto: 'Tres nombres y tres letras. No se sabe nada más.' },
        { pieza: 'llamadas/dentro', texto: 'Se empieza por la llamada de dentro. Lo que sale es `t4`.' },
        {
          pieza: 'igualdades/una',
          texto: 'Así que `g` va de `t3` a `t4`. La letra `t2` ya tiene respuesta.',
        },
        { pieza: 'llamadas/fuera', texto: 'A `f` se le da ese `t4`, y sale un `t5`.' },
        { pieza: 'igualdades/otra', texto: 'Entonces `f` va de `t4` a `t5`, y `t1` también está resuelta.' },
        {
          pieza: 'tipo',
          texto: 'Se cambia cada letra por su respuesta. Las tres que quedan se escriben con apóstrofo.',
        },
      ],
    },
    {
      id: 'seguir-a-t4',
      titulo: 'Dónde está `t4`',
      pasos: [
        { pieza: 'llamadas/dentro', texto: 'Nace aquí, para lo que devuelve `g`.' },
        { pieza: 'igualdades/una', texto: 'En esta igualdad es lo que da `g`.' },
        { pieza: 'igualdades/otra', texto: 'En esta es lo que recibe `f`.' },
        { pieza: 'tipo/g', texto: "En el tipo se llama `'a`, y `g` la da." },
        {
          pieza: 'tipo/f',
          texto: 'Y `f` la recibe. No sale en ningún otro sitio, porque quien llama no la ve.',
        },
      ],
    },
    {
      id: 'usarla',
      titulo: 'Usarla con dos funciones',
      pasos: [
        {
          pieza: 'tipo/f',
          texto:
            "Primero recibe `f`, la que hace una pareja con lo que le den. De la `'a` sigue sin saberse nada, pero `'b` ya es `'a * 'a`.",
        },
        {
          pieza: 'tipo/g',
          texto:
            "Después `g`, la que suma 1. Recibe un `int` y da otro, así que `'c` y `'a` son `int`, y la pareja es `int * int`.",
        },
        { pieza: 'parametros/x', texto: 'Con los tipos ya comprobados, se ejecuta. En `x` entra un 4.' },
        { pieza: 'llamadas/dentro', texto: '`g` le suma 1, y sale un 5.' },
        { pieza: 'llamadas/fuera', texto: '`f` recibe ese 5 y lo pone dos veces: `(5, 5)`.' },
        {
          pieza: 'tipo/sale',
          texto: 'Es de tipo `int * int`, como se sabía antes de empezar a calcular.',
        },
      ],
    },
    {
      id: 'al-reves-no-encajan',
      titulo: 'Las mismas dos, al revés',
      pasos: [
        {
          pieza: 'tipo/f',
          texto:
            "Ahora `f` es la que suma 1. Su tipo es `int -> int`, y con él `'a` y `'b` pasan a ser `int`.",
        },
        {
          pieza: 'tipo/g',
          texto:
            "Y `g`, la que hace la pareja. Da `'d * 'd`, siendo `'d` lo que le den, y en ese sitio tenía que salir un `int`.",
        },
        {
          pieza: 'tipo',
          texto:
            "No hay nada que poner en `'d` para que una pareja sea un entero. El programa se rechaza: «`int` no puede ser `t10 * t10`».",
        },
        {
          pieza: 'llamadas/fuera',
          texto:
            'Si se ejecutara sin mirar los tipos, con un 4 saldría `(4, 4)` de la llamada de dentro, y en la de fuera habría que sumarle 1.',
        },
      ],
    },
    {
      id: 'la-misma-dos-veces',
      titulo: 'Dos veces la misma función',
      pasos: [
        {
          pieza: 'tipo/f',
          texto: "Se le da una función cualquiera, `h`. Por ir en el sitio de `f`, es de tipo `'a -> 'b`.",
        },
        {
          pieza: 'tipo/g',
          texto:
            "Y otra vez `h`, ahora en el de `g`. Aquí es de tipo `'c -> 'a`. Como es la misma, los dos tipos tienen que ser iguales.",
        },
        {
          pieza: 'tipo/x',
          texto: "Se comparan por partes. Lo que recibe es `'a` y también `'c`: son la misma letra.",
        },
        {
          pieza: 'tipo/sale',
          texto: "Lo que da es `'b` y también `'a`. Ya no quedan tres letras, queda una.",
        },
        {
          pieza: 'tipo',
          texto:
            "Con las dos ya dadas, queda `'a -> 'a`. Lo que se aplica dos veces tiene que devolver lo mismo que recibe.",
        },
      ],
    },
    {
      id: 'sumar-al-resultado',
      titulo: 'Sumarle algo a lo que sale',
      pasos: [
        {
          pieza: 'llamadas/fuera',
          texto:
            'Se escribe `+ 1` detrás de la llamada. Lo que da `f` se va a sumar, así que donde había un `t5` hay un `int`.',
        },
        { pieza: 'igualdades/otra', texto: 'La igualdad de `f` dice ahora que da un `int`.' },
        {
          pieza: 'tipo',
          texto:
            "`('a -> int) -> ('b -> 'a) -> 'b -> int`. Quedan dos letras, y a la de `x`, que era `'c`, le toca llamarse `'b`.",
        },
        {
          pieza: 'parametros/x',
          texto: "Y si en lugar de 1 se suma `x`, también `x` es un `int`. Solo queda libre `'a`.",
        },
      ],
    },
  ],
};

export default lamina;
