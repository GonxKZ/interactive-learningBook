import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'descarte-de-carga',
  nombre: 'descarte de carga',
  ingles: 'load shedding',
  variantes: ['descartar carga', 'tirar trabajo', 'load-shedding'],
  necesidad: 'Llega más trabajo del que se puede hacer, y si se acepta todo no se hace nada a tiempo.',
  definicion:
    'Negarse a hacer una parte del trabajo para que el resto salga bien. Se rechaza al llegar, con un error que se contesta enseguida, o se saca de la cola algo que ya no compensa hacer.',
  frontera:
    'Quien recibe el error puede volver a intentarlo, y entonces la carga regresa multiplicada. Y si se tira después de haber hecho la mitad, esa mitad se ha perdido.',
  falsosAmigos: [
    {
      palabra: 'balanceo de carga',
      idioma: 'es',
      aclaracion: 'Reparte el trabajo entre varias máquinas. Aquí hay trabajo que no hace nadie.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'contrapresion',
      vinculo: 'alternativa-a',
      explicacion: 'Si quien produce puede esperar, no hace falta tirar nada.',
    },
  ],
  citas: [{ recurso: '16_pap_2001_welsh_culler_brewer_seda_sosp', lugar: '§ 3.3 y § 5.1.4' }],
});
