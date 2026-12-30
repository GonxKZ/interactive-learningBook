import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cuaternion',
  nombre: 'cuaternión',
  ingles: 'quaternion',
  variantes: ['cuaterniones', 'quaternions'],
  necesidad:
    'Una matriz de giro que se actualiza en cada paso acumula errores y acaba deformando lo que gira, y no hay una manera evidente de arreglarla.',
  definicion:
    'Cuatro números que se multiplican con una regla propia. Los que tienen largo 1 representan giros en el espacio, con el coseno de la mitad del ángulo en uno y el eje por el seno de la mitad en los otros tres.',
  frontera:
    'No es un ángulo con un eje guardados tal cual. Cada giro tiene dos, con todos los signos cambiados, y hay que tenerlo en cuenta al mezclar. Dividir entre el largo corrige el tamaño, y no el ángulo que se haya perdido.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [],
  citas: [{ recurso: '15_pap_1997_baraff_rigid_body_simulation_1_unconstrained', lugar: '§4' }],
});
