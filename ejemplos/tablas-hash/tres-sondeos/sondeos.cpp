#include <cstdint>
#include <cstdio>
#include <random>
#include <vector>

using Clave = std::uint64_t;
constexpr unsigned bits = 20;
constexpr std::uint64_t casillas = 1u << bits;

std::uint64_t mezclar(Clave k) { return k * 0xb7d3'5a1e'9c46'f02bu; }

// region: secuencias
// Dónde se mira en el intento j. El último dato son los bits que no ha usado la primera casilla.
struct Lineal {
    static std::uint64_t ir(std::uint64_t primera, std::uint64_t j, std::uint64_t) {
        return primera + j;
    }
};

struct Cuadratico {
    static std::uint64_t ir(std::uint64_t primera, std::uint64_t j, std::uint64_t) {
        return primera + j * (j + 1) / 2;
    }
};

struct Doble {
    static std::uint64_t ir(std::uint64_t primera, std::uint64_t j, std::uint64_t resto) {
        return primera + j * (resto | 1);
    }
};
// endregion

struct Cuenta {
    double casillas;
    double lineas;
};

// region: tabla
template <class Secuencia>
struct Tabla {
    std::vector<Clave> casilla = std::vector<Clave>(casillas);  // el 0 es «vacía»
    std::uint64_t miradas = 0;
    std::uint64_t lineas = 0;

    // Dónde está la clave, o la primera casilla vacía de su secuencia.
    std::uint64_t buscar(Clave k) {
        const std::uint64_t h = mezclar(k);
        std::uint64_t anterior = ~std::uint64_t{0};
        for (std::uint64_t j = 0;; ++j) {
            const std::uint64_t i = Secuencia::ir(h >> (64 - bits), j, h) % casillas;
            ++miradas;
            lineas += i / 8 != anterior;
            anterior = i / 8;
            if (casilla[i] == k || casilla[i] == 0) return i;
        }
    }
};
// endregion

template <class Secuencia>
Cuenta contar(Tabla<Secuencia>& t, const std::vector<Clave>& claves) {
    t.miradas = t.lineas = 0;
    for (Clave k : claves) t.buscar(k);
    return {double(t.miradas) / double(claves.size()), double(t.lineas) / double(claves.size())};
}

template <class Secuencia>
void probar(const char* nombre, double carga) {
    std::mt19937_64 azar(2026);
    std::vector<Clave> dentro(std::size_t(carga * casillas)), fuera(500'000);
    for (Clave& k : dentro) k = azar();
    for (Clave& k : fuera) k = azar();
    Tabla<Secuencia> t;
    for (Clave k : dentro) t.casilla[t.buscar(k)] = k;
    const Cuenta si = contar(t, dentro), no = contar(t, fuera);
    std::printf("%.2f %-11s %8.2f %8.2f %12.2f %8.2f\n", carga, nombre, si.casillas, no.casillas, si.lineas, no.lineas);
}

int main() {
    std::puts("                  casillas miradas      líneas de caché");
    std::puts("carga              si está  si no        si está  si no");
    for (double carga : {0.5, 0.75, 0.9}) {
        probar<Lineal>("lineal", carga);
        probar<Cuadratico>("cuadrático", carga);
        probar<Doble>("doble", carga);
    }
}
