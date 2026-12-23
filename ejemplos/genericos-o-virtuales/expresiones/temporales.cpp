#include <cstddef>
#include <cstdlib>
#include <new>
#include <print>
#include <vector>

int peticiones = 0, pasadas = 0;
void* operator new(std::size_t n) { return ++peticiones, std::malloc(n); }
void operator delete(void* p) noexcept { std::free(p); }
void operator delete(void* p, std::size_t) noexcept { std::free(p); }

struct Vector {
    std::vector<double> v;
    double operator[](std::size_t i) const { return v[i]; }
};
Vector operator+(Vector const& a, Vector const& b) {
    ++pasadas;
    Vector suma{std::vector<double>(a.v.size())};
    for (std::size_t i = 0; i < a.v.size(); ++i) suma.v[i] = a[i] + b[i];
    return suma;
}

int main() {
    Vector a{{1, 2, 3}}, b{{10, 20, 30}}, c{{100, 200, 300}}, d{{0, 0, 0}};
    peticiones = 0;
    d = a + b + c;
    std::println("{} con {} pasadas y {} peticiones", d.v, pasadas,
                 peticiones);
}
