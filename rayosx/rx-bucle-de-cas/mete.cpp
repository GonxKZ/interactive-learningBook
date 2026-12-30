#include <atomic>

using enum std::memory_order;

struct Nodo {
    long valor;
    Nodo* sig;
};

void mete(std::atomic<Nodo*>& cima, Nodo* nuevo) {
    Nodo* vista = cima.load(relaxed);
    do {
        nuevo->sig = vista;
    } while (!cima.compare_exchange_weak(vista, nuevo, release, relaxed));
}
