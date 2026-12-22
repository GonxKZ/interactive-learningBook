// region: nombres
typedef enum { VERDE, AMBAR, ROJO, INTERMITENTE, ESTADOS } Estado;
typedef enum { TIEMPO, AVERIA, REPARADO, EVENTOS } Evento;
// endregion

Estado siguiente(Estado estado, Evento evento);
const char *luces(Estado estado);
