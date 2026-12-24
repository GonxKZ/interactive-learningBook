// Lo que cuesta cada operación cuando nadie más usa la variable, contado
// en sumas encadenadas. El procesador hace una por ciclo.
#include <algorithm>
#include <atomic>
#include <chrono>
#include <print>
#include <sched.h>
#include <string_view>
#include <vector>
using enum std::memory_order;

constexpr int PASADAS = 2'000, TANDAS = 2'001;
alignas(64) std::atomic<long> a = 0;

/// La mediana de muchas tandas cortas, para que no cuenten las que el
/// sistema interrumpe.
template <class Pasada>
double tarda(Pasada pasada) {
    using reloj = std::chrono::steady_clock;
    std::vector<double> tandas(TANDAS);
    for (double &tanda : tandas) {
        auto antes = reloj::now();
        for (int i = 0; i < PASADAS; i++) pasada();
        tanda = std::chrono::duration<double>(reloj::now() - antes).count();
    }
    std::ranges::nth_element(tandas, tandas.begin() + TANDAS / 2);
    return tandas[TANDAS / 2];
}

/// Dieciséis veces lo mismo en cada pasada, para que el bucle no pese.
#define DIECISEIS(x) x x x x x x x x x x x x x x x x

int main() {
    cpu_set_t solo;
    CPU_ZERO(&solo);
    CPU_SET(2, &solo);
    sched_setaffinity(0, sizeof solo, &solo);

    double una_suma = tarda([] {
        static long n = 0;
        asm volatile(DIECISEIS("add %1, %0\n\t") : "+r"(n) : "r"(1L));
    });
    auto cuenta = [&](std::string_view que, auto pasada) {
        std::println("{:28}{:6.1f}", que, tarda(pasada) / una_suma);
    };
    std::println("{:28}{:>6}", "", "sumas");
    cuenta("leer, relaxed", [] { DIECISEIS((void)a.load(relaxed);) });
    cuenta("leer, acquire", [] { DIECISEIS((void)a.load(acquire);) });
    cuenta("leer, seq_cst", [] { DIECISEIS((void)a.load(seq_cst);) });
    cuenta("guardar, relaxed", [] { DIECISEIS(a.store(1, relaxed);) });
    cuenta("guardar, release", [] { DIECISEIS(a.store(1, release);) });
    cuenta("guardar, seq_cst", [] { DIECISEIS(a.store(1, seq_cst);) });
    cuenta("fetch_add, relaxed", [] {
        DIECISEIS(a.fetch_add(1, relaxed);) });
    cuenta("fetch_add, seq_cst", [] {
        DIECISEIS(a.fetch_add(1, seq_cst);) });
    cuenta("valla release", [] {
        DIECISEIS(std::atomic_thread_fence(release);) });
    cuenta("valla seq_cst", [] {
        DIECISEIS(std::atomic_thread_fence(seq_cst);) });
}
