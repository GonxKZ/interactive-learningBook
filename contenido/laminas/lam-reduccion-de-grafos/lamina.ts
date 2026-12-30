import type { Lamina } from '#dominio/anatomia/lamina.ts';

const LIBRO = '09-1987-peyton-jones-implementation-of-functional-programming-languages';
const compartir = { recurso: LIBRO, lugar: '§12.1.1, p. 208' };
const escribir = { recurso: LIBRO, lugar: '§12.1.2, p. 209' };
const indireccion = { recurso: LIBRO, lugar: '§12.4.2, pp. 215 y 216' };

const lamina: Lamina = {
  id: 'lam-reduccion-de-grafos',
  titulo: 'El cuadrado de 3 + 4, por necesidad',
  pregunta: '¿Por qué la suma se hace una vez, si el cuadrado la usa dos?',
  omite: [
    'Cada nodo ocupa memoria y alguien tiene que recogerla cuando ya nadie lo señala. Aquí los nodos sueltos desaparecen sin más.',
    'En el libro las operaciones reciben sus argumentos de uno en uno, con un nodo para cada uno. Aquí van los dos juntos.',
  ],
  fuentes: [compartir, escribir, indireccion],
  piezas: [
    {
      id: 'raiz',
      padre: null,
      nombre: 'La raíz',
      ingles: 'root',
      categoria: 'ilustracion',
      queEs: 'El nodo cuyo valor se ha pedido. Empieza siendo «cuadrado» y acaba siendo 49.',
      porQue: 'No se crea un nodo para el resultado. Se escribe encima de este.',
      cita: escribir,
    },
    {
      id: 'multiplicacion',
      padre: null,
      nombre: 'La multiplicación',
      categoria: 'ilustracion',
      queEs: 'En lo que se convierte la raíz al aplicar `cuadrado`.',
      porQue:
        '`cuadrado(x)` es `x * x`, y para multiplicar hacen falta los dos números. Es lo que obliga a calcular la suma.',
    },
    {
      id: 'flecha-izquierda',
      padre: 'multiplicacion',
      nombre: 'El primer `x`',
      categoria: 'ilustracion',
      queEs: 'La dirección del nodo de la suma.',
      porQue: 'Copiar la suma entera ocuparía más y habría que hacerla otra vez.',
      cita: compartir,
    },
    {
      id: 'flecha-derecha',
      padre: 'multiplicacion',
      nombre: 'El segundo `x`',
      categoria: 'ilustracion',
      queEs: 'La misma dirección.',
      porQue: 'Con dos flechas al mismo sitio, el dibujo deja de ser un árbol y pasa a ser un grafo.',
      cita: compartir,
    },
    {
      id: 'suma',
      padre: null,
      nombre: 'La suma pendiente',
      ingles: 'thunk',
      categoria: 'ilustracion',
      queEs: 'Un nodo que dice qué hay que sumar. Nadie la ha hecho todavía.',
      porQue: 'Puede que nadie la necesite.',
      termino: 'thunk',
    },
    {
      id: 'siete',
      padre: null,
      nombre: 'El 7',
      categoria: 'ilustracion',
      queEs: 'El mismo nodo de la suma, con el resultado escrito encima.',
      porQue: 'Las dos flechas siguen apuntando aquí, y las dos ven el 7.',
      sinElla: 'La segunda flecha encontraría la suma sin hacer, y se haría dos veces.',
      cita: escribir,
    },
    {
      id: 'indireccion',
      padre: null,
      nombre: 'Una indirección',
      ingles: 'indirection',
      categoria: 'ilustracion',
      queEs:
        'Un nodo que solo dice «lo que buscas está allí». La deja `primero(2 * 8, 5)`, que da su primer argumento sin mirarlo.',
      porQue:
        'Ese argumento ya tenía su nodo, con la cuenta sin hacer. Al copiarlo habría dos, y se podría multiplicar dos veces.',
      cita: indireccion,
    },
  ],
  relaciones: [
    { tipo: 'transforma', desde: 'raiz', hacia: 'multiplicacion', explicacion: 'Al aplicar `cuadrado`.' },
    { tipo: 'apunta', desde: 'flecha-izquierda', hacia: 'suma', explicacion: 'No la copia.' },
    { tipo: 'apunta', desde: 'flecha-derecha', hacia: 'suma', explicacion: 'Al mismo nodo que la otra.' },
    { tipo: 'transforma', desde: 'suma', hacia: 'siete', explicacion: 'Una sola vez.' },
    { tipo: 'alimenta', desde: 'siete', hacia: 'multiplicacion', explicacion: 'Llega por las dos flechas.' },
    {
      tipo: 'equivale',
      desde: 'indireccion',
      hacia: 'siete',
      explicacion: 'Las dos son maneras de dejar el resultado donde estaba la cuenta.',
    },
  ],
  recorridos: [
    {
      id: 'tres-pasos',
      titulo: 'Tres pasos',
      pasos: [
        { pieza: 'raiz', texto: 'Alguien pide el valor de `cuadrado(3 + 4)`. La suma se queda como está.' },
        {
          pieza: 'multiplicacion',
          texto: 'La raíz pasa a ser una multiplicación con dos flechas al mismo nodo.',
        },
        { pieza: 'suma', texto: 'Para multiplicar hay que saber cuánto vale. Se calcula.' },
        { pieza: 'siete', texto: 'El 7 se escribe encima de la suma. El otro `x` ya lo tiene hecho.' },
        { pieza: 'raiz', texto: '7 por 7. La raíz pasa a ser 49.' },
      ],
    },
  ],
};

export default lamina;
