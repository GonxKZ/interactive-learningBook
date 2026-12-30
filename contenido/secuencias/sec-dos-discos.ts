import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-dos-discos',
  titulo: 'Dos discos iguales, vuelta a vuelta',
  unidadDeTiempo: 'golpe',
  participantes: [
    { id: 'arriba', nombre: 'El disco de arriba', queEs: 'Pesa 1. Solo lo sostiene el disco de abajo.' },
    {
      id: 'abajo',
      nombre: 'El disco de abajo',
      queEs: 'Pesa 1 y carga con el de arriba. El suelo lo empuja hacia arriba y el otro disco hacia abajo.',
    },
    {
      id: 'suelo',
      nombre: 'El suelo',
      queEs: 'No se mueve. Al final tendría que empujar 2, el peso de los dos.',
    },
  ],
  intercambios: [
    {
      id: 'suelo-1',
      de: 'suelo',
      a: 'abajo',
      sale: 0,
      llega: 1,
      texto: 'Empuja 1',
      explicacion:
        'La gravedad ha puesto a caer los dos discos. El suelo para al de abajo, y para eso basta con su peso. No sabe que hay otro encima.',
    },
    {
      id: 'arriba-1',
      de: 'abajo',
      a: 'arriba',
      sale: 1,
      llega: 2,
      texto: 'Empuja 0,5',
      explicacion:
        'El de arriba cae y el de abajo está quieto. Como pesan lo mismo, se reparten el choque, y el de abajo vuelve a bajar con la mitad de la velocidad.',
    },
    {
      id: 'suelo-2',
      de: 'suelo',
      a: 'abajo',
      sale: 3,
      llega: 4,
      texto: 'Medio más, lleva 1,5',
      explicacion: 'Segunda vuelta. El suelo se encuentra el disco bajando otra vez y lo para.',
    },
    {
      id: 'arriba-2',
      de: 'abajo',
      a: 'arriba',
      sale: 4,
      llega: 5,
      texto: 'Un cuarto más, lleva 0,75',
      explicacion:
        'El de arriba bajaba a la mitad de velocidad, y al repartir el choque los dos quedan a la cuarta parte.',
    },
    {
      id: 'suelo-3',
      de: 'suelo',
      a: 'abajo',
      sale: 6,
      llega: 7,
      texto: 'Un cuarto más, lleva 1,75',
      explicacion: 'Tercera vuelta. A cada uno le falta la mitad de lo que le faltaba en la anterior.',
    },
    {
      id: 'arriba-3',
      de: 'abajo',
      a: 'arriba',
      sale: 7,
      llega: 8,
      texto: 'Un octavo más, lleva 0,875',
      explicacion:
        'En la quinta vuelta llegará a 0,969, que ya está a menos de un 5 % de su valor. A 1 no llega nunca.',
    },
  ],
  actividades: [],
  citas: [{ recurso: '15_pap_2014_catto_understanding_constraints_gdc', lugar: 'pp. 19–22 y 26' }],
};

export default secuencia;
