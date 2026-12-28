#include <cstdlib>
#include <functional>
#include <new>
#include <print>
#include <string>

int peticiones = 0;
void* operator new(std::size_t n) { return ++peticiones, std::malloc(n); }
void operator delete(void* p) noexcept { std::free(p); }
void operator delete(void* p, std::size_t) noexcept { std::free(p); }

struct Contador {
    long veces = 0, tope = 9, paso = 1;
    std::function<long()> sumar() {
        return [this] { return veces += paso; };
    }
    std::function<long()> sumar_copia() {
        return [*this]() mutable { return veces += paso; };
    }
};

int main() {
    long a = 1, b = 2, c = 3;
    std::string s = "hola";
    Contador k;
    auto cuantas = [](auto hacer) {
        peticiones = 0;
        std::function<long()> f = hacer();
        std::print("{} ", peticiones);
    };
    cuantas([&] { return [&a] { return a; }; });
    cuantas([&] { return [&a, &b, &c] { return a + b + c; }; });
    cuantas([&] { return [s] { return long(s.size()); }; });
    cuantas([&] { return k.sumar(); });
    cuantas([&] { return k.sumar_copia(); });
    std::println();
}
