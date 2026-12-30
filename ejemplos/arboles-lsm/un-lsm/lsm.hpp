// Un árbol LSM pequeño que escribe archivos de verdad.
#pragma once
#include <algorithm>
#include <cstdint>
#include <filesystem>
#include <fstream>
#include <map>
#include <optional>
#include <string>
#include <utility>
#include <vector>

using Clave = std::uint64_t;
using Valor = std::uint64_t;
struct Entrada {
    Clave clave;
    Valor valor;
};

inline constexpr Valor BORRADA = ~Valor{0};
inline constexpr std::size_t RAZON = 4;

// Lo que se lee de una vez. 256 entradas de 16 bytes son 4096.
inline std::size_t por_bloque = 256;

struct Cuentas {
    long escritos = 0;
    long leidos = 0;
};
inline Cuentas bloques;

// Un filtro de Bloom con diez bits por clave y siete posiciones.
class Filtro {
    std::vector<bool> bits;
    static Clave revuelve(Clave c) {
        c = (c ^ (c >> 30)) * 0xbf58476d1ce4e5b9;
        c = (c ^ (c >> 27)) * 0x94d049bb133111eb;
        return c ^ (c >> 31);
    }

public:
    explicit Filtro(std::size_t claves) : bits(claves * 10 + 1) {}
    void apunta(Clave c) {
        const Clave a = revuelve(c), b = revuelve(a) | 1;
        for (Clave i = 0; i < 7; ++i)
            bits[(a + i * b) % bits.size()] = true;
    }
    bool puede_estar(Clave c) const {
        const Clave a = revuelve(c), b = revuelve(a) | 1;
        for (Clave i = 0; i < 7; ++i)
            if (!bits[(a + i * b) % bits.size()]) return false;
        return true;
    }
};
inline bool con_filtros = true;

// Lo que se guarda en memoria de cada tabla.
// Las entradas están en el disco.
struct Tabla {
    std::string archivo;
    std::size_t entradas = 0;
    std::vector<Clave> indice;  // la primera clave de cada bloque
    Filtro filtro{0};
};

// Recibe las entradas de menor a mayor y las deja en un archivo.
class Escritor {
    static inline int siguiente = 0;
    std::string archivo = "tabla-" + std::to_string(++siguiente);
    std::ofstream salida{archivo, std::ios::binary};
    std::vector<Entrada> bloque;
    std::vector<Clave> indice, claves;

    void escribe(const auto& cosas) {
        salida.write(reinterpret_cast<const char*>(cosas.data()),
                     cosas.size() * sizeof cosas[0]);
    }
    // region: suelta-bloque
    void suelta_bloque() {
        indice.push_back(bloque.front().clave);
        escribe(bloque);
        bloque.clear();
        ++bloques.escritos;
    }
    // endregion

public:
    // region: escribir-tabla
    void pon(Entrada e) {
        bloque.push_back(e);
        claves.push_back(e.clave);
        if (bloque.size() == por_bloque) suelta_bloque();
    }
    Tabla cierra() {
        if (!bloque.empty()) suelta_bloque();
        escribe(indice);
        escribe(std::vector<std::uint64_t>{claves.size(), indice.size()});
        salida.close();

        Filtro filtro(claves.size());
        for (Clave c : claves) filtro.apunta(c);
        return {archivo, claves.size(), indice, filtro};
    }
    // endregion
};

inline std::vector<Entrada> lee_bloque(const Tabla& t, std::size_t cual) {
    const std::size_t desde = cual * por_bloque;
    std::vector<Entrada> bloque(
        std::min(por_bloque, t.entradas - desde));
    std::ifstream f(t.archivo, std::ios::binary);
    f.seekg(static_cast<std::streamoff>(desde * sizeof(Entrada)));
    f.read(reinterpret_cast<char*>(bloque.data()),
           static_cast<std::streamsize>(bloque.size() * sizeof(Entrada)));
    ++bloques.leidos;
    return bloque;
}

// region: en-una-tabla
inline std::optional<Valor> busca_en(const Tabla& t, Clave c) {
    if (con_filtros && !t.filtro.puede_estar(c)) return {};

    const auto sigue = std::ranges::upper_bound(t.indice, c);
    if (sigue == t.indice.begin()) return {};
    const auto bloque = lee_bloque(t, sigue - t.indice.begin() - 1);

    const auto e =
        std::ranges::lower_bound(bloque, c, {}, &Entrada::clave);
    if (e == bloque.end() || e->clave != c) return {};
    return e->valor;
}
// endregion

