#include <stdint.h>

struct ranura {
    uint16_t empieza;       // en qué byte de la página
    uint16_t ocupa;         // cero, si se ha borrado
};

struct pagina {
    uint64_t lsn;           // el último cambio que lleva
    uint32_t suma;          // para saber si se escribió entera
    uint16_t cuantas;       // ranuras
    uint16_t tope;          // dónde empieza el último registro
    struct ranura ranuras[];
};

/* El registro de una ranura, o nada si ya no está. */
const void *registro(const struct pagina *pagina, uint16_t ranura)
{
    if (ranura >= pagina->cuantas || pagina->ranuras[ranura].ocupa == 0)
        return nullptr;
    return (const char *)pagina + pagina->ranuras[ranura].empieza;
}

/* Lo que queda en medio. */
int libres(const struct pagina *pagina)
{
    return pagina->tope - (int)sizeof *pagina
         - pagina->cuantas * (int)sizeof(struct ranura);
}
