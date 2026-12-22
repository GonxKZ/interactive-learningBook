#include <stdint.h>
#include <stdio.h>

struct particula {
    char nombre;
    int v;
};

// region: tipos
struct handle {
    uint16_t lugar;
    uint16_t generacion;
};

struct lugar {
    struct particula particula;
    uint16_t generacion;
    bool ocupado;
};
// endregion

struct lugar lugares[4];

// region: funciones
struct handle crear(char nombre) {
    for (uint16_t i = 0; i < 4; i++) {
        if (!lugares[i].ocupado) {
            lugares[i].particula = (struct particula){nombre, 3};
            lugares[i].ocupado = true;
            return (struct handle){i, lugares[i].generacion};
        }
    }
    return (struct handle){UINT16_MAX, 0};
}

struct particula *buscar(struct handle h) {
    if (h.lugar >= 4 || !lugares[h.lugar].ocupado)
        return nullptr;
    if (lugares[h.lugar].generacion != h.generacion)
        return nullptr;
    return &lugares[h.lugar].particula;
}

void destruir(struct handle h) {
    if (buscar(h) != nullptr) {
        lugares[h.lugar].ocupado = false;
        lugares[h.lugar].generacion++;
    }
}
// endregion

void ensenar(const char *cual, struct handle h) {
    struct particula *p = buscar(h);
    printf("%s (lugar %d, generación %d): ", cual, h.lugar, h.generacion);
    if (p == nullptr)
        printf("no está\n");
    else
        printf("la partícula %c\n", p->nombre);
}

int main(void) {
    // region: principal
    struct handle vieja = crear('a');
    destruir(vieja);
    struct handle nueva = crear('b');
    ensenar("vieja", vieja);
    ensenar("nueva", nueva);
    // endregion
}
