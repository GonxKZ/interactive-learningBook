#include <stdint.h>
#include <stdio.h>

typedef uint32_t handle;
constexpr handle ninguno = UINT32_MAX;

struct lugar {
    const char *nombre;
    uint16_t generacion;
};
static struct lugar lugares[4];

// region: crea
handle crea(const char *nombre) {
    static uint32_t siguiente = 0; // por dónde se empieza a buscar
    for (uint32_t vez = 0; vez < 4; vez += 1) {
        uint32_t i = (siguiente + vez) % 4;
        if (lugares[i].nombre != nullptr) continue;
        lugares[i].nombre = nombre;
        siguiente = i + 1;
        return (uint32_t)lugares[i].generacion << 16 | i;
    }
    return ninguno;
}
// endregion

const char *busca(handle h) {
    uint32_t lugar = h & 0xffff, generacion = h >> 16;
    if (lugar >= 4 || lugares[lugar].generacion != generacion)
        return nullptr;
    return lugares[lugar].nombre;
}

void borra(handle h) {
    if (busca(h) == nullptr) return;
    lugares[h & 0xffff].nombre = nullptr;
    lugares[h & 0xffff].generacion += 1;
}

int main(void) {
    // region: principal
    handle viejo = crea("ana");
    borra(viejo);
    int veces = 0;
    while (busca(viejo) == nullptr) {
        handle otro = crea("otro");
        veces += 1;
        if (busca(viejo) == nullptr) borra(otro);
    }
    printf("el handle de ana vuelve a valer a la vez %d\n", veces);
    // endregion
}
