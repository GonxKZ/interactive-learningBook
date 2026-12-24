#include <atomic>
using enum std::memory_order;

struct Tarifas {
    long cafe, tostada, desayuno;
};

long cobra(std::atomic<Tarifas*>& vigente, std::atomic<Tarifas*>& mira) {
    Tarifas* t = vigente.load(relaxed);
    for (;;) {
        mira.store(t, release);
        std::atomic_thread_fence(seq_cst);
        Tarifas* ahora = vigente.load(acquire);
        if (ahora == t) break;
        t = ahora;
    }
    long total = t->desayuno;
    mira.store(nullptr, release);
    return total;
}
