import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });

const texto = `Serie(Serie&& otra) noexcept
    : principio_(std::exchange(otra.principio_, nullptr)),
      fin_(std::exchange(otra.fin_, nullptr)),
      tope_(std::exchange(otra.tope_, nullptr)) {}
`;

const diseccion: Diseccion = {
  id: 'dis-constructor-de-movimiento',
  titulo: 'Un constructor de movimiento',
  pregunta: '¿Qué hace falta para quedarse con lo de otro objeto sin dejarlo roto?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Para hacer una serie a partir de otra que ya no se va a usar, quédate con sus tres punteros y deja los suyos a nulo. Prometo que no lanza excepciones.',
  tramos: {
    firma: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 29 }],
    'firma/parametro': [{ linea: 1, columna: 7, lineaFinal: 1, columnaFinal: 19 }],
    'firma/noexcept': [{ linea: 1, columna: 21, lineaFinal: 1, columnaFinal: 29 }],
    lista: [{ linea: 2, columna: 5, lineaFinal: 4, columnaFinal: 48 }],
    'lista/miembro': [{ linea: 2, columna: 7, lineaFinal: 2, columnaFinal: 58 }],
    'lista/exchange': [{ linea: 2, columna: 18, lineaFinal: 2, columnaFinal: 57 }],
    'lista/nulo': [{ linea: 2, columna: 49, lineaFinal: 2, columnaFinal: 56 }],
    'lista/otros': [{ linea: 3, columna: 7, lineaFinal: 4, columnaFinal: 48 }],
    cuerpo: [{ linea: 4, columna: 49, lineaFinal: 4, columnaFinal: 51 }],
  },
  piezas: [
    {
      id: 'firma',
      padre: null,
      nombre: 'La firma',
      ingles: 'move constructor',
      categoria: 'norma',
      queEs: 'Un constructor que recibe otra `Serie`, por referencia a rvalue.',
      porQue: 'Se elige cuando lo que se da es un rvalue. Con una variable se elige el de copia.',
      termino: 'constructor-de-movimiento',
      cita: cpp23('§11.4.5.3, párr. 2'),
    },
    {
      id: 'firma/parametro',
      padre: 'firma',
      nombre: 'La otra serie',
      categoria: 'norma',
      queEs: 'Una referencia que no es `const`, porque a la otra hay que cambiarla.',
      porQue: 'Quien llama ha dicho, o lo ha dicho el lenguaje por él, que con ella ya ha terminado.',
      sinElla:
        'Con un solo `&` no se podría ligar a un temporal. Con `const` se ligaría, y no se podría vaciar.',
      termino: 'referencia-a-rvalue',
    },
    {
      id: 'firma/noexcept',
      padre: 'firma',
      nombre: '`noexcept`',
      categoria: 'norma',
      queEs: 'La promesa de que no va a lanzar ninguna excepción.',
      porQue: 'Se puede prometer porque no pide nada. Copiar tres punteros no puede fallar.',
      sinElla: 'Un `std::vector<Serie>` copiaría las series al crecer, en lugar de moverlas.',
      cita: cpp23('§22.2.4, párr. 10 y 11'),
    },
    {
      id: 'lista',
      padre: null,
      nombre: 'La lista de inicialización',
      categoria: 'norma',
      queEs: 'Los tres punteros del objeto nuevo.',
      porQue: 'Son los de la otra. El millón de números que haya detrás no se toca.',
    },
    {
      id: 'lista/miembro',
      padre: 'lista',
      nombre: 'El primer puntero',
      categoria: 'norma',
      queEs: 'Señala a donde empiezan los números.',
      porQue: 'Con él, la memoria cambia de dueño. Ahora la tiene que soltar el objeto nuevo.',
    },
    {
      id: 'lista/exchange',
      padre: 'lista/miembro',
      nombre: '`std::exchange`',
      categoria: 'norma',
      queEs: 'Pone el segundo argumento en el primero y devuelve lo que había.',
      porQue: 'Hace en una línea las dos cosas que hay que hacer, coger el puntero y dejar otro.',
    },
    {
      id: 'lista/nulo',
      padre: 'lista/exchange',
      nombre: 'Lo que se deja',
      categoria: 'norma',
      queEs: 'Un puntero nulo.',
      porQue: '`delete[]` acepta un nulo y no hace nada con él.',
      sinElla: 'Los dos destructores soltarían la misma memoria, y el programa se rompería al acabar.',
    },
    {
      id: 'lista/otros',
      padre: 'lista',
      nombre: 'Los otros dos',
      categoria: 'norma',
      queEs: 'El final de los números y el final de lo reservado.',
      porQue: 'Con los tres a nulo, la otra serie queda como una recién creada, y se puede volver a usar.',
    },
    {
      id: 'cuerpo',
      padre: null,
      nombre: 'El cuerpo vacío',
      categoria: 'norma',
      queEs: 'No queda nada que hacer.',
      porQue: 'En un constructor de copia aquí estaría el bucle que pasa los elementos.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'firma/parametro',
      hacia: 'lista/exchange',
      explicacion: 'De ella salen los tres punteros.',
    },
    {
      tipo: 'necesita',
      desde: 'firma/noexcept',
      hacia: 'lista/nulo',
      explicacion: 'Para dejar un nulo no hay que pedir memoria, y por eso se puede prometer que no falla.',
    },
    {
      tipo: 'controla',
      desde: 'firma/parametro',
      hacia: 'firma',
      explicacion: 'Su tipo es lo que hace que se elija este constructor.',
    },
    {
      tipo: 'posee',
      desde: 'lista/miembro',
      hacia: 'lista',
      explicacion: 'Desde aquí, la memoria es del objeto nuevo.',
    },
    {
      tipo: 'alimenta',
      desde: 'lista/exchange',
      hacia: 'lista/miembro',
      explicacion: 'Devuelve la dirección que tenía la otra.',
    },
    {
      tipo: 'protege',
      desde: 'lista/nulo',
      hacia: 'firma/parametro',
      explicacion: 'Su destructor se va a ejecutar, y encontrará un nulo.',
    },
    {
      tipo: 'describe',
      desde: 'lista/otros',
      hacia: 'lista/miembro',
      explicacion: 'Dicen cuántos números hay y cuántos caben.',
    },
    {
      tipo: 'precede',
      desde: 'lista',
      hacia: 'cuerpo',
      explicacion: 'Los miembros se inicializan antes de entrar en el cuerpo.',
    },
  ],
  recorridos: [
    {
      id: 'quedarse',
      titulo: 'Quedarse con tres punteros',
      pasos: [
        { pieza: 'firma/parametro', texto: 'Llega `std::move(a)`. `otra` es la propia `a`.' },
        { pieza: 'lista/exchange', texto: 'Se coge la dirección de los números.' },
        { pieza: 'lista/nulo', texto: 'En `a` queda un nulo.' },
        { pieza: 'lista/otros', texto: 'Lo mismo con los otros dos.' },
        { pieza: 'cuerpo', texto: 'Y ya está. Da igual que haya cuatro números o un millón.' },
        { pieza: 'firma/noexcept', texto: 'Nada de lo que se ha hecho podía fallar.' },
      ],
    },
  ],
  fuentes: [
    cpp23('§11.4.5.3 y §22.2.4'),
    { recurso: '07-guide-2026-isocpp-core-guidelines', lugar: 'C.64 y C.66' },
  ],
};

export default diseccion;
