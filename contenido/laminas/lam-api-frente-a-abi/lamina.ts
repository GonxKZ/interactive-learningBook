import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';

const PSABI = 'system-v-2025-amd64-psabi';
const DREPPER = '03-especificacion-2011-drepper-dsohowto';

/** En qué byte de la `struct` empieza cada campo, según `ejemplos/abi-y-ffi/rota`. */
const empieza = (byte: string): Cifra => ({
  nombre: 'Empieza en el byte',
  valor: byte,
  categoria: 'observacion',
  matiz: 'según `pahole`, con GCC 15.2 en x86-64',
});

const lamina: Lamina = {
  id: 'lam-api-frente-a-abi',
  titulo: 'Un programa viejo con una biblioteca nueva',
  pregunta: '¿Qué ha cambiado entre las dos versiones, si las dos se usan escribiendo lo mismo?',
  omite: [
    'Los segundos, que viajan en `xmm0` y no han cambiado de sitio.',
    'La PLT y la GOT, por las que pasa la llamada a `caida`.',
    'El archivo `motor.h` de la segunda versión, que el programa no ha llegado a leer.',
  ],
  fuentes: [
    { recurso: PSABI, lugar: '§3.1.2, «Aggregates and Unions», p. 19' },
    { recurso: DREPPER, lugar: '§3.1, p. 34' },
  ],
  piezas: [
    {
      id: 'fuente',
      padre: null,
      nombre: 'Lo que se escribe',
      ingles: 'API',
      categoria: 'norma',
      queEs: '`{.gravedad = 9.8f, .rebote = 0.9f}` y `caida(&tierra, 2)`.',
      porQue: 'Habla de los campos por su nombre. Las dos versiones de `motor.h` lo aceptan.',
      sinElla: 'No habría programa que compilar.',
      termino: 'api',
    },
    {
      id: 'programa',
      padre: null,
      nombre: 'El programa, compilado con la primera versión',
      categoria: 'abi',
      queEs: 'Instrucciones que escriben 8 bytes en la pila y llaman a `caida`.',
      porQue: 'El compilador cambió cada nombre por una distancia, y el nombre no se guardó.',
      sinElla: 'Nadie habría rellenado la `struct`.',
      cifras: [
        {
          nombre: 'Tamaño de la `struct`',
          valor: '8 bytes',
          categoria: 'observacion',
          matiz: 'el que tenía en la primera versión',
        },
      ],
    },
    {
      id: 'programa/gravedad',
      padre: 'programa',
      nombre: 'Escribe la gravedad',
      categoria: 'abi',
      queEs: 'Un 9,8 en los cuatro primeros bytes.',
      porQue: 'En su copia de la declaración, `gravedad` es el primer campo.',
      sinElla: 'La biblioteca leería lo que hubiera en la pila.',
      cifras: [empieza('0')],
    },
    {
      id: 'programa/rebote',
      padre: 'programa',
      nombre: 'Escribe el rebote',
      categoria: 'abi',
      queEs: 'Un 0,9 en los cuatro siguientes.',
      porQue: 'Es el segundo campo, y un `float` ocupa 4 bytes.',
      sinElla: 'La pelota no tendría con qué rebotar.',
      cifras: [empieza('4')],
    },
    {
      id: 'biblioteca',
      padre: null,
      nombre: 'La biblioteca, compilada con la segunda',
      categoria: 'abi',
      queEs: 'Instrucciones que esperan una `struct` de 12 bytes.',
      porQue: 'Se compiló con el `motor.h` nuevo, el que tiene `version` delante.',
      sinElla: 'El programa seguiría usando la de antes.',
      cifras: [
        {
          nombre: 'Tamaño de la `struct`',
          valor: '12 bytes',
          categoria: 'observacion',
          matiz: 'cuatro más que la que ha preparado el programa',
        },
      ],
    },
    {
      id: 'biblioteca/version',
      padre: 'biblioteca',
      nombre: 'Aquí espera la versión',
      categoria: 'abi',
      queEs: 'Cuatro bytes que `caida` no lee. Tienen el 9,8.',
      porQue: 'Un campo nuevo delante se queda con el sitio del que era primero.',
      sinElla: 'Los demás campos estarían donde los ha puesto el programa.',
      cifras: [empieza('0')],
    },
    {
      id: 'biblioteca/gravedad',
      padre: 'biblioteca',
      nombre: 'Aquí lee la gravedad',
      categoria: 'abi',
      queEs: 'Cuatro bytes en los que hay un 0,9.',
      porQue: 'En su copia de la declaración, `gravedad` va detrás de `version`.',
      sinElla: 'No habría caída que calcular.',
      cifras: [empieza('4')],
      cita: { recurso: PSABI, lugar: '§3.1.2, p. 19' },
    },
    {
      id: 'biblioteca/rebote',
      padre: 'biblioteca',
      nombre: 'Aquí espera el rebote',
      categoria: 'abi',
      queEs: 'Cuatro bytes de la pila que el programa no ha reservado para esto.',
      porQue: 'La `struct` del programa se acaba antes.',
      sinElla: 'La `struct` de la segunda versión tendría dos campos.',
      cifras: [empieza('8')],
    },
    {
      id: 'cargador',
      padre: null,
      nombre: 'El enlazador dinámico',
      categoria: 'implementacion',
      queEs: 'Une los dos al arrancar. Compara nombres de archivos y de símbolos.',
      porQue: '`libmotor.so` está y tiene una `caida`, que es todo lo que se le ha pedido.',
      sinElla: 'El programa y la biblioteca no se encontrarían.',
      termino: 'enlazado-dinamico',
      cita: { recurso: DREPPER, lugar: '§3.1, p. 34' },
    },
  ],
  relaciones: [
    {
      tipo: 'traduce',
      desde: 'fuente',
      hacia: 'programa',
      explicacion: 'Lo hizo el compilador, con la primera versión de `motor.h` delante.',
    },
    {
      tipo: 'alimenta',
      desde: 'programa/gravedad',
      hacia: 'biblioteca/version',
      explicacion: 'Son los mismos cuatro bytes, y cada lado los llama de una manera.',
    },
    {
      tipo: 'alimenta',
      desde: 'programa/rebote',
      hacia: 'biblioteca/gravedad',
      explicacion: 'El 0,9 se usa como gravedad, y de ahí salen 1,80 m.',
    },
    {
      tipo: 'acuerda',
      desde: 'biblioteca/rebote',
      hacia: 'programa/rebote',
      explicacion: 'Se llaman igual y tendrían que ser los mismos bytes. No lo son.',
    },
    {
      tipo: 'acuerda',
      desde: 'cargador',
      hacia: 'biblioteca',
      explicacion: 'Encuentra el nombre `caida` y apunta su dirección. De la `struct` no sabe nada.',
    },
  ],
  recorridos: [
    {
      id: 'la-gravedad',
      titulo: 'A dónde va a parar la gravedad',
      pasos: [
        { pieza: 'fuente', texto: 'Se escribe `.gravedad = 9.8f`.' },
        { pieza: 'programa/gravedad', texto: 'El programa la deja en el byte 0.' },
        { pieza: 'biblioteca/version', texto: 'La biblioteca cree que ahí está la versión, y no la mira.' },
      ],
    },
    {
      id: 'de-donde-sale-el-1-80',
      titulo: 'De dónde sale el 1,80',
      pasos: [
        { pieza: 'cargador', texto: 'El nombre coincide y el programa arranca.' },
        { pieza: 'programa/rebote', texto: 'En el byte 4 hay un 0,9.' },
        { pieza: 'biblioteca/gravedad', texto: '`caida` lo multiplica por 2 y por 2, y lo divide entre 2.' },
      ],
    },
  ],
};

export default lamina;
