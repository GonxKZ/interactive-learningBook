#include <cstdlib>
#include <new>
#include <print>
#include <string>
#include <vector>

// region: contar
long pedidas = 0;

void* operator new(std::size_t n) {
    ++pedidas;
    if (void* p = std::malloc(n)) return p;
    throw std::bad_alloc{};
}
void operator delete(void* p) noexcept { std::free(p); }
void operator delete(void* p, std::size_t) noexcept { std::free(p); }
// endregion

// region: notas
struct Nota {
    std::string texto;
};

struct NotaConDestructor {
    std::string texto;
    ~NotaConDestructor() {}
};
// endregion

// region: llenar
template <class T>
long llenar() {
    pedidas = 0;
    std::vector<T> notas;
    for (int i = 0; i < 1000; ++i) notas.emplace_back("una nota que no cabe en quince letras");
    return pedidas;
}
// endregion

int main() {
    std::println("Nota               pide memoria {} veces", llenar<Nota>());
    std::println("NotaConDestructor  pide memoria {} veces", llenar<NotaConDestructor>());
}
