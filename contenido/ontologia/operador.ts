import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'operador',
  nombre: 'operador',
  ingles: 'operator',
  variantes: ['operadores', 'operator'],
  necesidad:
    'Sumar, comparar o buscar un elemento son cosas que se hacen a todas horas. Escribirlas como llamadas a funciones llenaría el programa de nombres y paréntesis.',
  definicion:
    'Signo o palabra que combina uno o varios valores y da otro, como `+`, `==`, `&` o `sizeof`. Los valores que recibe se llaman operandos.',
  frontera:
    'El mismo signo puede ser varios operadores. `*` multiplica si tiene un valor a cada lado y sigue una dirección si solo lo tiene detrás. En una declaración, el `*` no es ningún operador.',
  falsosAmigos: [
    {
      palabra: 'operando',
      idioma: 'es',
      aclaracion: 'El operador es el signo. Los operandos son los valores a los que se aplica.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Los que hay son los que hay. No se pueden inventar otros ni cambiar lo que hacen.',
    },
    cpp: {
      como: 'Se les puede dar significado para tipos propios. `a + b` puede sumar vectores o unir textos.',
    },
    java: {
      como: 'Como en C, sin los de punteros. `+` también une textos, y nadie más puede ampliarlos.',
    },
    python: {
      como: 'Cada uno llama a un método con nombre reservado. `a + b` acaba llamando a `__add__`.',
    },
    rust: {
      como: 'Cada uno corresponde a un rasgo, como `Add`, y un tipo propio puede cumplirlo.',
    },
    cuda: {
      como: 'Los de C++.',
    },
  },
  vecinos: [
    {
      termino: 'expresion',
      vinculo: 'parte-de',
      explicacion: 'Un operador con sus operandos forma una expresión.',
    },
  ],
  citas: [
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§6.5',
    },
    {
      recurso: '07-spec-2023-wg21-cpp23-n4950',
      lugar: '§12.4',
    },
  ],
});
