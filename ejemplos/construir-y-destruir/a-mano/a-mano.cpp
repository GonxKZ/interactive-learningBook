#include <cstdio>
#include <cstdlib>
#include <new>

void* operator new(std::size_t bytes) {
    std::printf("  pide %zu bytes\n", bytes);
    if (void* sitio = std::malloc(bytes)) return sitio;
    throw std::bad_alloc{};
}

void operator delete(void* sitio) noexcept { std::free(sitio); }

void operator delete(void* sitio, std::size_t bytes) noexcept {
    std::printf("  libera %zu bytes\n", bytes);
    std::free(sitio);
}

struct SinMasa {};

class Particula {
public:
    explicit Particula(int masa) : masa_{masa} {
        if (masa_ <= 0) throw SinMasa{};
        std::puts("  construye");
    }
    ~Particula() { std::puts("  destruye"); }

private:
    int masa_;
};

// region: solucion
Particula* crear(int masa) {
    void* sitio = operator new(sizeof(Particula));
    try {
        return new (sitio) Particula{masa};
    } catch (...) {
        operator delete(sitio, sizeof(Particula));
        throw;
    }
}

void borrar(Particula* p) {
    if (p == nullptr) return;
    p->~Particula();
    operator delete(p, sizeof(Particula));
}
// endregion

int main() {
    std::puts("una con masa 5");
    borrar(crear(5));
    std::puts("una sin masa");
    try {
        borrar(crear(0));
    } catch (const SinMasa&) {
        std::puts("  no hay partícula");
    }
}
