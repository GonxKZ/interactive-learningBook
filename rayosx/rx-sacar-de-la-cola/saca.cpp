#include <atomic>

using enum std::memory_order;

struct Cola {
    alignas(64) std::atomic<long> arriba;
    alignas(64) std::atomic<long> abajo;
    alignas(64) std::atomic<int*> casillas[1024];
};

int* saca(Cola& c) {
    const long b = c.abajo.load(relaxed) - 1;
    c.abajo.store(b, relaxed);
    std::atomic_thread_fence(seq_cst);
    long a = c.arriba.load(relaxed);
    if (a > b) {
        c.abajo.store(b + 1, relaxed);
        return nullptr;
    }
    int* dato = c.casillas[b & 1023].load(relaxed);
    if (a < b) return dato;
    if (!c.arriba.compare_exchange_strong(a, a + 1, seq_cst, relaxed))
        dato = nullptr;
    c.abajo.store(b + 1, relaxed);
    return dato;
}
