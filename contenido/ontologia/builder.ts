import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'builder',
  nombre: 'Builder',
  ingles: 'Builder',
  variantes: ['patrón Builder'],
  necesidad: 'Un objeto se monta con muchas piezas, y a medio montar no vale.',
  definicion:
    'Patrón que separa montar un objeto de usarlo. Un objeto aparte va recibiendo las piezas, y al final entrega el que se quería, ya comprobado.',
  frontera:
    'Para dar valores por defecto a unos cuantos campos no hace falta. Los inicializadores con nombre de C++20 y las estructuras de Rust ya lo hacen.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'patron-de-diseno',
      vinculo: 'es-un',
      explicacion: 'En el artículo de 1993 está entre los que montan estructuras hechas de otras.',
    },
    {
      termino: 'invariante-de-clase',
      vinculo: 'presupone',
      explicacion: 'Su razón de ser es que el objeto terminado cumpla siempre algo que a medias no cumple.',
    },
  ],
  citas: [{ recurso: '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop', lugar: '§3.3, p. 7' }],
});
