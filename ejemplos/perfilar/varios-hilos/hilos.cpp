#include "informe.hpp"
#include "perfil.hpp"
#include <thread>

// Los milisegundos de procesador que lleva gastados este hilo.
double gastados() {
    timespec t;
    clock_gettime(CLOCK_THREAD_CPUTIME_ID, &t);
    return t.tv_sec * 1e3 + t.tv_nsec / 1e6;
}
double ms_de_cartas, ms_de_noticias;

extern "C" {
// region: hilos
[[gnu::noipa]] void hilo_de_cartas() {
    perfilar_este_hilo();
    for (int vez = 0; vez < 1000; vez++) leer_cartas();
    ms_de_cartas = gastados();
}

[[gnu::noipa]] void hilo_de_noticias() {
    perfilar_este_hilo();
    for (int vez = 0; vez < 1000; vez++) leer_noticias();
    ms_de_noticias = gastados();
}
// endregion
}

int main() {
    preparar();
    preparar_la_senal();
    {
        std::jthread uno{hilo_de_cartas}, otro{hilo_de_noticias};
    }
    plegar();
    std::puts("\nmilisegundos de procesador");
    std::printf("hilo_de_cartas %.0f\n", ms_de_cartas);
    std::printf("hilo_de_noticias %.0f\n", ms_de_noticias);
}
