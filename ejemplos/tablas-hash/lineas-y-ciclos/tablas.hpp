#pragma once
#include <cstddef>
#include <cstdint>
#include <random>
#include <set>
#include <unordered_map>
#include <utility>
#include <vector>

using u64 = std::uint64_t;

struct Par {
    u64 clave = 0;  // el 0 es «vacía»
    u64 valor = 0;
};

// Las líneas de 64 bytes y las casillas por las que pasa una búsqueda.
struct Lineas {
    std::set<std::uintptr_t> vistas;
    std::size_t casillas = 0;

    void leer(const void* donde, std::size_t bytes) {
        const auto primero = reinterpret_cast<std::uintptr_t>(donde);
        vistas.insert(primero / 64);
        vistas.insert((primero + bytes - 1) / 64);
    }

    void mirar(const Par& par) {
        ++casillas;
        leer(&par, sizeof par);
    }
};

inline std::vector<Par> pedir_casillas(std::size_t n) { return std::vector<Par>(n + 4); }

// Las casillas van de cuatro en cuatro por línea.
inline Par* alinear(std::vector<Par>& sitio) {
    const auto sobran = reinterpret_cast<std::uintptr_t>(sitio.data()) % 64;
    return sitio.data() + (64 - sobran) % 64 / sizeof(Par);
}

// region: lineal
struct Lineal {
    std::vector<Par> sitio;
    Par* t;
    unsigned bits;

    explicit Lineal(unsigned b) : sitio(pedir_casillas(std::size_t{1} << b)), t(alinear(sitio)), bits(b) {}

    std::size_t mascara() const { return (std::size_t{1} << bits) - 1; }
    std::size_t suya(u64 k) const { return k * 0xb7d3'5a1e'9c46'f02bu >> (64 - bits); }

    void poner(u64 k, u64 v) {
        std::size_t i = suya(k);
        while (t[i].clave != 0) i = (i + 1) & mascara();
        t[i] = {k, v};
    }

    u64 buscar(u64 k) const {
        for (std::size_t i = suya(k);; i = (i + 1) & mascara()) {
            if (t[i].clave == k) return t[i].valor;
            if (t[i].clave == 0) return 0;
        }
    }

    void recorrer(u64 k, Lineas& l) const {
        for (std::size_t i = suya(k);; i = (i + 1) & mascara()) {
            l.mirar(t[i]);
            if (t[i].clave == k || t[i].clave == 0) return;
        }
    }
};
// endregion

// region: robin
struct RobinHood : Lineal {
    using Lineal::Lineal;

    std::size_t distancia(u64 k, std::size_t i) const { return (i - suya(k)) & mascara(); }

    void poner(u64 k, u64 v) {
        Par nuevo{k, v};
        std::size_t i = suya(k);
        for (std::size_t d = 0; t[i].clave != 0; ++d, i = (i + 1) & mascara()) {
            const std::size_t la_de_dentro = distancia(t[i].clave, i);
            if (la_de_dentro < d) {
                std::swap(t[i], nuevo);
                d = la_de_dentro;
            }
        }
        t[i] = nuevo;
    }

    u64 buscar(u64 k) const {
        std::size_t i = suya(k);
        for (std::size_t d = 0;; ++d, i = (i + 1) & mascara()) {
            if (t[i].clave == k) return t[i].valor;
            if (t[i].clave == 0 || distancia(t[i].clave, i) < d) return 0;
        }
    }

    void recorrer(u64 k, Lineas& l) const {
        std::size_t i = suya(k);
        for (std::size_t d = 0;; ++d, i = (i + 1) & mascara()) {
            l.mirar(t[i]);
            if (t[i].clave == k || t[i].clave == 0 || distancia(t[i].clave, i) < d) return;
        }
    }
};
// endregion

// region: cuco
struct Cuco {
    std::vector<Par> sitio;
    Par* t[2];
    unsigned bits;  // las casillas de cada una de las dos tablas son 2^bits
    u64 impar[2] = {0xb7d3'5a1e'9c46'f02bu, 0x5e21'90c7'3fd8'64a9u};

    explicit Cuco(unsigned b) : sitio(pedir_casillas(std::size_t{1} << b)), bits(b - 1) {
        t[0] = alinear(sitio);
        t[1] = t[0] + (std::size_t{1} << bits);
    }

    std::size_t suya(u64 k, int cual) const { return k * impar[cual] >> (64 - bits); }

    void poner(u64 k, u64 v) {
        Par nuevo{k, v};
        for (int paso = 0; nuevo.clave != 0; ++paso) {
            if (paso == 1000) throw "hay que rehacer las tablas";
            std::swap(nuevo, t[paso % 2][suya(nuevo.clave, paso % 2)]);
        }
    }

    u64 buscar(u64 k) const {
        const Par& una = t[0][suya(k, 0)];
        if (una.clave == k) return una.valor;
        const Par& otra = t[1][suya(k, 1)];
        return otra.clave == k ? otra.valor : 0;
    }

    void recorrer(u64 k, Lineas& l) const {
        const Par& una = t[0][suya(k, 0)];
        l.mirar(una);
        if (una.clave != k) l.mirar(t[1][suya(k, 1)]);
    }
};
// endregion

// region: listas
struct Listas {
    std::unordered_map<u64, u64> t;

    // Pone el primo siguiente de su lista. Sin pedirlo, elegiría otro tamaño por su cuenta.
    explicit Listas(unsigned bits) { t.rehash(std::size_t{1} << bits); }
    void poner(u64 k, u64 v) { t.emplace(k, v); }
    u64 buscar(u64 k) const {
        const auto donde = t.find(k);
        return donde == t.end() ? 0 : donde->second;
    }
};
// endregion
