#include <atomic>
#include <chrono>
#include <csignal>
#include <print>
#include <sys/mman.h>
#include <sys/wait.h>
#include <thread>
#include <unistd.h>

using namespace std::chrono_literals;

constexpr int procesos = 4;
constexpr int sumas = 100'000;

// region: comun
struct Comun {
    std::atomic<bool> cerrado = false;
    std::atomic<long> cuenta = 0;
};
// endregion

// region: sumar
void con_cerrojo(Comun& c, bool muere) {
    while (c.cerrado.exchange(true, std::memory_order::acquire))
        std::this_thread::yield();
    long v = c.cuenta.load(std::memory_order::relaxed);
    if (muere) std::raise(SIGKILL);
    c.cuenta.store(v + 1, std::memory_order::relaxed);
    c.cerrado.store(false, std::memory_order::release);
}

void con_cas(Comun& c, bool muere) {
    long v = c.cuenta.load(std::memory_order::relaxed);
    if (muere) std::raise(SIGKILL);
    while (!c.cuenta.compare_exchange_weak(v, v + 1)) {}
}
// endregion

template <class Suma>
void prueba(const char* nombre, Suma suma) {
    // Memoria que siguen viendo todos los procesos después del fork.
    void* sitio = mmap(nullptr, sizeof(Comun), PROT_READ | PROT_WRITE,
                       MAP_SHARED | MAP_ANONYMOUS, -1, 0);
    Comun& c = *new (sitio) Comun;
    pid_t hijos[procesos];
    for (int p = 0; p < procesos; ++p) {
        hijos[p] = fork();
        if (hijos[p] != 0) continue;
        // El primero muere a mitad de su suma número mil.
        for (int k = 0; k < sumas; ++k) suma(c, p == 0 && k == 1000);
        _exit(0);
    }
    // Cinco segundos para que acaben. El primero ya no lo hará.
    int acaban = 0;
    for (int veces = 0; veces < 50; ++veces) {
        std::this_thread::sleep_for(100ms);
        for (pid_t& h : hijos)
            if (int estado; h != 0 && waitpid(h, &estado, WNOHANG) == h) {
                acaban += WIFEXITED(estado);
                h = 0;
            }
    }
    std::println("{:12} acaban {} de los otros {}, cuenta {}", nombre,
                 acaban, procesos - 1, c.cuenta.load());
    // A los que sigan dando vueltas los para el programa.
    for (pid_t h : hijos)
        if (h != 0) {
            kill(h, SIGKILL);
            waitpid(h, nullptr, 0);
        }
    munmap(sitio, sizeof(Comun));
}

int main() {
    prueba("con cerrojo", con_cerrojo);
    prueba("con CAS", con_cas);
}
