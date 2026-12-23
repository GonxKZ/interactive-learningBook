#include <arpa/inet.h>
#include <stdint.h>
#include <string.h>

/* Lo primero que se le ocurre a cualquiera. */
struct a_ojo {
    uint32_t longitud : 24;
    uint32_t tipo : 8;
    uint8_t banderas;
    uint32_t flujo;
};

/* Lo que va por el cable. */
struct cabecera {
    uint8_t longitud[3];    // el byte más alto, delante
    uint8_t tipo;           // 0 es DATA, 1 es HEADERS
    uint8_t banderas;
    uint8_t flujo[4];       // el primer bit no se usa
};

static_assert(sizeof(struct a_ojo) == 12);
static_assert(sizeof(struct cabecera) == 9);

uint32_t longitud(const struct cabecera *c) {
    return (uint32_t)c->longitud[0] << 16 | c->longitud[1] << 8 | c->longitud[2];
}

uint32_t flujo(const struct cabecera *c) {
    uint32_t en_la_red;
    memcpy(&en_la_red, c->flujo, sizeof en_la_red);
    return ntohl(en_la_red) & 0x7FFFFFFF;
}
