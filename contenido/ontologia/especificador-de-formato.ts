import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'especificador-de-formato',
  nombre: 'especificador de formato',
  ingles: 'conversion specification',
  variantes: ['especificador de formato', 'especificadores de formato', 'conversion specifier'],
  necesidad:
    'Un 17 guardado en la memoria son unos bytes, y hay muchas maneras de escribirlo, en decimal, en hexadecimal, con seis cifras. Quien imprime tiene que decir cuál quiere.',
  definicion:
    'Trozo del texto de formato, que en C empieza por `%`, y que dice de qué tipo es el dato que toca escribir y cómo se escribe.',
  frontera:
    'En C el formato y los datos van por separado, y al ejecutarse nadie comprueba que casen. Si no casan, es [[comportamiento-indefinido|comportamiento indefinido]], y el único que puede avisar es el compilador.',
  falsosAmigos: [
    {
      palabra: '%',
      idioma: 'es',
      aclaracion:
        'Entre dos números, `%` da el resto de la división. Dentro del texto de `printf` empieza un especificador.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Los usan `printf` y su familia. La norma llama especificador solo a la letra, y especificación de conversión al conjunto.',
      codigo: 'printf("%d %.2f %s\\n", 17, 4.25, "hola");',
    },
    cpp: {
      como: 'Funciona `printf`. Desde C++20, `std::format` usa llaves y comprueba los tipos al compilar.',
      codigo: 'std::format("{} {:.2f}", 17, 4.25);',
    },
    java: {
      como: '`String.format` los toma de C. Si el tipo no casa, lanza una excepción al ejecutarse.',
    },
    python: {
      como: 'Las cadenas con `f` llevan el dato y su formato juntos.',
      codigo: 'f"{media:.2f}"',
    },
    rust: {
      como: 'Van entre llaves, y la macro `println!` comprueba al compilar que hay un dato para cada una.',
      codigo: 'println!("{:.2}", media);',
    },
    cuda: {
      como: '`printf` funciona dentro de un kernel, con casi los mismos especificadores que en C. El texto sale cuando la CPU recoge lo escrito.',
    },
  },
  vecinos: [
    {
      termino: 'argumento',
      vinculo: 'presupone',
      explicacion: 'Cada especificador se lleva el siguiente argumento de la llamada.',
    },
  ],
  citas: [
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§7.23.6.1, párr. 4 y 8',
    },
  ],
});
