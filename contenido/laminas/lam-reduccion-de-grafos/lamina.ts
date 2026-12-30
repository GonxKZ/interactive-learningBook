import type { Lamina } from '#dominio/anatomia/lamina.ts';

const LIBRO = '09-1987-peyton-jones-implementation-of-functional-programming-languages';
const STG = '09-1992-peyton-jones-spineless-tagless-g-machine';
const imprime = { recurso: LIBRO, lugar: '§11.2.1, p. 196' };
const necesita = { recurso: LIBRO, lugar: '§11.4, p. 200' };
const pendiente = { recurso: LIBRO, lugar: '§11.1.3, p. 194' };
const compartir = { recurso: LIBRO, lugar: '§12.1.1, p. 208' };
const escribir = { recurso: LIBRO, lugar: '§12.1.2, p. 209' };
const indireccion = { recurso: LIBRO, lugar: '§12.4.2, pp. 215 y 216' };
const sinUsar = { recurso: LIBRO, lugar: '§11.1, p. 193' };
const agujero = { recurso: STG, lugar: 'p. 59' };

const lamina: Lamina = {
  id: 'lam-reduccion-de-grafos',
  titulo: 'Dos cuentas que se hacen al pedirlas',
  pregunta: '¿Por qué la suma se hace una sola vez, si el cuadrado la usa dos?',
  omite: [
    'En el libro cada operación recibe sus argumentos de uno en uno, con un nodo para cada uno. Aquí van los dos juntos.',
    'Los números sueltos, como el 3 y el 4, también podrían ir en nodos aparte.',
    'En el papel se ven juntas las fichas de varios momentos. La multiplicación sigue en la pila aunque el 49 ya esté puesto.',
  ],
  fuentes: [
    imprime,
    necesita,
    pendiente,
    compartir,
    escribir,
    indireccion,
    sinUsar,
    { recurso: LIBRO, lugar: '§11.6, p. 203' },
    { recurso: LIBRO, lugar: '§12.4.3 y §12.4.4, pp. 216 a 218' },
    { recurso: LIBRO, lugar: '§12.5, p. 219' },
    agujero,
    { recurso: STG, lugar: 'pp. 11, 12, 13 y 48' },
  ],
  piezas: [
    {
      id: 'quien-pide',
      padre: null,
      nombre: 'Quien pide el valor',
      categoria: 'ilustracion',
      queEs: 'Un `print`, y debajo de él las cuentas que se han quedado esperando a otra.',
      porQue: 'En un programa perezoso no se calcula nada hasta que alguien necesita un valor.',
      cita: imprime,
    },
    {
      id: 'raiz',
      padre: null,
      nombre: 'La raíz',
      ingles: 'root',
      categoria: 'ilustracion',
      queEs: 'El nodo cuyo valor se ha pedido. Empieza siendo una llamada a `cuadrado` y acaba siendo 49.',
      porQue: 'El resultado se escribe aquí mismo, que es donde irán a buscarlo los demás.',
      cita: escribir,
    },
    {
      id: 'multiplicacion',
      padre: null,
      nombre: 'La multiplicación',
      categoria: 'ilustracion',
      queEs: 'En lo que se convierte la raíz al aplicar `cuadrado`, que es `x * x`.',
      porQue: 'Necesita sus dos números, y por eso es la que acaba obligando a hacer la suma.',
      cita: necesita,
    },
    {
      id: 'flecha-izquierda',
      padre: 'multiplicacion',
      nombre: 'El primer `x`',
      categoria: 'ilustracion',
      queEs: 'La dirección del nodo de la suma.',
      porQue: 'Copiar la suma entera ocuparía más, y habría que hacerla otra vez.',
      cita: compartir,
    },
    {
      id: 'flecha-derecha',
      padre: 'multiplicacion',
      nombre: 'El segundo `x`',
      categoria: 'ilustracion',
      queEs: 'La misma dirección que el primero.',
      porQue: 'Con dos flechas al mismo nodo, lo que haga una le sirve a la otra.',
      cita: compartir,
    },
    {
      id: 'suma',
      padre: null,
      nombre: 'La suma pendiente',
      ingles: 'thunk',
      categoria: 'ilustracion',
      queEs: 'Un nodo que dice qué hay que sumar. Todavía no lo ha hecho nadie.',
      porQue: 'Puede que nadie la necesite, y entonces el trabajo se ahorra entero.',
      termino: 'thunk',
      cita: pendiente,
    },
    {
      id: 'siete',
      padre: null,
      nombre: 'El 7',
      categoria: 'ilustracion',
      queEs: 'El mismo nodo de la suma, con el resultado escrito encima.',
      porQue: 'Quien llegue más tarde por otra flecha lo encuentra hecho.',
      sinElla: 'La segunda flecha encontraría otra vez la suma, y se haría dos veces.',
      cita: escribir,
    },
    {
      id: 'primero',
      padre: null,
      nombre: 'La función `primero`',
      categoria: 'ilustracion',
      queEs: 'Recibe dos argumentos y devuelve el primero tal como le ha llegado.',
      porQue: 'No tiene ninguna cuenta suya que escribir en la raíz, y eso obliga a buscar otra solución.',
      cita: indireccion,
    },
    {
      id: 'indireccion',
      padre: null,
      nombre: 'Una indirección',
      ingles: 'indirection',
      categoria: 'ilustracion',
      queEs: 'Un nodo que solo dice «lo que buscas está allí».',
      porQue:
        'La cuenta que hay que dar ya tiene su nodo. Si se copiara en la raíz habría dos, y se podría hacer dos veces.',
      cita: indireccion,
    },
    {
      id: 'cuenta',
      padre: null,
      nombre: 'La cuenta que se da sin mirar',
      categoria: 'ilustracion',
      queEs: 'El primer argumento de `primero`, `2 * 8`, que sale de la función igual que ha entrado.',
      porQue: 'La hará quien acabe necesitando el número, que puede estar muy lejos de quien la escribió.',
      cita: pendiente,
    },
    {
      id: 'division',
      padre: null,
      nombre: 'La división que nadie pide',
      categoria: 'ilustracion',
      queEs: 'El segundo argumento, `1 / 0`. Intentar calcularlo ya sería un error.',
      porQue: 'No la necesita nadie, así que el programa acaba bien.',
      cita: sinUsar,
    },
  ],
  relaciones: [
    { tipo: 'controla', desde: 'quien-pide', hacia: 'raiz', explicacion: 'Hasta que no la pide, no cambia.' },
    { tipo: 'transforma', desde: 'raiz', hacia: 'multiplicacion', explicacion: 'Al aplicar `cuadrado`.' },
    {
      tipo: 'espera',
      desde: 'multiplicacion',
      hacia: 'suma',
      explicacion: 'Se queda en la pila hasta que haya un número.',
    },
    { tipo: 'apunta', desde: 'flecha-izquierda', hacia: 'suma', explicacion: 'No la copia.' },
    { tipo: 'apunta', desde: 'flecha-derecha', hacia: 'suma', explicacion: 'Al mismo nodo que la otra.' },
    { tipo: 'transforma', desde: 'suma', hacia: 'siete', explicacion: 'Una sola vez.' },
    { tipo: 'alimenta', desde: 'siete', hacia: 'multiplicacion', explicacion: 'Llega por las dos flechas.' },
    {
      tipo: 'controla',
      desde: 'quien-pide',
      hacia: 'primero',
      explicacion: 'Es la otra cuenta que se imprime.',
    },
    {
      tipo: 'transforma',
      desde: 'primero',
      hacia: 'indireccion',
      explicacion: 'Al aplicarla, porque lo que tiene que dar ya está en otro nodo.',
    },
    {
      tipo: 'apunta',
      desde: 'indireccion',
      hacia: 'cuenta',
      explicacion: 'Dice dónde está, y no lo que vale.',
    },
    {
      tipo: 'apunta',
      desde: 'primero',
      hacia: 'division',
      explicacion: 'Solo hasta que se aplica. Después no la señala nadie.',
    },
  ],
  recorridos: [
    {
      id: 'tres-pasos',
      titulo: 'Pedir el 49',
      pasos: [
        {
          pieza: 'quien-pide',
          texto: 'Un `print` pide el valor de `cuadrado(3 + 4)`. Hasta ahora nadie había hecho nada.',
        },
        {
          pieza: 'multiplicacion',
          texto:
            'La raíz pasa a ser una multiplicación con dos flechas al mismo nodo. La suma sigue sin hacer.',
        },
        {
          pieza: 'suma',
          texto:
            'Para multiplicar hacen falta dos números, y lo que hay es una suma. La multiplicación espera en la pila.',
        },
        { pieza: 'siete', texto: 'Se suma, y el 7 se escribe encima de la suma.' },
        { pieza: 'flecha-derecha', texto: 'El otro `x` lleva al mismo sitio y encuentra el 7 puesto.' },
        {
          pieza: 'raiz',
          texto: '7 por 7. El 49 se escribe en la raíz, y el nodo de la suma ya no hace falta.',
        },
        {
          pieza: 'quien-pide',
          texto: 'El `print` ya puede escribir el 49. En total, una suma y un producto.',
        },
      ],
    },
    {
      id: 'nadie-la-pide',
      titulo: 'Si nadie pide el valor',
      pasos: [
        {
          pieza: 'quien-pide',
          texto: 'Una función guarda las dos llamadas en `a` y en `b`, y no imprime ninguna.',
        },
        {
          pieza: 'suma',
          texto: 'La función acaba y sus variables desaparecen. Ya no se llega aquí desde ningún sitio.',
        },
        {
          pieza: 'division',
          texto:
            'El recolector libera los cinco nodos. No se ha sumado nada, y la división no ha llegado a fallar.',
        },
      ],
    },
    {
      id: 'copiada',
      titulo: 'Si cada `x` se lleva su copia',
      pasos: [
        {
          pieza: 'multiplicacion',
          texto: 'El argumento se copia entero para cada `x`. Ahora hay dos sumas.',
        },
        { pieza: 'siete', texto: 'Se hace la primera, y el 7 queda escrito en su nodo.' },
        { pieza: 'flecha-derecha', texto: 'La otra flecha va a la otra suma. Hay que hacerla también.' },
        { pieza: 'quien-pide', texto: 'Sale 49, con una suma de más.' },
      ],
    },
    {
      id: 'sin-escribirlo',
      titulo: 'Si nadie apunta el 7',
      pasos: [
        { pieza: 'multiplicacion', texto: 'Las dos flechas van al mismo nodo, como siempre.' },
        { pieza: 'flecha-izquierda', texto: 'Se suma, y el 7 se usa sin escribirlo en el nodo.' },
        {
          pieza: 'flecha-derecha',
          texto: 'La segunda llega al mismo sitio y encuentra `3 + 4`. Se suma otra vez.',
        },
        {
          pieza: 'quien-pide',
          texto: 'También sale 49. Había una sola suma y se ha hecho dos veces.',
        },
      ],
    },
    {
      id: 'por-valor',
      titulo: 'Si se calcula todo antes de entrar',
      pasos: [
        {
          pieza: 'siete',
          texto: 'Como en C o en Python, primero se calcula el argumento. A `cuadrado` le llega un 7.',
        },
        {
          pieza: 'quien-pide',
          texto: 'Sale 49 con la misma suma y el mismo producto. La suma se ha hecho antes de entrar.',
        },
        { pieza: 'primero', texto: 'A `primero` hay que llegar con los dos argumentos hechos. Uno son 16.' },
        {
          pieza: 'division',
          texto: 'El otro es `1 / 0`, y el programa se para sin haber entrado en la función.',
        },
      ],
    },
    {
      id: 'cuadrado-de-cuadrado',
      titulo: 'Un cuadrado dentro de otro',
      pasos: [
        { pieza: 'raiz', texto: 'La raíz es el cuadrado de fuera, y su argumento, el de dentro.' },
        {
          pieza: 'multiplicacion',
          texto: 'Se aplica el de fuera. Sus dos flechas van al de dentro, que sigue siendo uno.',
        },
        {
          pieza: 'multiplicacion',
          texto: 'Se aplica el de dentro. Hay dos multiplicaciones esperando a la misma suma.',
        },
        { pieza: 'siete', texto: '7, y enseguida 49. El de dentro ya está hecho para las dos flechas.' },
        {
          pieza: 'quien-pide',
          texto: '49 por 49, que son 2401. El grafo ha cambiado cinco veces, y copiando habrían sido diez.',
        },
      ],
    },
    {
      id: 'cuatro-que-esperan',
      titulo: 'Cuatro sumas sin hacer',
      pasos: [
        {
          pieza: 'suma',
          texto:
            'Un bucle ha ido sumando cuatro números sin pedir nunca el resultado. Cada nodo espera al anterior.',
        },
        {
          pieza: 'quien-pide',
          texto: 'Se pide el último. Hace falta el de antes, y para ese, el de antes. La pila crece.',
        },
        { pieza: 'siete', texto: 'La primera ya se puede hacer, y detrás van las demás: 1, 3, 6 y 10.' },
      ],
    },
    {
      id: 'se-necesita-a-si-misma',
      titulo: 'Una suma que se necesita a sí misma',
      pasos: [
        { pieza: 'suma', texto: '`a = 1 + a`. La flecha sale del nodo y vuelve a él.' },
        {
          pieza: 'quien-pide',
          texto: 'Para sumar hay que saber cuánto vale `a`, y para saberlo, sumar. La pila se llena.',
        },
        {
          pieza: 'suma',
          texto:
            'Con una marca puesta al empezar, la segunda vez que alguien llega se sabe que no tiene arreglo.',
        },
      ],
    },
    {
      id: 'lista-de-unos',
      titulo: 'Una lista sin fin',
      pasos: [
        {
          pieza: 'flecha-derecha',
          texto: 'Un nodo con un 1 y una flecha al resto de la lista, que es él mismo.',
        },
        { pieza: 'quien-pide', texto: 'Se le piden tres elementos, y los tres salen del mismo nodo.' },
      ],
    },
    {
      id: 'por-la-indireccion',
      titulo: 'Una función que no calcula nada',
      pasos: [
        {
          pieza: 'primero',
          texto: 'Un `print` pide el valor de `primero(2 * 8, 1 / 0)`. No se ha multiplicado ni dividido.',
        },
        {
          pieza: 'indireccion',
          texto: 'Lo que hay que dar ya tiene su nodo. En la raíz se escribe dónde está.',
        },
        {
          pieza: 'cuenta',
          texto: 'El `print` sigue la flecha. Ahora sí se multiplica, y el 16 se queda aquí.',
        },
        {
          pieza: 'division',
          texto: 'No la señalaba nadie. El recolector libera el nodo sin que se haya hecho.',
        },
      ],
    },
    {
      id: 'primero-se-calcula',
      titulo: 'Calcular antes de escribir',
      pasos: [
        { pieza: 'cuenta', texto: 'Antes de tocar la raíz se hace la cuenta que habrá que dar.' },
        { pieza: 'primero', texto: 'En la raíz se copia un 16, y no hace falta ninguna indirección.' },
      ],
    },
    {
      id: 'la-cuenta-copiada',
      titulo: 'Si se copia la cuenta en la raíz',
      pasos: [
        { pieza: 'cuenta', texto: '`y` es `2 * 8`, y la usan `primero` y otra suma.' },
        { pieza: 'primero', texto: 'La multiplicación se copia en la raíz, y desde ahora hay dos.' },
        { pieza: 'primero', texto: 'Se hace la de la raíz. La otra sigue como estaba.' },
        { pieza: 'cuenta', texto: '`y + 1` necesita la suya, y se multiplica otra vez.' },
      ],
    },
    {
      id: 'dos-seguidas',
      titulo: 'Dos indirecciones seguidas',
      pasos: [
        {
          pieza: 'indireccion',
          texto: 'Un `primero` dentro de otro. Para llegar al 16 hay que dar dos saltos.',
        },
        {
          pieza: 'indireccion',
          texto: 'El recolector pone la flecha directamente en el valor, y los dos nodos sobran.',
        },
      ],
    },
    {
      id: 'pedir-la-division',
      titulo: 'Si se pide la división',
      pasos: [
        { pieza: 'primero', texto: 'En lugar de `primero` se llama a `segundo`, que da el otro argumento.' },
        {
          pieza: 'division',
          texto: 'El `print` la necesita y el error sale ahora, lejos de la línea en la que se escribió.',
        },
      ],
    },
  ],
};

export default lamina;
