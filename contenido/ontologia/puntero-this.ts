import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'puntero-this',
  nombre: 'puntero this',
  ingles: 'this pointer',
  variantes: ['this pointer', 'el puntero `this`'],
  necesidad:
    'Una función de la clase existe una sola vez y trabaja con miles de objetos. En cada llamada tiene que saber con cuál.',
  definicion:
    'Dentro de una función miembro no estática, [[puntero]] al [[objeto]] con el que se la ha llamado. Escribir `den_` dentro de ella es escribir `this->den_`. En una función `const` apunta a un objeto que no se puede cambiar.',
  frontera:
    '`this` no es una variable. No se le puede asignar ni se puede tomar su dirección. Si el compilador mete la función dentro de quien la llama, puede no quedar ningún puntero en el ejecutable. Una función estática no lo tiene, y una con el objeto como parámetro explícito, tampoco.',
  falsosAmigos: [
    {
      palabra: 'self',
      idioma: 'en',
      aclaracion:
        'En Python y en Rust es un parámetro que se escribe en la lista y al que se le podría dar otro sentido. En C++ el compilador lo pone sin que se vea.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se escribe a mano, como primer parámetro.',
      codigo: 'int fraccion_de(const struct fraccion *esta, int total);',
    },
    cpp: {
      como: 'Lo añade el compilador a cada función miembro.',
      codigo: 'int de(int total) const { return total * this->num_ / this->den_; }',
    },
    java: {
      como: '`this` es una referencia al objeto, y nunca es `null`. En la máquina virtual llega en la variable local 0.',
    },
    python: {
      como: 'Es el primer parámetro, que por costumbre se llama `self`. `f.de(1000)` equivale a `Fraccion.de(f, 1000)`.',
    },
    rust: {
      como: 'Es el primer parámetro, y dice qué se puede hacer con el objeto. `&self` lo lee, `&mut self` lo cambia y `self` se queda con él.',
    },
    cuda: {
      como: 'Una lambda creada en una función miembro captura `this`, que es una dirección de la CPU. Para usarla en la GPU se copia el objeto entero con `[*this]`.',
    },
  },
  vecinos: [
    {
      termino: 'puntero',
      vinculo: 'es-un',
      explicacion: 'Lleva una dirección como los demás, y se puede guardar, comparar o devolver.',
    },
    {
      termino: 'convencion-de-llamada',
      vinculo: 'presupone',
      explicacion:
        'Ella dice en qué registro viaja. En Linux sobre x86-64 es `rdi`, el del primer argumento.',
    },
    {
      termino: 'miembro-estatico',
      vinculo: 'se-distingue-de',
      explicacion: 'Las funciones estáticas se llaman sin objeto, y por eso no lo reciben.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.5.2, párr. 1 a 3' },
    { recurso: '06-2026-itanium-cxx-abi', lugar: '§3.1.2.1' },
  ],
});
