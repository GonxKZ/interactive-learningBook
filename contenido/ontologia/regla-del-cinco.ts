import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'regla-del-cinco',
  nombre: 'regla del cinco',
  ingles: 'rule of five',
  variantes: ['rule of five', 'regla del tres', 'rule of three'],
  necesidad:
    'Una clase que escribe su destructor porque libera algo a mano se copia mal con la función del compilador, y los avisos corrientes no dicen nada.',
  definicion:
    'Si se declara el destructor, una de las dos copias o uno de los dos movimientos, hay que decidir qué se hace con los cinco, aunque sea con `= default` o `= delete`.',
  frontera:
    'No obliga a escribir cinco cuerpos. Obliga a que ninguno se quede como lo haya dejado el compilador sin que nadie lo haya mirado. La regla del tres es la misma antes de C++11, cuando no había movimiento.',
  falsosAmigos: [
    {
      palabra: 'los seis miembros especiales',
      idioma: 'es',
      aclaracion:
        'El que falta en la cuenta es el constructor por defecto. No tiene que ver con de quién son los recursos, y muchas clases no deben tenerlo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'regla-del-cero',
      vinculo: 'alternativa-a',
      explicacion: 'Si los miembros se ocupan de todo, no hay que escribir ninguna.',
    },
    {
      termino: 'miembro-especial',
      vinculo: 'presupone',
      explicacion: 'Habla de cinco de las seis.',
    },
  ],
  citas: [
    { recurso: '07-guide-2026-isocpp-core-guidelines', lugar: 'C.21' },
    { recurso: '07-course-2026-stanford-cs106l-12', lugar: 'p. 44' },
  ],
});
