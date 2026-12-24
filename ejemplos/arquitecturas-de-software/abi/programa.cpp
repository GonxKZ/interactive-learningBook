#include <dlfcn.h>
#include <cstdio>
#include PARTICULA

int main() {
    Particula p[4] = {};
    for (int i = 0; i < 4; ++i) p[i].x = float(i + 1);

    // region: carga
    void* iman = dlopen("./iman.so", RTLD_NOW);
    if (!iman) return std::fprintf(stderr, "%s\n", dlerror()), 1;
    using Fuerza = void(Particula*, int);
    auto fuerza = reinterpret_cast<Fuerza*>(dlsym(iman, "fuerza"));
    fuerza(p, 4);
    // endregion

    for (const Particula& una : p) std::printf("  x %g  y %g  vx %g  vy %g\n", una.x, una.y, una.vx, una.vy);
    std::printf("  el complemento cree que miden %d, y miden %zu\n",
                *static_cast<const int*>(dlsym(iman, "mide")), sizeof(Particula));
}
