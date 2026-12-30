import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'polimorfismo-de-inclusion',
  nombre: 'polimorfismo de inclusión',
  ingles: 'inclusion polymorphism',
  variantes: ['polimorfismo por inclusión', 'polimorfismo de subtipos'],
  necesidad:
    'Una función que dibuja figuras tiene que aceptar círculos, cuadrados y lo que alguien invente el año que viene, sin volver a compilarse.',
  definicion:
    'El que aparece cuando un valor pertenece a varios tipos a la vez, unos dentro de otros. Un `Perro` es también un `Animal`, y vale donde se pida cualquiera de los dos.',
  frontera:
    'Hay un solo cuerpo de función para todos los tipos, igual que en el paramétrico. La diferencia es que aquí los tipos están ordenados, y la función solo sabe lo que promete el de arriba.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'Se imita poniendo una `struct` como primer miembro de otra y moldeando el puntero.' },
    cpp: {
      como: 'Con herencia pública, a través de una referencia o de un puntero.',
      codigo: 'void dibujar(Figura const& f);',
    },
    java: {
      como: 'Con herencia y con interfaces. Todas las variables de clase funcionan así.',
      codigo: 'void dibujar(Figura f)',
    },
    python: {
      como: 'La herencia sirve para reutilizar código. Para aceptar un objeto no hace falta que herede de nada.',
    },
    rust: {
      como: 'No hay herencia de datos. Lo más cercano es un objeto de rasgo.',
      codigo: 'fn dibujar(f: &dyn Figura)',
    },
    cuda: {
      como: 'Como en C++. Un objeto con funciones virtuales creado en la CPU no se puede usar en la GPU.',
    },
  },
  vecinos: [
    { termino: 'polimorfismo', vinculo: 'es-un', explicacion: 'Una de las dos ramas del universal.' },
    {
      termino: 'subtipado',
      vinculo: 'se-implementa-con',
      explicacion: 'Los tipos contenidos unos en otros son los subtipos.',
    },
  ],
  citas: [{ recurso: '05-1985-cardelli-wegner-on-understanding-types-polymorphism', lugar: '§1.3, pág. 5' }],
});
