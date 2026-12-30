#include <cstdlib>
#include <cstring>
#include <new>
#include <print>

class Casilla {
public:
    Casilla() {}
    int valor() const { return valor_; }

    static void* operator new(std::size_t bytes) {
        void* sitio = std::malloc(bytes);
        if (sitio == nullptr) throw std::bad_alloc{};
        std::memset(sitio, 0, bytes);
        return sitio;
    }
    static void operator delete(void* sitio) { std::free(sitio); }

private:
    long otras_[2];
    int valor_;
};

void usar_un_rato(volatile char* nota) {
    for (std::size_t i = 0; i < sizeof(Casilla); ++i) nota[i] = 1;
}

int main() {
    char* nota = static_cast<char*>(std::malloc(sizeof(Casilla)));
    usar_un_rato(nota);
    std::free(nota);

    Casilla* casilla = new Casilla;
    std::println("vale {}", casilla->valor());
    delete casilla;
}
