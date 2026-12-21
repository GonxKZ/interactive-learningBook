#include <cstdlib>
#include <print>

// region: capas
struct Sistema {
    int llegan = 0;
    void* pedir(std::size_t n) {
        ++llegan;
        return std::malloc(n);
    }
    void liberar(void* p) { std::free(p); }
};

template <class Debajo>
struct ConLista : Debajo {
    struct Hueco {
        Hueco* siguiente;
    };
    Hueco* libre = nullptr;

    void* pedir(std::size_t n) {
        if (libre == nullptr) return Debajo::pedir(n);
        Hueco* h = libre;
        libre = h->siguiente;
        return h;
    }
    void liberar(void* p) {
        Hueco* h = static_cast<Hueco*>(p);
        h->siguiente = libre;
        libre = h;
    }
};

template <class Debajo>
struct ConCuenta : Debajo {
    int pedidas = 0;
    void* pedir(std::size_t n) {
        ++pedidas;
        return Debajo::pedir(n);
    }
};
// endregion

// region: uso
int main() {
    ConCuenta<ConLista<Sistema>> balas;
    for (int i = 0; i < 1000; ++i) {
        void* p = balas.pedir(48);
        balas.liberar(p);
    }
    std::println("{} peticiones, {} llegan a malloc", balas.pedidas, balas.llegan);
}
// endregion
