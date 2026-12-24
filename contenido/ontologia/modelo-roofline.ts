import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'modelo-roofline',
  nombre: 'modelo de tejado',
  ingles: 'Roofline model',
  variantes: ['Roofline', 'modelo Roofline', 'línea de tejado', 'roofline'],
  necesidad:
    'Decir que un bucle hace dos operaciones por ciclo no aclara si es poco. Depende de lo que la memoria pueda traerle y de lo que el núcleo pueda calcular.',
  definicion:
    'Un gráfico con lo más que puede rendir una máquina según cuántas operaciones haga un programa con cada byte. Primero sube en línea recta, porque limita la memoria, y desde un punto es plano, porque limita el cálculo.',
  frontera:
    'Da un máximo y no una predicción. Un programa puede quedarse muy por debajo por motivos que el gráfico no conoce, como un salto mal adivinado o una cadena de operaciones que se esperan.',
  falsosAmigos: [
    {
      palabra: 'ceiling',
      idioma: 'en',
      aclaracion:
        'El tejado, *roof*, es lo más que da la máquina. Los techos, *ceilings*, son líneas más bajas, lo más que se consigue sin una mejora concreta.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'intensidad-aritmetica',
      vinculo: 'presupone',
      explicacion: 'Con ella se coloca cada programa en el eje horizontal.',
    },
    {
      termino: 'ancho-de-banda',
      vinculo: 'presupone',
      explicacion: 'Da la parte inclinada del tejado.',
    },
    {
      termino: 'roofline-jerarquico',
      vinculo: 'se-distingue-de',
      explicacion: 'El jerárquico pone una línea por cada nivel de caché, y no solo la de la memoria.',
    },
  ],
  citas: [{ recurso: 'williams-waterman-patterson-2008-roofline', lugar: '§3 y §4, pp. 3 y 4 del PDF' }],
});
