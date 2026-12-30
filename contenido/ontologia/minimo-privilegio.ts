import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'minimo-privilegio',
  nombre: 'mínimo privilegio',
  ingles: 'least privilege',
  variantes: ['principio de mínimo privilegio'],
  necesidad:
    'Quien solo tiene que reiniciar un servidor recibe la clave de administrador, y con ella puede hacer cualquier cosa, y también quien se la robe.',
  definicion:
    'Dar a cada persona, a cada programa y a cada máquina permiso para lo que tiene que hacer y para nada más.',
  frontera:
    'Cuesta trabajo, porque hay que saber qué hace falta. Si se queda corto la gente busca la manera de saltárselo.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [],
  citas: [{ recurso: '16_lib_2020_google_bsrs_05_design_least_privilege', lugar: '«Least Privilege»' }],
});
