import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'programacion-n-version',
  nombre: 'programación N-versión',
  ingles: 'N-version programming',
  variantes: ['programación con N versiones'],
  necesidad:
    'Con el mismo programa en todas las copias, la orden que hace fallar a una las hace fallar a todas a la vez.',
  definicion:
    'Encargar el mismo programa a varios equipos que trabajan por separado, para que no se equivoquen todos en lo mismo.',
  frontera:
    'Hace menos probable que fallen juntas, y no lo impide. Dos equipos pueden entender mal la misma frase del encargo.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'fallo-bizantino',
      vinculo: 'presupone',
      explicacion: 'Los algoritmos aguantan a unas pocas que fallen, y esto sirve para que sean pocas.',
    },
  ],
  citas: [
    { recurso: '16_pap_1999_castro_liskov_practical_byzantine_fault_tolerance_osdi', lugar: '§2, p. 2' },
  ],
});
