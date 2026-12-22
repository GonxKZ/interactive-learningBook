import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'conversion-explicita',
  nombre: 'conversión explícita',
  ingles: 'cast',
  variantes: ['conversión explícita', 'conversiones explícitas'],
  necesidad:
    'El compilador convierte unos tipos en otros por su cuenta, y a veces en el momento que no conviene. Para que 17 entre 4 dé 4,25 hay que convertir uno de los números antes de dividir.',
  definicion:
    'Operación que toma un valor y da el valor correspondiente de otro tipo, porque quien programa lo ha escrito. En C se pone el tipo entre paréntesis delante, como en `(double)suma`.',
  frontera:
    'No cambia la variable, da un valor nuevo. Tampoco garantiza que quepa, así que pasar un número con decimales a entero tira los decimales, y si la parte entera no cabe en el tipo de destino, C no dice qué sale. Con punteros es otra cosa, porque lo que cambia es cómo se leen los mismos bytes.',
  falsosAmigos: [
    {
      palabra: 'moldear',
      idioma: 'es',
      aclaracion:
        'Hay libros que traducen *cast* por moldear. El valor de partida no se toca, así que aquí se dice convertir.',
    },
  ],
  lenguajes: {
    c: {
      como: '`(tipo)valor` sirve para todo, y no distingue las conversiones inofensivas de las peligrosas.',
      codigo: 'double media = (double)suma / n;',
    },
    cpp: {
      como: 'Admite la forma de C, pero tiene cuatro con nombre para que se vea qué se pretende. La corriente es `static_cast`.',
      codigo: 'double media = static_cast<double>(suma) / n;',
    },
    java: {
      como: 'Se escribe como en C. Un `double` demasiado grande se queda en el `int` mayor, siempre igual.',
    },
    python: {
      como: 'Se llama al tipo como si fuera una función, `float(suma)`. Aquí ni siquiera hace falta, porque `/` ya da decimales.',
    },
    rust: {
      como: 'Se escribe `suma as f64`. Un número con decimales que no cabe en el entero se queda en el valor más cercano. Entre enteros se recorta, y `300i32 as u8` da 44.',
    },
    cuda: {
      como: 'Las de C++. De `float` a `int` y de vuelta son instrucciones que la GPU tiene hechas.',
    },
  },
  vecinos: [
    {
      termino: 'operador',
      vinculo: 'es-un',
      explicacion: 'En C es un operador, con más precedencia que el producto y la suma.',
    },
  ],
  citas: [
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§6.5.5 y §6.3.1.4',
    },
    {
      recurso: '07-spec-2023-wg21-cpp23-n4950',
      lugar: '§7.6.1.9',
    },
  ],
});
