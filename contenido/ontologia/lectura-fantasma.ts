import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'lectura-fantasma',
  nombre: 'lectura fantasma',
  ingles: 'phantom read',
  variantes: ['lecturas fantasma', 'fila fantasma', 'filas fantasma'],
  necesidad:
    'Una transacción puede cerrar todas las filas que ha encontrado y, aun así, encontrar otras la próxima vez que busque.',
  definicion:
    'Anomalía en la que una misma búsqueda, repetida en la misma transacción, da filas distintas porque otra ha añadido o quitado alguna que cumple la condición.',
  frontera:
    'Es distinta de la lectura no repetible, en la que cambia el valor de una fila que ya estaba. Tampoco basta con que la búsqueda no cambie. Con instantáneas da siempre lo mismo, y dos transacciones pueden insertar a la vez filas que juntas rompan una regla.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'aislamiento-por-instantanea',
      vinculo: 'se-distingue-de',
      explicacion: 'Es un nivel en el que la búsqueda repetida no cambia, aunque haya filas nuevas.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_1995_berenson_bernstein_gray_critique_ansi_sql_isolation',
      lugar: '§2.2, P3, pp. 3-4',
    },
    { recurso: '16_gui_2024_cmu_15445_18_timestampordering', lugar: '§3, pp. 2-3' },
  ],
});
