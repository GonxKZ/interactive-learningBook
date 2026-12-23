#include <cmath>
#include <cstdint>
#include <deque>
#include <print>

// region: bloque
// En qué bloque cae el elemento i, si el bloque b tiene b + 1 casillas.
long bloque(long i) {
    return static_cast<long>(std::ceil((-3.0 + std::sqrt(9.0 + 8.0 * i)) / 2.0));
}
long casilla(long i) {
    const long b = bloque(i);
    return i - b * (b + 1) / 2;
}
// endregion

int main() {
    std::println("los diez primeros, como bloque:casilla");
    for (long i = 0; i < 10; ++i) std::print("{}:{} ", bloque(i), casilla(i));
    std::println("");

    long b = 0, c = 0;
    for (long i = 0; i < 10'000'000; ++i) {
        if (bloque(i) != b || casilla(i) != c) return 1;
        if (c++ == b) { ++b; c = 0; }
    }
    std::println("la fórmula acierta con diez millones de índices, en {} bloques", b + 1);

    std::deque<long> d;
    for (long i = 0; i < 1000; ++i) d.push_back(i);
    std::print("en la deque se salta de bloque en");
    for (long i = 1; i < 300; ++i)
        if (reinterpret_cast<std::uintptr_t>(&d[i]) -
                reinterpret_cast<std::uintptr_t>(&d[i - 1]) != sizeof(long))
            std::print(" {}", i);
    std::println("");
}
