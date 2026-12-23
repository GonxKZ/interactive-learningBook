#include <atomic>
#include <print>
#include <thread>
using enum std::memory_order;

#ifdef RELAJADO
constexpr auto avisa = relaxed, mira = relaxed;
#else
constexpr auto avisa = release, mira = acquire;
#endif

int dato = 0;
std::atomic<bool> listo = false;

int main() {
    std::jthread escribe{[] {
        dato = 42;
        listo.store(true, avisa);
    }};
    while (!listo.load(mira)) {}
    std::println("{}", dato);
}
