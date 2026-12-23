import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'parametro-explicito-de-objeto',
  nombre: 'parámetro explícito de objeto',
  ingles: 'explicit object parameter',
  variantes: [
    'parámetro de objeto explícito',
    'objeto explícito',
    'deducing this',
    'explicit object member function',
  ],
  necesidad:
    'Quieres una función que devuelva algo de un objeto para mirarlo, para cambiarlo y para llevárselo. Detrás de los paréntesis se pone un calificador distinto en cada caso, y el cuerpo se copia tres o cuatro veces.',
  definicion:
    'Primer parámetro de una función miembro cuando se escribe con `this` delante. Recibe el objeto de la izquierda del punto, con el nombre y el tipo que se le ponga: por referencia, por valor o con un tipo que se deduzca de la llamada.',
  frontera:
    'La función se sigue llamando con un objeto y un punto, y no es estática. Dentro de ella no hay `this`, y para usar un miembro hay que nombrar el objeto. No puede ser virtual.',
  falsosAmigos: [
    {
      palabra: 'deducing this',
      idioma: 'en',
      aclaracion:
        'Es como llama todo el mundo a la propuesta, P0847. No hace falta deducir nada: `this const Punto &yo` tiene su tipo escrito.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Todas son así. El objeto es un parámetro más y no hay otra forma de escribirlo.',
      codigo: 'int suma(const struct punto *yo);',
    },
    cpp: {
      como: 'Desde C++23. Va el primero, y al llamar no se escribe.',
      codigo: 'int suma(this const Punto &yo) { return yo.x + yo.y; }',
    },
    java: {
      como: 'Se puede escribir `this` como primer parámetro, con su tipo, y solo sirve para colgarle anotaciones.',
      codigo: 'int suma(Punto this) { return this.x + this.y; }',
    },
    python: {
      como: 'Es la única forma. El primer parámetro de un método recibe el objeto, y se suele llamar `self`.',
      codigo: 'def suma(self): return self.x + self.y',
    },
    rust: {
      como: 'El primer parámetro dice cómo se recibe el objeto: `&self`, `&mut self` o `self`.',
      codigo: 'fn suma(&self) -> i32 { self.x + self.y }',
    },
    cuda: {
      como: 'Depende de la edición de C++ que admita el compilador de CUDA que se use. La idea es la misma que en C++.',
    },
  },
  vecinos: [
    {
      termino: 'puntero-this',
      vinculo: 'alternativa-a',
      explicacion:
        'Los dos dicen con qué objeto se ha llamado. Este tiene nombre, puede llegar por valor y deja deducir el tipo.',
    },
    {
      termino: 'calificador-cv',
      vinculo: 'se-distingue-de',
      explicacion: 'El `const` que iba detrás de los paréntesis pasa a estar en el tipo de este parámetro.',
    },
    {
      termino: 'funcion-virtual',
      vinculo: 'se-distingue-de',
      explicacion: 'Una función con este parámetro no se puede declarar virtual.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.3.4.6, párr. 6 a 8' },
    { recurso: '07-paper-2021-azman-revzin-p0847r7-deducing-this', lugar: '§4.2' },
  ],
});
