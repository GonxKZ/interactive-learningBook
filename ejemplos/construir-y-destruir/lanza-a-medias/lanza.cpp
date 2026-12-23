#include <cstdio>
#include <cstdlib>
#include <new>

void* operator new(std::size_t bytes) {
    std::printf("pide %zu bytes\n", bytes);
    if (void* sitio = std::malloc(bytes)) return sitio;
    throw std::bad_alloc{};
}

void operator delete(void* sitio, std::size_t bytes) noexcept {
    std::printf("libera %zu bytes\n", bytes);
    std::free(sitio);
}

void operator delete(void* sitio) noexcept { std::free(sitio); }

struct SinMasa {};

class Particula {
public:
    explicit Particula(int masa) : masa_{masa} {
        if (masa_ <= 0) throw SinMasa{};
        std::puts("construida");
    }
    ~Particula() { std::puts("destruida"); }

private:
    int masa_;
};

int main() {
    try {
        Particula* p = new Particula{0};
        std::puts("esta línea no se ejecuta");
        delete p;
    } catch (const SinMasa&) {
        std::puts("capturada");
    }
}
