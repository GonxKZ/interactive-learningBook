#include <ctime>
#include <string_view>

#include "perfil.hpp"

// region: funciones
extern "C" {
[[gnu::noipa]] long calcular() {
    long total = 1;
    for (int i = 0; i < 6'000'000; i++) total = total * 31 + i;
    return total;
}

[[gnu::noipa]] void esperar_respuesta() {
    timespec hasta;
    clock_gettime(CLOCK_MONOTONIC, &hasta);
    hasta.tv_nsec += 40'000'000;  // cuarenta milisegundos
    hasta.tv_sec += hasta.tv_nsec / 1'000'000'000;
    hasta.tv_nsec %= 1'000'000'000;
    while (clock_nanosleep(CLOCK_MONOTONIC, TIMER_ABSTIME, &hasta,
                           nullptr) != 0) {
    }  // cada muestra nos despierta, y hay que volver a dormirse
}
}
// endregion

int main(int argc, char** argv) {
    bool todo = argc > 1 && std::string_view(argv[1]) == "todo";
    todo ? empezar(ITIMER_REAL, SIGALRM) : empezar(ITIMER_PROF, SIGPROF);
    long total = 0;
    for (int vez = 0; vez < 50; vez++) {
        total += calcular();
        esperar_respuesta();
    }
    plegar();
    return total == 0;
}
