import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'elision-de-tiempos-de-vida',
  nombre: 'elisión de tiempos de vida',
  ingles: 'lifetime elision',
  variantes: ['elisión', 'reglas de elisión', 'lifetime elision'],
  necesidad:
    'Una función que recibe una sola referencia y devuelve otra la ha sacado casi seguro de la que recibió. Obligar a escribirlo en cada firma llenaría los programas de apóstrofos que no dicen nada.',
  definicion:
    'Reglas con las que el compilador completa los [[tiempo-de-vida|tiempos de vida]] que faltan en una firma. Cada referencia que entra recibe un nombre distinto. Lo que se devuelve lleva el de la única que entra o, en un método, el de `self`. Si no hay ni lo uno ni lo otro, es un error.',
  frontera:
    'Solo mira la firma. No lee el cuerpo para adivinar qué se devuelve, y por eso puede elegir uno que no convenga. Dentro de las funciones no hace falta, porque ahí el compilador lo calcula todo.',
  falsosAmigos: [
    {
      palabra: 'elisión',
      idioma: 'es',
      aclaracion:
        'En C++, la elisión de copias es no llegar a hacer una copia. Aquí lo que se omite es texto, y el programa es el mismo.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay tiempos de vida que completar.' },
    cpp: { noExiste: 'No hay tiempos de vida que completar.' },
    java: { noExiste: 'No hay tiempos de vida que completar.' },
    python: { noExiste: 'No hay tiempos de vida que completar.' },
    rust: {
      como: 'Se aplica en las firmas de funciones y métodos y en las cabeceras de `impl`.',
      codigo:
        "fn recortar(texto: &str) -> &str\n// es lo mismo que\nfn recortar<'a>(texto: &'a str) -> &'a str",
    },
    cuda: { noExiste: 'No hay tiempos de vida que completar.' },
  },
  vecinos: [
    {
      termino: 'tiempo-de-vida',
      vinculo: 'presupone',
      explicacion: 'Pone los nombres que no se han escrito.',
    },
  ],
  citas: [
    { recurso: '10-2014-rfc-0141-lifetime-elision', lugar: '«The rules»' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Lifetime elision in functions»' },
  ],
});
