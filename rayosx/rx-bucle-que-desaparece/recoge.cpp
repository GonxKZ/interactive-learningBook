#include <atomic>

extern int dato;
extern bool listo;
extern std::atomic<bool> avisado;

int recoge() {
    while (!listo) {}
    return dato;
}

int recoge_atomica() {
    while (!avisado.load(std::memory_order_relaxed)) {}
    return dato;
}
