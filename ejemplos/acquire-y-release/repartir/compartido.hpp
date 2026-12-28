#include <atomic>

// Un valor y cuántos lo tienen. El último que se va lo destruye.
template <class T>
class Compartido {
    struct Caja {
        T valor;
        std::atomic<long> cuantos = 1;
    };
    Caja *caja = new Caja;

public:
    Compartido() = default;
    Compartido(Compartido const &otro) : caja{otro.caja} {
        caja->cuantos.fetch_add(1, std::memory_order::relaxed);
    }
    Compartido &operator=(Compartido const &) = delete;

    // region: soltar
    ~Compartido() {
        if (caja->cuantos.fetch_sub(1, AL_SOLTAR) > 1) return;
#ifdef CON_VALLA
        std::atomic_thread_fence(std::memory_order::acquire);
#endif
        delete caja;
    }
    // endregion

    T *operator->() const { return &caja->valor; }
};
