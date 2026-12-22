#include "semaforo.h"

// region: siguiente
Estado siguiente(Estado estado, Evento evento) {
    switch (estado) {
    case VERDE:
        if (evento == TIEMPO) return AMBAR;
        if (evento == AVERIA) return INTERMITENTE;
        break;
    case AMBAR:
        if (evento == TIEMPO) return ROJO;
        if (evento == AVERIA) return INTERMITENTE;
        break;
    case ROJO:
        if (evento == TIEMPO) return VERDE;
        if (evento == AVERIA) return INTERMITENTE;
        break;
    case INTERMITENTE:
        if (evento == REPARADO) return ROJO;
        break;
    default:
        break;
    }
    return estado;                     // lo que no está escrito no cambia nada
}
// endregion

const char *luces(Estado estado) {
    switch (estado) {
    case VERDE: return "verde";
    case AMBAR: return "ámbar";
    case ROJO: return "rojo";
    default: return "ámbar intermitente";
    }
}
