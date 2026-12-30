// Cada hilo gasta un segundo de procesador, y se pide una señal por
// milisegundo. ¿Cuántas llegan si el reloj es uno solo para todos? ¿Y si
// cada hilo tiene el suyo?
#include "perfil.hpp"
#include <sys/time.h>
#include <thread>
#include <vector>

void trabajar_un_segundo() {
    while (gastados() < 1000)
        for (int i = 0; i < 20'000; i++) asm volatile("");
}

// region: un-segundo
// Los avisos que llegan de cada cien que tocan.
struct Llegan {
    double senales, avisos;
};
Llegan un_segundo(int hilos, bool cada_uno_el_suyo) {
    tomadas = 0;
    itimerval cada = {{0, 1000}, {0, 1000}}, nunca = {};
    if (!cada_uno_el_suyo) setitimer(ITIMER_PROF, &cada, nullptr);
    {
        std::vector<std::jthread> todos;
        for (int i = 0; i < hilos; i++)
            todos.emplace_back([=] {
                if (cada_uno_el_suyo) perfilar_este_hilo();
                trabajar_un_segundo();
            });
    }
    setitimer(ITIMER_PROF, &nunca, nullptr);
    double avisos = 0;
    for (int i = 0; i < tomadas; i++) avisos += muestras[i].vale;
    return {tomadas / (10.0 * hilos), avisos / (10.0 * hilos)};
}
// endregion

int main() {
    preparar_la_senal();
    std::puts("hilos  un reloj  uno por hilo  con las juntadas");
    for (int hilos : {2, 8, 16}) {
        double comun = un_segundo(hilos, false).senales;
        Llegan suyo = un_segundo(hilos, true);
        std::printf("%5d %7.0f %% %11.0f %% %15.0f %%\n", hilos, comun,
                    suyo.senales, suyo.avisos);
    }
}
