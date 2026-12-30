import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'servicio-bien-condicionado',
  nombre: 'servicio bien condicionado',
  ingles: 'well-conditioned service',
  variantes: ['bien condicionado', 'servicios bien condicionados', 'well-conditioned'],
  necesidad:
    'Muchos servidores, cuando pasan de lo que pueden atender, atienden menos que antes. Hace falta un nombre para los que no lo hacen.',
  definicion:
    'Servicio que al pasar de su capacidad sigue atendiendo a su ritmo máximo, y lo que se alarga es la espera, poco a poco y para todos por igual o según una regla conocida.',
  frontera:
    'No habla de ir deprisa. Un servicio lento puede estar bien condicionado, y uno muy rápido hundirse con un cliente más.',
  falsosAmigos: [
    {
      palabra: 'condicionamiento',
      idioma: 'es',
      aclaracion:
        'En cálculo numérico mide cuánto cambia el resultado de un problema al tocar un poco los datos. La idea se parece y no es la misma.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'descarte-de-carga',
      vinculo: 'se-distingue-de',
      explicacion: 'Es una de las maneras de conseguirlo, cuando la espera se haría demasiado larga.',
    },
  ],
  citas: [{ recurso: '16_pap_2001_welsh_culler_brewer_seda_sosp', lugar: '§ 2, p. 2' }],
});