// Recorre una tabla de menor a mayor con un solo bloque en memoria.
class Lector {
    const Tabla* tabla;
    std::vector<Entrada> bloque;
    std::size_t vistas = 0;

public:
    explicit Lector(const Tabla& t) : tabla(&t) {}
    bool queda() const { return vistas < tabla->entradas; }
    Entrada actual() {
        if (bloque.empty())
            bloque = lee_bloque(*tabla, vistas / por_bloque);
        return bloque[vistas % por_bloque];
    }
    void avanza() {
        if (++vistas % por_bloque == 0) bloque.clear();
    }
};

// region: fundir
// Las tablas llegan de la más nueva a la más vieja.
inline Tabla funde(const std::vector<Tabla>& tablas, bool nada_debajo) {
    std::vector<Lector> lectores(tablas.begin(), tablas.end());
    Escritor nueva;
    for (;;) {
        Lector* menor = nullptr;
        for (Lector& l : lectores)
            if (l.queda() &&
                (!menor || l.actual().clave < menor->actual().clave))
                menor = &l;
        if (!menor) return nueva.cierra();

        const Entrada gana = menor->actual();
        for (Lector& l : lectores)
            if (l.queda() && l.actual().clave == gana.clave) l.avanza();
        if (gana.valor != BORRADA || !nada_debajo) nueva.pon(gana);
    }
}
// endregion

enum class Politica { niveles, tamanos };

class Lsm {
    Politica politica;
    std::size_t caben;

public:
    std::map<Clave, Valor> memtable;
    // En cada nivel, la tabla más nueva va delante.
    std::vector<std::vector<Tabla>> niveles;

    Lsm(Politica p, std::size_t en_memoria)
        : politica(p), caben(en_memoria) {}

    // region: poner
    void pon(Clave c, Valor v) {
        memtable[c] = v;
        if (memtable.size() == caben) vuelca();
    }
    void vuelca() {
        Escritor nueva;
        for (const auto& [clave, valor] : memtable)
            nueva.pon({clave, valor});
        memtable.clear();
        recibe(0, nueva.cierra());
    }
    // endregion

    void borra(Clave c) { pon(c, BORRADA); }

    // region: buscar
    std::optional<Valor> busca(Clave c) const {
        if (const auto e = memtable.find(c); e != memtable.end())
            return si_vale(e->second);
        for (const auto& nivel : niveles)
            for (const Tabla& t : nivel)
                if (const auto v = busca_en(t, c)) return si_vale(*v);
        return {};
    }
    static std::optional<Valor> si_vale(Valor v) {
        if (v == BORRADA) return {};
        return v;
    }
    // endregion

    // Todas las tablas en una, la del fondo.
    void funde_todo() {
        std::vector<Tabla> todas;
        for (auto& nivel : niveles) {
            todas.insert(todas.end(), nivel.begin(), nivel.end());
            nivel.clear();
        }
        niveles.back() = {funde(todas, true)};
        tira(todas);
    }

private:
    static void tira(const std::vector<Tabla>& viejas) {
        for (const Tabla& t : viejas) std::filesystem::remove(t.archivo);
    }

    // region: recibir
    void recibe(std::size_t n, Tabla nueva) {
        if (n == niveles.size()) niveles.emplace_back();
        auto& nivel = niveles[n];
        nivel.insert(nivel.begin(), std::move(nueva));

        const bool por_niveles = politica == Politica::niveles;
        if (nivel.size() == (por_niveles ? 2 : RAZON)) {
            Tabla junta = funde(nivel, nada_debajo_de(n));
            tira(nivel);
            nivel = {std::move(junta)};
            if (!por_niveles) baja(n);
        }
        if (por_niveles && nivel[0].entradas >= tope(n)) baja(n);
    }
    // endregion

    void baja(std::size_t n) {
        Tabla t = std::move(niveles[n][0]);
        niveles[n].clear();
        recibe(n + 1, std::move(t));
    }
    bool nada_debajo_de(std::size_t n) const {
        return std::all_of(niveles.begin() + n + 1, niveles.end(),
                           [](auto& nivel) { return nivel.empty(); });
    }
    std::size_t tope(std::size_t n) const {
        std::size_t t = caben;
        for (std::size_t i = 0; i <= n; ++i) t *= RAZON;
        return t;
    }
};
