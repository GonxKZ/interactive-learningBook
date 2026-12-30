import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'decorator',
  nombre: 'Decorator',
  ingles: 'Decorator',
  variantes: ['patrón Decorator', 'envoltorio'],
  necesidad:
    'A una pieza le hace falta algo más, unas veces una cosa, otras veces otra y otras las dos, y no se quiere una clase para cada combinación.',
  definicion:
    'Patrón que envuelve una pieza en otra con la misma interfaz. La de fuera hace su parte y le pasa la llamada a la de dentro, y se pueden poner tantas como se quiera.',
  frontera:
    'Tiene la misma interfaz que lo que envuelve, y en eso se distingue de Adapter. También debe cumplir lo que cumplía lo de dentro, o quien la recibe se llevará una sorpresa.',
  falsosAmigos: [
    {
      palabra: 'decorator',
      idioma: 'en',
      aclaracion:
        'En Python, lo que se escribe con `@` delante de una función. Es la misma idea aplicada a funciones, y se decide al definirlas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'patron-de-diseno',
      vinculo: 'es-un',
      explicacion: 'El artículo de 1993 describe uno igual con el nombre de Wrapper.',
    },
    {
      termino: 'requisito-de-subtipo',
      vinculo: 'presupone',
      explicacion: 'Una capa solo se puede poner sin mirar si cumple lo que prometía lo que envuelve.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop',
      lugar: '§3.3, p. 7, y «Wrapper», pp. 20 y 21',
    },
  ],
});
