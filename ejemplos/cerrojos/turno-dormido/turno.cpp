// Un cerrojo de tiquetes en el que se duerme quien espera.
#include <atomic>
#include <climits>
#include <linux/futex.h>
#include <mutex>
#include <print>
#include <sys/syscall.h>
#include <thread>
#include <unistd.h>
#include <vector>

// region: turno
class PorTurno {
    std::atomic<unsigned> siguiente = 0, toca = 0;

  public:
    void lock() {
        const unsigned mio = siguiente.fetch_add(1);
        for (unsigned va = toca.load(); va != mio; va = toca.load())
            syscall(SYS_futex, &toca, FUTEX_WAIT_PRIVATE, va, nullptr);
    }
    void unlock() {
        const unsigned va = toca.fetch_add(1) + 1;
        if (va != siguiente.load()) // hay alguien con número
            syscall(SYS_futex, &toca, FUTEX_WAKE_PRIVATE, INT_MAX);
    }
};
// endregion

int main() {
    PorTurno cerrojo;
    long sumas = 0;
    {
        std::vector<std::jthread> hilos;
        for (int h = 0; h < 8; h++)
            hilos.emplace_back([&] {
                for (int i = 0; i < 50'000; i++) {
                    std::lock_guard mientras{cerrojo};
                    sumas = sumas + 1;
                }
            });
    }
    std::println("{}", sumas);
}
