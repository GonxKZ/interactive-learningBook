import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'nombre-dependiente',
  nombre: 'nombre dependiente',
  ingles: 'dependent name',
  variantes: ['nombres dependientes', 'nombre que depende'],
  necesidad:
    'Una plantilla se lee antes de saber con qué se va a rellenar, y hay nombres de los que en ese momento no se puede decir si son un tipo, un valor o una función.',
  definicion:
    'Un nombre, dentro de una [[plantilla]], cuyo significado cambia con los argumentos que se le den, como `T::algo` o como `f` en `f(x)` cuando `x` es de tipo `T`. Se busca, entero o en parte, al rellenar la plantilla.',
  frontera:
    'Que lleve la `T` por dentro no basta. Los miembros de la propia clase que se está escribiendo se conocen ya, y `Pila::Datos` dentro de `Pila<T>` no necesita ninguna aclaración.',
  falsosAmigos: [
    {
      palabra: 'dependency',
      idioma: 'en',
      aclaracion: 'No tiene que ver con las bibliotecas de las que depende un programa.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No tiene plantillas.' },
    cpp: {
      como: 'Si es un tipo se avisa con `typename`, y si es una plantilla, con `template`.',
      codigo: 'typename T::value_type x;\ny.template get<0>();',
    },
    java: { noExiste: 'Un tipo genérico se comprueba al declararlo, con la cota que se le haya puesto.' },
    python: { noExiste: 'Todos los nombres se buscan al ejecutar.' },
    rust: {
      noExiste:
        'Lo que hay dentro de un parámetro sale del rasgo que se le ha pedido, y se conoce al leer la función.',
    },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    { termino: 'parametro-de-plantilla', vinculo: 'presupone', explicacion: 'Es de lo que depende.' },
    { termino: 'nombre', vinculo: 'es-un', explicacion: 'Es un nombre al que todavía le falta un dato.' },
  ],
  citas: [
    { recurso: '08-spec-2026-eel-temp-res', lugar: 'párrs. 4 y 5' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.8.3' },
  ],
});
