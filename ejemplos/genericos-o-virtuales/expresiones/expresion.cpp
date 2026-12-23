#include "nombre.hpp"
#include <cstddef>
#include <cstdlib>
#include <new>
#include <print>
#include <vector>

int peticiones = 0, pasadas = 0;
void* operator new(std::size_t n) { return ++peticiones, std::malloc(n); }
void operator delete(void* p) noexcept { std::free(p); }
void operator delete(void* p, std::size_t) noexcept { std::free(p); }

template <typename I, typename D>
struct Suma {
    I const& izquierda;
    D const& derecha;
    double operator[](std::size_t i) const {
        return izquierda[i] + derecha[i];
    }
};

struct Vector {
    std::vector<double> v;
    double operator[](std::size_t i) const { return v[i]; }
    template <typename I, typename D>
    Vector& operator=(Suma<I, D> const& suma) {
        ++pasadas;
        for (std::size_t i = 0; i < v.size(); ++i) v[i] = suma[i];
        return *this;
    }
};

template <typename I, typename D>
Suma<I, D> operator+(I const& a, D const& b) { return {a, b}; }

int main() {
    Vector a{{1, 2, 3}}, b{{10, 20, 30}}, c{{100, 200, 300}}, d{{0, 0, 0}};
    peticiones = 0;
    d = a + b + c;
    int fueron = peticiones;
    std::println("{} con {} pasadas y {} peticiones", d.v, pasadas,
                 fueron);
    std::println("{}", nombre<decltype(a + b + c)>());
#ifdef COLGAR
    auto suma = a + b + c;
    std::println("{}", suma[0]);
#endif
}
