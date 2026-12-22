#include "semaforo.h"

// region: siguiente
Estado siguiente(Estado estado, Evento evento) {
    if (evento == AVERIA && estado != ROJO) return INTERMITENTE;   // en rojo ya están parados
    if (evento == REPARADO) return VERDE;
    if (evento != TIEMPO) return estado;
    switch (estado) {
    case VERDE: return AMBAR;
    case AMBAR: return ROJO;
    case ROJO: return VERDE;
    default: return estado;
    }
}
// endregion

const char *luces(Estado estado) {
    static const char *const nombres[ESTADOS] = {"verde", "ámbar", "rojo", "ámbar intermitente"};
    return nombres[estado];
}
