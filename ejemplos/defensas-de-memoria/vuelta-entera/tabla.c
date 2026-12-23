#include <stdint.h>
#include <stdio.h>

// Los 16 bits de abajo son el lugar. Los de arriba, la generación.
typedef uint32_t handle;
constexpr handle ninguno = UINT32_MAX;

struct lugar {
    const char *nombre; // nulo si está libre
    uint16_t generacion;
    bool jubilado;
};
static struct lugar lugares[4];

// region: funciones
handle crea(const char *nombre) {
    for (uint32_t i = 0; i < 4; i += 1)
        if (lugares[i].nombre == nullptr && !lugares[i].jubilado) {
            lugares[i].nombre = nombre;
            return (uint32_t)lugares[i].generacion << 16 | i;
        }
    return ninguno;
}

const char *busca(handle h) {
    uint32_t lugar = h & 0xffff, generacion = h >> 16;
    if (lugar >= 4 || lugares[lugar].generacion != generacion)
        return nullptr;
    return lugares[lugar].nombre;
}

void borra(handle h) {
    if (busca(h) == nullptr) return;
    struct lugar *este = &lugares[h & 0xffff];
    este->nombre = nullptr;
    este->generacion += 1;
#ifdef JUBILA
    if (este->generacion == UINT16_MAX) este->jubilado = true;
#endif
}
// endregion

static void prueba(const char *cual, handle h) {
    const char *nombre = busca(h);
    printf("%s, %08x: %s\n", cual, h, nombre ? nombre : "no está");
}

int main(void) {
    // region: principal
    handle viejo = crea("ana");
    borra(viejo);
    handle nuevo = crea("bruno");
    prueba("el de ana", viejo);
    prueba("el de bruno", nuevo);

    borra(nuevo);
    for (int i = 0; i < 65'534; i += 1) borra(crea("de paso"));
    crea("carla");
    puts("65 534 altas y bajas después");
    prueba("el de ana", viejo);
    // endregion
}
