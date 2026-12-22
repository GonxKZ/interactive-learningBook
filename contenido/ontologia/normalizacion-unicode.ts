import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'normalizacion-unicode',
  nombre: 'normalización de Unicode',
  ingles: 'Unicode normalization',
  variantes: ['normalización', 'normalizar', 'NFC', 'NFD'],
  necesidad:
    'La misma «é» se puede escribir con un punto de código o con dos. En pantalla no se distinguen, y al comparar los bytes salen textos distintos.',
  definicion:
    'Reescribir un texto para que cada carácter que admite varias escrituras quede siempre en la misma. La forma NFC junta letra y acento si existe un [[punto-de-codigo|punto de código]] que los lleve, y la NFD los separa.',
  frontera:
    'No iguala mayúsculas y minúsculas, ni quita acentos, ni junta letras parecidas de alfabetos distintos. La «a» latina y la «а» rusa siguen siendo dos.',
  falsosAmigos: [
    {
      palabra: 'normalización',
      idioma: 'es',
      aclaracion:
        'En las bases de datos es otra cosa, repartir los datos en tablas para no repetirlos. Y en coma flotante, elegir el exponente que deja un 1 delante.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'La biblioteca estándar no la trae. Se usa una biblioteca aparte, como ICU.' },
    cpp: { noExiste: 'La biblioteca estándar no la trae.' },
    java: { como: '`java.text.Normalizer`.', codigo: 'Normalizer.normalize(texto, Normalizer.Form.NFC)' },
    python: { como: 'El módulo `unicodedata`.', codigo: "unicodedata.normalize('NFC', texto)" },
    rust: { noExiste: 'No está en la biblioteca estándar. La trae el paquete `unicode-normalization`.' },
    cuda: { noExiste: 'No tiene sentido en la GPU.' },
  },
  vecinos: [
    {
      termino: 'punto-de-codigo',
      vinculo: 'presupone',
      explicacion: 'Cambia qué puntos de código forman el texto.',
    },
    {
      termino: 'utf-8',
      vinculo: 'se-distingue-de',
      explicacion: 'UTF-8 escribe lo que le den, y dos textos sin normalizar dan bytes distintos.',
    },
  ],
  citas: [
    { recurso: 'yergeau-2003-rfc3629-utf8', lugar: '§10' },
    { recurso: 'pike-thompson-1993-utf8-plan9', lugar: 'pág. 3' },
  ],
});
