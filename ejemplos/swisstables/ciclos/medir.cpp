#include <cstdio>
#include <memory>
#include <random>
#include <span>
#include <unordered_map>

#include "medir.hpp"
#include "suiza.hpp"

// region: lineal
// Sondeo lineal con las mismas parejas y la misma función. El 0 es «vacía».
struct Lineal {
    std::vector<Par> t;

    explicit Lineal(std::size_t casillas) : t(casillas) {}

    const Par* buscar(u64 k) const {
        for (std::size_t i = mezclar(k);; ++i) {
            const Par& par = t[i & (t.size() - 1)];
            if (par.clave == k) return &par;
            if (par.clave == 0) return nullptr;
        }
    }

    void colocar(Par par) {
        std::size_t i = mezclar(par.clave);
        while (t[i & (t.size() - 1)].clave != 0) ++i;
        t[i & (t.size() - 1)] = par;
    }
};
// endregion

// region: pidiendo
// La misma búsqueda, pidiendo antes las cuatro líneas de parejas del grupo.
struct Pidiendo {
    const Suiza<>& t;

    const Par* buscar(u64 k) const {
        const Par* grupo = &t.casilla[16 * (h1(mezclar(k)) & t.mascara())];
        for (int i = 0; i < 16; i += 4) __builtin_prefetch(grupo + i);
        return t.buscar(k);
    }
};
// endregion

struct Nodos {
    std::unordered_map<u64, u64> t;

    // Pone el primo siguiente de su lista. Sin pedirlo, elegiría otro tamaño por su cuenta.
    explicit Nodos(std::size_t casillas) { t.rehash(casillas); }

    const u64* buscar(u64 k) const {
        const auto donde = t.find(k);
        return donde == t.end() ? nullptr : &donde->second;
    }
};

struct Nada {
    static const void* buscar(u64) { return nullptr; }
};

// Las primeras 60 000 solo llenan las cachés. La `lfence` separa cada búsqueda de la siguiente.
template <class Tabla>
double ciclos_por_busqueda(const Tabla& t, const std::vector<u64>& claves) {
    const std::span todas(claves);
    for (u64 k : todas.first(60'000)) usar(t.buscar(k));
    const u64 antes = ciclos();
    for (u64 k : todas.subspan(60'000)) {
        const auto* donde = t.buscar(k);
        if (donde != nullptr) usar(*reinterpret_cast<const char*>(donde));
        asm volatile("lfence");
    }
    const u64 despues = ciclos();
    return double(despues - antes) / double(todas.size() - 60'000);
}

struct Caso {
    std::size_t casillas;
    int dieciseisavos;
    Nodos nodos;
    Lineal lineal;
    Suiza<> suiza;
    std::vector<u64> si, no;

    Caso(std::size_t c, int d) : casillas(c), dieciseisavos(d), nodos(c), lineal(c), suiza(c), si(80'000), no(80'000) {
        std::mt19937_64 azar(2026);
        std::vector<u64> dentro(casillas * static_cast<unsigned>(d) / 16);
        for (u64& k : dentro) k = azar();
        for (u64& k : si) k = dentro[azar() % dentro.size()];
        for (u64& k : no) k = azar();
        for (u64 k : dentro) {
            nodos.t.emplace(k, 1);
            lineal.colocar({k, 1});
            suiza.colocar({k, 1});
        }
    }

    void medir() const {
        auto fila = [&](const char* nombre, const auto& t) {
            std::printf("%zu %d %s %.1f %.1f\n", casillas * 16 >> 20, dieciseisavos, nombre, ciclos_por_busqueda(t, si),
                        ciclos_por_busqueda(t, no));
        };
        fila("nada", Nada{});
        fila("unordered_map", nodos);
        fila("lineal", lineal);
        fila("suiza", suiza);
        fila("suiza-pidiendo", Pidiendo{suiza});
    }
};

int main() {
    fijar();
    std::vector<std::unique_ptr<Caso>> casos;
    for (std::size_t casillas : {1u << 16, 1u << 22})
        for (int d : {7, 14}) casos.push_back(std::make_unique<Caso>(casillas, d));
    for (int tanda = 0; tanda < 15; ++tanda)
        for (const auto& caso : casos) caso->medir();
}
