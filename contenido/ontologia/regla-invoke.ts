import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'regla-invoke',
  nombre: 'INVOKE',
  ingles: 'INVOKE',
  variantes: ['regla INVOKE', 'reglas de INVOKE'],
  necesidad:
    'A una función se la llama con `f(x)` y a un puntero a miembro, con `(x.*f)()`. Una biblioteca que recibe cualquiera de los dos tiene que poder escribirlo de una sola manera.',
  definicion:
    'La operación con la que la norma de C++ dice qué es llamar a algo con unos argumentos. Tiene siete casos. Seis son para los punteros a miembro y el último, para todo lo demás.',
  frontera:
    'La norma la escribe en mayúsculas para explicarse, y no se puede usar en un programa. Lo que se usa es `std::invoke`, que hace eso mismo.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'Solo hay una manera de llamar.' },
    cpp: { como: '`std::invoke`, desde C++17.', codigo: 'std::invoke(&Persona::edad, ana);' },
    java: {
      noExiste:
        '`Persona::edad` se convierte en un objeto al escribirla, y después se usa como cualquier otro.',
    },
    python: {
      noExiste: 'Todo se llama con paréntesis. `Persona.saludar(ana)` pasa el objeto como primer argumento.',
    },
    rust: { noExiste: '`Persona::saludar` es una función corriente, y se llama con el objeto delante.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    { termino: 'puntero-a-miembro', vinculo: 'presupone', explicacion: 'Seis de los siete casos son suyos.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§22.10.4, párr. 1, y §22.10.5' }],
});
