#include <bit>
#include <cstdint>
#include <cstdlib>
#include <print>
#include <string_view>
#include <unordered_set>
#include <vector>

struct Disperso {
    std::vector<std::uint32_t> denso, esparcido;
    std::uint32_t cuantos = 0;
    explicit Disperso(std::uint32_t tope) : denso(tope), esparcido(tope) {}
    void vacia() { cuantos = 0; }
    void mete(std::uint32_t i) {
        if (esparcido[i] < cuantos && denso[esparcido[i]] == i) return;
        denso[cuantos] = i;
        esparcido[i] = cuantos++;
    }
    std::uint64_t suma() const {
        std::uint64_t total = 0;
        for (std::uint32_t k = 0; k < cuantos; k += 1) total += denso[k];
        return total;
    }
};

struct Bits { // un bit por número
    std::vector<std::uint64_t> palabras;
    explicit Bits(std::uint32_t tope) : palabras(tope / 64 + 1) {}
    void vacia() { std::fill(palabras.begin(), palabras.end(), 0); }
    void mete(std::uint32_t i) { palabras[i / 64] |= 1ull << i % 64; }
    std::uint64_t suma() const {
        std::uint64_t total = 0;
        for (std::size_t p = 0; p < palabras.size(); p += 1)
            for (auto uno = palabras[p]; uno != 0; uno &= uno - 1)
                total += 64 * p + std::countr_zero(uno);
        return total;
    }
};

struct Tabla {
    std::unordered_set<std::uint32_t> dentro;
    explicit Tabla(std::uint32_t) { dentro.reserve(1000); }
    void vacia() { dentro.clear(); }
    void mete(std::uint32_t i) { dentro.insert(i); }
    std::uint64_t suma() const {
        std::uint64_t total = 0;
        for (std::uint32_t i : dentro) total += i;
        return total;
    }
};

// region: rondas
// Vaciar, meter mil números y recorrerlos. Una y otra vez.
template <class C>
[[gnu::noinline]]
std::uint64_t rondas(C &conjunto, int cuantas, int bits) {
    std::uint32_t azar = 1;
    std::uint64_t total = 0;
    for (int ronda = 0; ronda < cuantas; ronda += 1) {
        conjunto.vacia();
        for (int k = 0; k < 1000; k += 1) {
            azar = azar * 1'664'525u + 1'013'904'223u;
            conjunto.mete(azar >> (32 - bits));
        }
        total += conjunto.suma();
    }
    return total;
}
// endregion

int main(int, char **palabra) {
    std::string_view cual = palabra[1];
    int bits = std::atoi(palabra[2]);
    std::uint32_t tope = 1u << bits;
    auto haz = [&](auto conjunto) {
        std::println("{}", rondas(conjunto, 200, bits));
    };
    if (cual == "disperso") haz(Disperso(tope));
    else if (cual == "bits") haz(Bits(tope));
    else haz(Tabla(tope));
}
