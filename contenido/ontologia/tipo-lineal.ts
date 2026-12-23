import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-lineal',
  nombre: 'tipo lineal',
  ingles: 'linear type',
  variantes: ['tipos lineales'],
  necesidad:
    'Un archivo abierto hay que cerrarlo, y no se puede cerrar dos veces. Copiarlo está mal y olvidarlo también.',
  definicion: 'El tipo de los valores que hay que usar exactamente una vez. No se pueden duplicar ni tirar.',
  frontera:
    'Casi ningún lenguaje de uso general los tiene. Lo que se encuentra en la práctica son los afines, que dejan tirar.',
  falsosAmigos: [
    {
      palabra: 'lineal',
      idioma: 'es',
      aclaracion:
        'Una función lineal de matemáticas es la que cumple f(a + b) = f(a) + f(b). Aquí solo importa lo de usar una vez.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'tipo',
      vinculo: 'es-un',
      explicacion: 'Además de decir qué se puede hacer con un valor, dice cuántas veces.',
    },
  ],
  citas: [{ recurso: '08-paper-1987-girard-linear-logic', lugar: '§II.2, pág. 5' }],
});
