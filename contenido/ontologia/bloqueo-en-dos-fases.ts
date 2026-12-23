import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bloqueo-en-dos-fases',
  nombre: 'bloqueo en dos fases',
  ingles: 'two-phase locking (2PL)',
  variantes: ['2PL'],
  necesidad:
    'Poner un cerrojo a cada dato mientras se usa no impide las mezclas malas, porque entre un uso y el siguiente otra transacción puede cambiarlo.',
  definicion:
    'Regla por la que una transacción no coge ningún cerrojo después de haber soltado alguno. Primero solo coge y después solo suelta, y con eso basta para que cualquier mezcla sea serializable.',
  frontera:
    'No evita los interbloqueos, y hace falta alguien que los detecte y aborte a una. Tampoco para las filas nuevas si solo se cierran las que ya existen. Casi siempre se usa la versión estricta, que no suelta nada hasta el final.',
  falsosAmigos: [
    {
      palabra: 'confirmación en dos fases',
      idioma: 'es',
      aclaracion:
        'Es un protocolo para que varias máquinas confirmen la misma transacción a la vez. Solo comparten las palabras.',
    },
    {
      palabra: 'cerrojo de dos fases',
      idioma: 'es',
      aclaracion: 'Un cerrojo de hilos que primero da unas vueltas y después se duerme.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'planificacion-serializable', vinculo: 'presupone', explicacion: 'Es lo que garantiza.' },
    {
      termino: 'control-optimista',
      vinculo: 'alternativa-a',
      explicacion: 'Aquel no espera a nadie y lo comprueba todo al final.',
    },
  ],
  citas: [
    { recurso: '16_pap_1995_berenson_bernstein_gray_critique_ansi_sql_isolation', lugar: '§2.3, pp. 4-5' },
    {
      recurso: '16_pap_2007_hellerstein_stonebraker_hamilton_architecture_database_system',
      lugar: '§6.2-6.3, pp. 80-83',
    },
  ],
});
