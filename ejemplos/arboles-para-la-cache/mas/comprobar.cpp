#include <cstdio>
#include <iterator>
#include <random>
#include <set>

#include "arbol-mas.hpp"

template <std::size_t Bytes>
bool probar() {
    std::mt19937 azar(1970);
    ArbolMas<Bytes> arbol;
    std::set<int> bueno;
    for (int i = 0; i < 20'000; ++i) {
        const int x = int(azar() % 100'000);
        arbol.insertar(x);
        bueno.insert(x);
        const int pide = int(azar() % 100'100);
        const int* sale = arbol.buscar(pide);
        const auto debe = bueno.lower_bound(pide);
        if ((sale == nullptr) != (debe == bueno.end()) || (sale && *sale != *debe)) return false;
        if (i % 100) continue;
        long suma = 0;
        int faltan = 300;
        for (auto it = debe; it != bueno.end() && faltan > 0; ++it, --faltan) suma += *it;
        if (arbol.sumar(pide, 300) != suma) return false;
    }
    using A = ArbolMas<Bytes>;
    std::printf("%5zu bytes   %4d claves en una hoja   %4d en un nodo interior   %d pisos\n", Bytes, A::EN_HOJA, A::DENTRO, arbol.pisos());
    return true;
}

int main() {
    const bool bien = probar<64>() && probar<128>() && probar<256>() && probar<512>() && probar<1024>() && probar<4096>();
    std::puts(bien ? "todas las búsquedas y las sumas salen como en std::set" : "MAL");
    return bien ? 0 : 1;
}
