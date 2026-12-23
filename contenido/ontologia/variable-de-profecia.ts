import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'variable-de-profecia',
  nombre: 'variable de profecía',
  ingles: 'prophecy variable',
  variantes: ['prophecy variable', 'prophecy variables', 'variables de profecía'],
  necesidad:
    'A veces, para decir qué ha hecho una línea, hay que saber algo que el programa decidirá más tarde.',
  definicion:
    'Una variable que solo existe en la demostración y que tiene desde el principio el valor que el programa sacará después. Cuando lo saca, la demostración apunta que los dos son el mismo.',
  frontera: 'El programa no puede leerla ni decidir nada con ella. Al quitarla, hace exactamente lo mismo.',
  falsosAmigos: [
    {
      palabra: 'predicción',
      idioma: 'es',
      aclaracion:
        'La que hace un procesador con los saltos puede fallar. Una profecía no falla, porque se define como lo que va a salir.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'logica-de-separacion',
      vinculo: 'presupone',
      explicacion: 'El derecho a cumplir la profecía es de uno solo, como el de escribir en una celda.',
    },
  ],
  citas: [
    {
      recurso: '10-2020-jung-et-al-future-is-ours-prophecy-variables-popl20',
      lugar: '§1 y §2',
    },
  ],
});
