import type { Lamina } from '#dominio/anatomia/lamina.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });
const abi = (lugar: string) => ({ recurso: 'system-v-2025-amd64-psabi', lugar });

const lamina: Lamina = {
  id: 'lam-envoltorio-fuerte',
  titulo: 'Un `IdUsuario` entra en una función',
  pregunta: '¿Por dónde viaja un entero envuelto en una `struct`, y qué cambia si se le añade un destructor?',
  omite: [
    'Lo que hace quien llama antes y después. Solo se ve la función por dentro.',
    'Los programas sin optimizar. Ahí el envoltorio cuesta una llamada al constructor.',
    'Los demás sistemas. Es lo que pide la ABI de Linux en x86-64, y en otro sitio las reglas son otras.',
  ],
  fuentes: [abi('§3.2.3'), cpp23('§6.7.7, párr. 3 y nota 4')],
  piezas: [
    {
      id: 'fuente',
      padre: null,
      nombre: 'Lo que está escrito',
      categoria: 'norma',
      queEs: 'La función `siguiente`, que recibe un `IdUsuario` y devuelve otro con uno más.',
      porQue: 'Es el mismo texto en los dos casos. Lo que cambia es la `struct`.',
    },
    {
      id: 'fuente/struct',
      padre: 'fuente',
      nombre: 'La `struct`',
      categoria: 'norma',
      queEs: 'Un tipo con un `int` dentro. Mide 4 bytes, los del `int`.',
      porQue:
        'El compilador la separa de las demás. En el programa compilado no queda nada de esa separación.',
      sinElla: 'Con un `int` a secas, la función admitiría cualquier número.',
      capitulo: 'structs-por-dentro',
    },
    {
      id: 'fuente/destructor',
      padre: 'fuente',
      nombre: 'El destructor',
      ingles: 'destructor',
      categoria: 'norma',
      queEs: '`~IdUsuario() {}`. Es la función que se ejecuta cuando el objeto deja de existir.',
      porQue:
        'Aunque esté vacío, lo ha escrito alguien, y para el compilador deja de ser trivial. El objeto tiene que estar en un sitio de la memoria.',
      sinElla: 'El objeto puede viajar en un registro.',
      detalle: ['Con `~IdUsuario() = default;` dentro de la clase sigue siendo trivial y no cambia nada.'],
      capitulo: 'raii',
      cita: cpp23('§6.7.7, párr. 3'),
    },
    {
      id: 'registro',
      padre: null,
      nombre: 'Por un registro',
      categoria: 'abi',
      queEs: 'El camino corto. El número entra en un registro y sale en otro.',
      porQue: 'Los bytes de la `struct` se clasifican como los de su miembro, y un `int` va en un registro.',
      cita: abi('§3.2.3, clasificación, regla 4'),
    },
    {
      id: 'registro/entra',
      padre: 'registro',
      nombre: '`edi`',
      categoria: 'abi',
      queEs: 'Trae el entero que hay dentro del `IdUsuario`.',
      porQue:
        'Es el registro del primer argumento, para un `int` y para una `struct` que solo lleva un `int`.',
      termino: 'registro',
      cita: abi('§3.2.3, «Passing», regla 2'),
    },
    {
      id: 'registro/suma',
      padre: 'registro',
      nombre: '`lea eax, [rdi+1]`',
      categoria: 'observacion',
      queEs: 'Suma uno y deja el resultado en `eax`.',
      porQue: 'Con un `int` sale exactamente esta instrucción.',
    },
    {
      id: 'registro/sale',
      padre: 'registro',
      nombre: '`eax`',
      categoria: 'abi',
      queEs: 'Lleva el entero del `IdUsuario` que se devuelve.',
      porQue: 'Es el registro de los resultados enteros.',
      cita: abi('§3.2.3, «Returning of Values», regla 3'),
    },
    {
      id: 'memoria',
      padre: null,
      nombre: 'Por la memoria',
      categoria: 'abi',
      queEs: 'El camino largo. Entran dos direcciones, la de donde leer y la de donde escribir.',
      porQue:
        'Un objeto con destructor propio tiene que tener la misma dirección para quien llama y para la función, y un registro no tiene dirección.',
      cita: abi('§3.2.3, clasificación, regla 2 y nota 17'),
    },
    {
      id: 'memoria/origen',
      padre: 'memoria',
      nombre: '`rsi`',
      categoria: 'abi',
      queEs: 'La dirección del `IdUsuario` que se recibe.',
      porQue: 'El primer registro ya está ocupado por la dirección del resultado, así que pasa al segundo.',
      cita: abi('§3.2.3, clasificación, regla 2'),
    },
    {
      id: 'memoria/destino',
      padre: 'memoria',
      nombre: '`rdi`',
      categoria: 'abi',
      queEs:
        'La dirección donde hay que construir el resultado. En el programa no está escrita en ningún sitio.',
      porQue: 'Quien llama reserva el sitio y le pasa a la función dónde está.',
      cita: abi('§3.2.3, «Returning of Values», regla 2'),
    },
    {
      id: 'memoria/instrucciones',
      padre: 'memoria',
      nombre: 'Leer, sumar, escribir y devolver la dirección',
      categoria: 'observacion',
      queEs: 'Cuatro instrucciones donde antes había una.',
      porQue: 'Hay que traer el número de la memoria y volver a dejarlo en ella.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'fuente/destructor',
      hacia: 'memoria',
      explicacion: 'Si está escrito, el objeto pasa por la memoria.',
    },
    {
      tipo: 'alimenta',
      desde: 'fuente/struct',
      hacia: 'registro/entra',
      explicacion: 'Sus 4 bytes llegan en la mitad baja del registro.',
    },
    {
      tipo: 'alimenta',
      desde: 'registro/entra',
      hacia: 'registro/suma',
      explicacion: 'Es el número al que se le suma uno.',
    },
    {
      tipo: 'alimenta',
      desde: 'registro/suma',
      hacia: 'registro/sale',
      explicacion: 'El resultado queda ya donde tiene que estar.',
    },
    {
      tipo: 'alimenta',
      desde: 'memoria/origen',
      hacia: 'memoria/instrucciones',
      explicacion: 'De ahí se lee el número.',
    },
    {
      tipo: 'alimenta',
      desde: 'memoria/instrucciones',
      hacia: 'memoria/destino',
      explicacion: 'Allí se escribe el resultado.',
    },
  ],
  recorridos: [
    {
      id: 'en-un-registro',
      titulo: 'Sin destructor',
      pasos: [
        { pieza: 'fuente/struct', texto: 'La `struct` solo lleva un `int`.' },
        { pieza: 'registro/entra', texto: 'Llega en `edi`, como llegaría el `int`.' },
        { pieza: 'registro/suma', texto: 'Una instrucción suma uno.' },
        { pieza: 'registro/sale', texto: 'El resultado sale en `eax`.' },
      ],
    },
    {
      id: 'por-la-memoria',
      titulo: 'Con un destructor vacío',
      pasos: [
        { pieza: 'fuente/destructor', texto: 'Alguien escribe `~IdUsuario() {}`.' },
        { pieza: 'memoria/origen', texto: 'Ya no llega el número. Llega la dirección de donde está.' },
        { pieza: 'memoria/instrucciones', texto: 'Se lee, se suma uno y se escribe.' },
        { pieza: 'memoria/destino', texto: 'El resultado va al sitio que había reservado quien llama.' },
      ],
    },
  ],
};

export default lamina;
