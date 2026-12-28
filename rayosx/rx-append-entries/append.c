#include <stdint.h>

struct entrada {
    uint64_t mandato;
    uint32_t largo;         // de la orden, que va detrás
    unsigned char orden[];
};

/* Un latido es esto y nada más. */
struct append_entries {
    uint64_t mandato;
    uint64_t previa;        // la posición de la que va delante
    uint64_t de_la_previa;  // y su mandato
    uint64_t confirmado;
    uint16_t lider;
    uint16_t cuantas;       // cero, en un latido
};

struct registro {
    uint64_t mandato;
    uint64_t largo;
    const uint64_t *mandatos;   // el de cada entrada
};

/* Si la entrada que va delante de las nuevas es la misma en los dos. */
bool encaja(const struct registro *mio, const struct append_entries *llega)
{
    if (llega->mandato < mio->mandato)
        return false;
    if (llega->previa == 0)
        return true;
    return llega->previa <= mio->largo
        && mio->mandatos[llega->previa - 1] == llega->de_la_previa;
}
