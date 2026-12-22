#include "semaforo.h"

// region: tabla
typedef struct {
    const char *luces;                 // qué se ve en este estado
    Estado      siguiente[EVENTOS];    // a dónde lleva cada evento
} Fila;

static const Fila tabla[ESTADOS] = {
    //                                         TIEMPO        AVERIA        REPARADO
    [VERDE]        = {"verde",              {AMBAR,        INTERMITENTE, VERDE}},
    [AMBAR]        = {"ámbar",              {ROJO,         INTERMITENTE, AMBAR}},
    [ROJO]         = {"rojo",               {VERDE,        INTERMITENTE, ROJO}},
    [INTERMITENTE] = {"ámbar intermitente", {INTERMITENTE, INTERMITENTE, ROJO}},
};

Estado siguiente(Estado estado, Evento evento) { return tabla[estado].siguiente[evento]; }
const char *luces(Estado estado) { return tabla[estado].luces; }
// endregion
