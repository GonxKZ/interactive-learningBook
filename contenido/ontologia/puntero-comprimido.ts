import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'puntero-comprimido',
  nombre: 'puntero comprimido',
  ingles: 'compressed pointer',
  variantes: ['punteros comprimidos', 'referencia comprimida', 'referencias comprimidas', 'compressed oops'],
  necesidad:
    'Al pasar de 32 a 64 bits, cada dirección dobla su tamaño. Un programa hecho de objetos que llevan a otros gasta más memoria sin guardar nada nuevo.',
  definicion:
    'Una [[direccion|dirección]] guardada en menos bytes de los que tiene, porque se sabe que unos bits son cero o iguales para todas. Para usarla se deshace la cuenta. Dentro de los objetos, HotSpot guarda las referencias en cuatro bytes, divididas entre ocho.',
  frontera:
    'Deja de poder usarse cuando la memoria es mayor que lo que se alcanza con ese truco. En HotSpot, con objetos en múltiplos de ocho, el límite está un poco por debajo de 32 GB de montón.',
  falsosAmigos: [
    {
      palabra: 'data compression',
      idioma: 'en',
      aclaracion:
        'Un compresor de archivos busca lo que se repite, y lo que ocupa el resultado depende de los datos. Aquí todas ocupan cuatro bytes, y volver atrás es multiplicar y sumar.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'referencia',
      vinculo: 'alternativa-a',
      explicacion: 'Es una manera de guardar una referencia. La otra es la dirección entera, en ocho bytes.',
    },
    {
      termino: 'alineacion',
      vinculo: 'presupone',
      explicacion: 'Se puede dividir entre ocho sin perder nada porque ningún objeto empieza en otro sitio.',
    },
  ],
  citas: [{ recurso: '09-2019-shipilev-quark-23-compressed-references', lugar: '«Zero-Based Mode»' }],
});
