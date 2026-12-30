#include <cstdio>
#include <cstdlib>
#include <new>
#include <string>

void* operator new(std::size_t bytes) {
    std::printf("  operator new(%zu)\n", bytes);
    if (void* sitio = std::malloc(bytes)) return sitio;
    throw std::bad_alloc{};
}

void* operator new(std::size_t bytes, std::align_val_t alineacion) {
    auto a = static_cast<std::size_t>(alineacion);
    std::printf("  operator new(%zu, align_val_t{%zu})\n", bytes, a);
    if (void* sitio = std::aligned_alloc(a, bytes)) return sitio;
    throw std::bad_alloc{};
}

void operator delete(void* sitio) noexcept { std::free(sitio); }
void operator delete(void* sitio, std::size_t) noexcept { std::free(sitio); }
void operator delete(void* sitio, std::align_val_t) noexcept { std::free(sitio); }
void operator delete(void* sitio, std::size_t, std::align_val_t) noexcept { std::free(sitio); }

struct alignas(64) Linea {
    char bytes[64];
};

struct Ficha {
    int numero;
    static void* operator new(std::size_t bytes) {
        std::printf("  Ficha::operator new(%zu)\n", bytes);
        return ::operator new(bytes);
    }
    static void operator delete(void* sitio) { ::operator delete(sitio); }
};

int main() {
    std::puts("new int");
    delete new int{1};
    std::puts("new Linea");
    delete new Linea{};
    std::puts("new Ficha");
    delete new Ficha{7};
    std::puts("un std::string de 15 letras");
    std::string corto(15, 'a');
    std::puts("un std::string de 16 letras");
    std::string largo(16, 'a');
}
