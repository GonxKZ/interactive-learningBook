#include <cstdio>
#include <cstdlib>
#include <new>

void* operator new(std::size_t bytes) {
    std::printf("  pide %zu bytes\n", bytes);
    if (void* sitio = std::malloc(bytes)) return sitio;
    throw std::bad_alloc{};
}

void operator delete(void* sitio) noexcept {
    std::puts("  libera");
    std::free(sitio);
}

void operator delete(void* sitio, std::size_t bytes) noexcept {
    std::printf("  libera %zu bytes\n", bytes);
    std::free(sitio);
}

class Particula {
public:
    Particula(int x, int v) : x_{x}, v_{v} { std::puts("  construye"); }
    ~Particula() { std::puts("  destruye"); }
    int x() const { return x_; }

private:
    int x_;
    int v_;
};
