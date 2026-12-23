// Dos hilos se pasan el turno con dos semáforos.
#include <algorithm>
#include <chrono>
#include <print>
#include <sched.h>
#include <semaphore.h>
#include <semaphore>
#include <sys/resource.h>
#include <thread>
using reloj = std::chrono::steady_clock;
using microsegundos = std::chrono::duration<double, std::micro>;

#ifndef TANDAS
#define TANDAS 400
#endif
constexpr int tandas = TANDAS, vueltas = 100;

#ifdef POSIX
struct Semaforo {
    sem_t hay;
    explicit Semaforo(unsigned cuantos) { sem_init(&hay, 0, cuantos); }
    void release() { sem_post(&hay); }
    void acquire() {
        while (sem_wait(&hay) != 0) {}
    }
};
#else
using Semaforo = std::binary_semaphore;
#endif
Semaforo ida{0}, vuelta{0};

void quedate_en(int cpu) {
    cpu_set_t esta;
    CPU_ZERO(&esta);
    CPU_SET(cpu, &esta);
    sched_setaffinity(0, sizeof esta, &esta);
}

// region: pelota
void devuelve(int cpu) {
    quedate_en(cpu);
    for (int i = 0; i < tandas * vueltas; i++) {
        ida.acquire();
        vuelta.release();
    }
}

// Lo que tarda una ida y vuelta en la mejor tanda, en microsegundos.
void saca(int cpu, double& mejor) {
    quedate_en(cpu);
    for (int t = 0; t < tandas; t++) {
        auto antes = reloj::now();
        for (int i = 0; i < vueltas; i++) {
            ida.release();
            vuelta.acquire();
        }
        microsegundos tarda = reloj::now() - antes;
        mejor = std::min(mejor, tarda.count() / vueltas);
    }
}
// endregion

void mide(const char* donde, int una, int otra) {
    double mejor = 1e9, dormido = 0;
    {
        std::jthread a{devuelve, otra};
        std::jthread b{[&] {
            saca(una, mejor);
            rusage uso;
            getrusage(RUSAGE_THREAD, &uso);
            dormido = double(uso.ru_nvcsw) / (tandas * vueltas);
        }};
    }
    std::println("{:26} {:6.2f} µs   {:.2f}", donde, mejor, dormido);
}

int main() {
    std::println("{:28}la vuelta   se duerme", "");
    mide("un procesador", 2, 2);
    mide("dos del mismo núcleo", 2, 10);
    mide("dos de núcleos distintos", 2, 4);
}
