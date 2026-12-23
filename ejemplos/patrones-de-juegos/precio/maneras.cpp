#include "maneras.hpp"

Audio* Guia::audio = nullptr;
[[gnu::noinline]] static void suma(long& total, Peticion p) {
    total += p.volumen;
    asm volatile("");
}

long directa(int veces) {
    long total = 0;
    for (int i = 0; i < veces; ++i) suma(total, {1, i & 63});
    return total;
}
// region: maneras
long por_parametro(Audio& audio, int veces) {
    for (int i = 0; i < veces; ++i) audio.suena({1, i & 63});
    return 0;
}
long por_la_guia(int veces) {
    for (int i = 0; i < veces; ++i) Guia::audio->suena({1, i & 63});
    return 0;
}
void a_la_cola(Anillo& cola, int veces) {
    for (int i = 0; i < veces; ++i) {
        if (cola.puestas - cola.sacadas == Anillo::SITIOS) return;
        cola.sitio[cola.puestas++ % Anillo::SITIOS] = {1, i & 63};
    }
}
long atiende(Anillo& cola) {
    long total = 0;
    while (cola.sacadas != cola.puestas)
        total += cola.sitio[cola.sacadas++ % Anillo::SITIOS].volumen;
    return total;
}
// endregion
