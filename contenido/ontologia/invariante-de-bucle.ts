import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'invariante-de-bucle',
  nombre: 'invariante de bucle',
  ingles: 'loop invariant',
  variantes: ['invariantes de bucle', 'loop invariants'],
  necesidad:
    'No se sabe cuántas vueltas dará un bucle, así que no se pueden mirar una por una. Hace falta algo que valga para todas.',
  definicion:
    'Una afirmación que es verdad antes de la primera vuelta y que cada vuelta conserva. Al acabar el bucle sigue siendo verdad, y junto con lo que se sabe de por qué ha acabado da el resultado.',
  frontera:
    'Que sea verdad en todas las vueltas no basta. Tiene que poder demostrarse una vuelta sabiendo solo la afirmación, y al final tiene que servir para lo que se quería. A mitad de una vuelta puede ser falsa.',
  falsosAmigos: [
    {
      palabra: 'loop-invariant code',
      idioma: 'en',
      aclaracion: 'Es una cuenta que da lo mismo en todas las vueltas, y que un compilador saca del bucle.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'invariante',
      vinculo: 'es-un',
      explicacion:
        'Lo que se conserva aquí es una afirmación, y lo que la pone a prueba, una vuelta del bucle.',
    },
    {
      termino: 'triple-de-hoare',
      vinculo: 'presupone',
      explicacion: 'Que una vuelta lo conserve es un triple con la misma afirmación a los dos lados.',
    },
  ],
  citas: [{ recurso: '06-1969-hoare-axiomatic-basis-computer-programming', lugar: '§3.4, pág. 578' }],
});
