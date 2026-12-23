#include <cstdio>
#include <cstdlib>
#include <expected>
#include <string_view>

struct Fallo {};

// region: niveles
[[gnu::noinline]] int excepcion(int niveles, int dato) {
    if (niveles == 0) {
        if (dato < 0) throw Fallo{};
        return dato;
    }
    return excepcion(niveles - 1, dato) + 1;
}

[[gnu::noinline]] bool codigo(int niveles, int dato, int& sale) {
    if (niveles == 0) {
        if (dato < 0) return false;
        sale = dato;
        return true;
    }
    if (!codigo(niveles - 1, dato, sale)) return false;
    ++sale;
    return true;
}

[[gnu::noinline]] std::expected<int, Fallo> esperado(int niveles, int dato) {
    if (niveles == 0) {
        if (dato < 0) return std::unexpected(Fallo{});
        return dato;
    }
    auto sale = esperado(niveles - 1, dato);
    if (!sale) return sale;
    return *sale + 1;
}
// endregion

int main(int, char** palabras) {
    const std::string_view manera = palabras[1];
    const int niveles = std::atoi(palabras[2]), dato = std::atoi(palabras[3]);
    const int veces = std::atoi(palabras[4]);
    long suma = 0;
    for (int i = 0; i < veces; ++i) {
        if (manera == "excepcion") {
            try {
                suma += excepcion(niveles, dato);
            } catch (const Fallo&) {
                suma -= 1;
            }
        } else if (manera == "codigo") {
            int sale = 0;
            suma += codigo(niveles, dato, sale) ? sale : -1;
        } else {
            auto sale = esperado(niveles, dato);
            suma += sale ? *sale : -1;
        }
    }
    std::printf("%ld\n", suma);
}
