import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'dinamica-basada-en-posiciones',
  nombre: 'dinámica basada en posiciones',
  ingles: 'position based dynamics',
  variantes: ['PBD', 'position-based dynamics'],
  necesidad:
    'En una tela hay muchos puntos unidos por barras cortas. Con muelles hay que elegir entre que se estire como un chicle o que explote.',
  definicion:
    'Método que mueve primero los puntos sin mirar las restricciones, los corrige después hasta que las cumplen, y saca la velocidad de lo que se han movido.',
  frontera:
    'No calcula fuerzas, y la dureza de una barra depende de cuántas vueltas se den y de lo que dure el paso. XPBD es la variante que lo arregla guardando un número más por restricción.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'impulso-secuencial',
      vinculo: 'alternativa-a',
      explicacion:
        'Los dos repasan las restricciones una a una. Uno cambia velocidades y el otro, posiciones.',
    },
  ],
  citas: [
    { recurso: '15_pap_2007_muller_heidelberger_position_based_dynamics', lugar: '§3' },
    { recurso: '15_pap_2016_macklin_muller_chentanez_xpbd_mig', lugar: '§1' },
  ],
});
