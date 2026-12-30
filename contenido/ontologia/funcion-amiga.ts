import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'funcion-amiga',
  nombre: 'función amiga',
  ingles: 'friend function',
  variantes: ['funciones amigas', 'clase amiga', 'clases amigas', 'friend functions', 'friend class'],
  necesidad:
    'Dos clases que trabajan juntas pueden necesitar algo que el resto del programa no debe tocar. Hacerlo público para que una lo use se lo da a todos.',
  definicion:
    'Función, o clase, que otra clase nombra con `friend` en su declaración para que pueda usar sus miembros privados sin ser miembro de ella.',
  frontera:
    'La amistad la concede la clase que se deja mirar. No se hereda y no pasa a las amigas de la amiga. Se da a todos los miembros privados de una vez, sin poder elegir cuáles.',
  falsosAmigos: [
    {
      palabra: 'miembro',
      idioma: 'es',
      aclaracion:
        'Una amiga no es de la clase aunque se escriba dentro de sus llaves. No recibe `this`, y hay que darle el objeto como a cualquier otra función.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay miembros privados, así que no hay a quién darle permiso.' },
    cpp: {
      como: 'Una declaración con `friend` dentro de la clase que da el permiso.',
      codigo: 'class Particula {\n    friend class Caja;\n    explicit Particula(int numero);\n};',
    },
    java: {
      noExiste:
        'Lo más cercano es no poner nada delante del miembro, y entonces lo pueden usar todas las clases del mismo paquete.',
    },
    python: { noExiste: 'No hay control de acceso que saltarse.' },
    rust: {
      noExiste: 'La frontera es el módulo. Lo que está en el mismo módulo ya puede ver los campos privados.',
    },
    cuda: { como: 'Es la de C++, con las mismas reglas.' },
  },
  vecinos: [
    {
      termino: 'control-de-acceso',
      vinculo: 'presupone',
      explicacion: 'Es una excepción a sus reglas, y sin ellas no tendría sentido.',
    },
    {
      termino: 'encapsulacion',
      vinculo: 'se-distingue-de',
      explicacion:
        'Cada amiga alarga la lista de quien puede romper la invariante, aunque la lista sigue estando escrita en un sitio.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.8.4, párr. 1 y 10' }],
});
