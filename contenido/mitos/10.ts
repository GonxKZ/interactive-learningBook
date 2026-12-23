import { definirMito } from '#dominio/mitos/mito.ts';

export default definirMito({
  id: 10,
  creencia: 'En Java los números se pasan por valor, y los objetos, por referencia.',
  porQueConvence:
    'Basta con un programa de tres líneas para verlo. Un método cambia un campo del objeto que recibe y el cambio está ahí cuando vuelve. Con un `int` no pasa. Además, lo que guarda la variable se llama «referencia», y de «pasar una referencia» a «pasar por referencia» hay una palabra.',
  reto: {
    situacion:
      '`intercambia` recibe dos partículas y las cambia una por otra con ayuda de una tercera variable. Si `p` y `q` fueran las variables `a` y `b` de quien llama, `a` y `b` saldrían cambiadas.',
    pregunta: '¿Qué escribe el programa?',
    opciones: [
      {
        texto: '`a` está en 20 y `b` está en 10',
        razonamiento:
          'Es lo que haría el paso por referencia. `p` sería otro nombre de `a`, y darle un valor a `p` sería dárselo a `a`.',
        ocurriria: { clase: 'exito', salida: { patron: '^a está en 20\\nb está en 10$' } },
      },
      {
        texto: '`a` está en 10 y `b` está en 20',
        razonamiento:
          'El método tiene sus propias variables, `p` y `q`. Las intercambia, y se tiran al volver.',
        ocurriria: { clase: 'exito', salida: { patron: '^a está en 10\\nb está en 20$' } },
      },
      {
        texto: 'Los dos están en 20',
        razonamiento:
          'Al escribir `p = q` se habría copiado una partícula encima de la otra, y la de `p` se habría perdido.',
        ocurriria: { clase: 'exito', salida: { patron: '^a está en 20\\nb está en 20$' } },
      },
    ],
  },
  contraejemplo: { ejemplo: 'objetos-en-java/paso', paso: 'intercambia', archivo: 'Intercambia.java' },
  queHaPasado:
    'Al llamar se han creado dos variables nuevas, `p` y `q`. En `p` se ha copiado lo que había en `a`, que es la referencia a la partícula que está en 10, y en `q`, lo que había en `b`. Las tres asignaciones mueven referencias entre `p`, `q` y `hueco`. Al acabar, `p` lleva a la partícula de `b` y `q` a la de `a`, y las tres variables desaparecen con el método. En `a` y en `b` no ha escrito nadie.',
  verdad:
    'Java pasa siempre por valor. Cuando el argumento es un objeto, el valor que se copia es la referencia, y la copia lleva al mismo objeto.',
  dondeSeRompe:
    'En confundir el objeto con la variable. Con la copia de la referencia se llega al objeto, y por eso se ve desde fuera lo que el método escribe dentro de él. A la variable de quien llama no se llega de ninguna manera, y por eso nunca se ve lo que el método le asigna a su parámetro.',
  citas: [
    { recurso: '09-2026-jls27', lugar: '§8.4.1, p. 291' },
    { recurso: '09-2026-jls27', lugar: '§4.3.1, pp. 68 y 69' },
  ],
});
