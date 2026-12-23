import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'promocion',
  nombre: 'promoción a la generación vieja',
  ingles: 'promotion',
  variantes: ['promocionar', 'promocionado', 'promocionados', 'tenuring', 'promotion'],
  necesidad:
    'Un objeto que dura se copiaría en cada recogida de lo nuevo mientras viviera, y el trabajo no serviría de nada.',
  definicion:
    'Pasar a la zona de los objetos viejos uno que ha seguido vivo en varias recogidas de la zona nueva.',
  frontera:
    'Depende de cuántas recogidas ha pasado el objeto y del sitio que quede, y no de lo que se vaya a usar después. Si muere al poco de pasar, se queda ocupando hasta que se recoja lo viejo.',
  falsosAmigos: [
    {
      palabra: 'promoción',
      idioma: 'es',
      aclaracion:
        'En C se llama igual a convertir un entero pequeño en `int` antes de operar. Las dos no tienen nada que ver.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'hipotesis-generacional',
      vinculo: 'presupone',
      explicacion: 'Se espera que quien ha durado un rato vaya a durar más.',
    },
    {
      termino: 'promocion-entera',
      vinculo: 'se-distingue-de',
      explicacion: 'Esa es de los números de C y comparte solo el nombre.',
    },
  ],
  citas: [
    { recurso: '09-1984-ungar-generation-scavenging', lugar: '§8.1 y §8.4, PDF pp. 5 y 6' },
    { recurso: '09-2026-hotspot-gc-tuning-guide-se25', lugar: 'cap. 3, PDF p. 17' },
  ],
});
