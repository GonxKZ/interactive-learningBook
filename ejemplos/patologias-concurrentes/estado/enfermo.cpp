// Un programa con la enfermedad que se le pida. No acaba nunca.
#include <atomic>
#include <chrono>
#include <latch>
#include <map>
#include <mutex>
#include <sched.h>
#include <string>
#include <thread>
#include <vector>
#include <x86intrin.h>

std::mutex uno, otro;

void trabaja(int microsegundos) {
    auto fin = std::chrono::steady_clock::now() +
               std::chrono::microseconds(microsegundos);
    while (std::chrono::steady_clock::now() < fin) {}
}

void interbloqueo(int yo) {
    static std::latch los_dos{2};
    std::lock_guard primero{yo == 0 ? uno : otro};
    los_dos.arrive_and_wait();
    std::lock_guard segundo{yo == 0 ? otro : uno};
}

void bloqueo_vivo(int yo) {
    std::mutex &primero = yo == 0 ? uno : otro,
               &segundo = yo == 0 ? otro : uno;
    static std::latch los_dos{2};
    los_dos.arrive_and_wait();
    for (;;) {
        std::lock_guard mio{primero};
        trabaja(2);
        // Si lo consigue lo suelta, para que la enfermedad no se cure.
        if (segundo.try_lock()) segundo.unlock();
    }
}

void un_cerrojo(int) {
    for (;;) {
        {
            std::lock_guard dentro{uno};
            trabaja(100);
        }
        trabaja(10);
    }
}

void demasiados(int) {
    static std::atomic<int> llegan = 0;
    for (int ronda = 1;; ronda++) {
        trabaja(100);
        llegan++;
        while (llegan < 8 * ronda) {}
    }
}

int main(int, char** palabra) {
    cpu_set_t cuatro;
    CPU_ZERO(&cuatro);
    for (int cpu = 0; cpu < 4; cpu++) CPU_SET(cpu, &cuatro);
    sched_setaffinity(0, sizeof cuatro, &cuatro);
    const std::map<std::string, std::pair<void (*)(int), int>> cuales{
        {"interbloqueo", {interbloqueo, 2}},
        {"bloqueo-vivo", {bloqueo_vivo, 2}},
        {"un-cerrojo", {un_cerrojo, 8}},
        {"demasiados", {demasiados, 8}},
    };
    auto [hace, cuantos] = cuales.at(palabra[1]);
    std::vector<std::jthread> hilos;
    for (int h = 0; h < cuantos; h++) hilos.emplace_back(hace, h);
}
