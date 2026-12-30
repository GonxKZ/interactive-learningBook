#include <cstdio>
#include <memory>

#include "tablas.hpp"

// region: nodos
// Los nodos de std::unordered_map, en el orden en que están enlazados. Cada uno guarda
// el puntero al siguiente y detrás la pareja. La casilla apunta al nodo anterior al primero.
struct Nodos {
    const std::unordered_map<u64, u64>& t;
    std::vector<const std::pair<const u64, u64>*> nodo;
    std::vector<int> primero;

    explicit Nodos(const Listas& listas) : t(listas.t), primero(t.bucket_count(), -1) {
        for (const auto& pareja : t) {
            int& p = primero[t.bucket(pareja.first)];
            if (p < 0) p = static_cast<int>(nodo.size());
            nodo.push_back(&pareja);
        }
    }

    static const u64* siguiente(const std::pair<const u64, u64>* pareja) { return &pareja->first - 1; }

    void recorrer(u64 k, Lineas& l) const {
        const std::size_t casilla = t.bucket(k);
        l.vistas.insert(casilla / 8);  // las casillas son punteros, ocho por línea
        if (primero[casilla] < 0) return;
        auto i = static_cast<std::size_t>(primero[casilla]);
        if (i > 0) l.leer(siguiente(nodo[i - 1]), 8);
        for (;; ++i) {
            l.leer(&nodo[i]->first, 8);
            if (nodo[i]->first == k) return l.leer(&nodo[i]->second, 8);
            l.leer(siguiente(nodo[i]), 8);
            if (i + 1 == nodo.size()) return;
            // Para saber si el que viene es de otra casilla hay que leer su clave.
            l.leer(&nodo[i + 1]->first, 8);
            if (t.bucket(nodo[i + 1]->first) != casilla) return;
        }
    }
};
// endregion

struct Media {
    double casillas = 0, lineas = 0;
};

template <class Tabla>
Media media(const Tabla& t, const std::vector<u64>& claves) {
    std::size_t casillas = 0, lineas = 0;
    for (u64 k : claves) {
        Lineas l;
        t.recorrer(k, l);
        casillas += l.casillas;
        lineas += l.vistas.size();
    }
    return {double(casillas) / double(claves.size()), double(lineas) / double(claves.size())};
}

int main() {
    const std::size_t casillas = 65'536;
    std::printf("65536 casillas, y %zu en unordered_map\n", Listas(16).t.bucket_count());
    std::puts("                            si está           si no está");
    std::puts("carga                 casillas  líneas     casillas  líneas");
    for (int carga : {45, 75, 90}) {
        const std::size_t n = casillas * static_cast<unsigned>(carga) / 100;
        std::mt19937_64 azar(2026);
        std::vector<u64> dentro(n), fuera(100'000);
        for (u64& k : dentro) k = azar();
        for (u64& k : fuera) k = azar();
        Listas listas(16);
        Lineal lineal(16);
        RobinHood robin(16);
        std::unique_ptr<Cuco> cuco;
        if (carga < 50) cuco = std::make_unique<Cuco>(16);
        for (u64 k : dentro) {
            listas.poner(k, 1);
            lineal.poner(k, 1);
            robin.poner(k, 1);
            if (cuco) cuco->poner(k, 1);
        }
        const Nodos nodos(listas);
        std::printf("%.2f unordered_map %12s %7.2f %12s %7.2f\n", carga / 100.0, "-", media(nodos, dentro).lineas, "-",
                    media(nodos, fuera).lineas);
        auto fila = [&](const char* nombre, const auto& t) {
            const Media si = media(t, dentro), no = media(t, fuera);
            std::printf("%.2f %-13s %12.2f %7.2f %12.2f %7.2f\n", carga / 100.0, nombre, si.casillas, si.lineas,
                        no.casillas, no.lineas);
        };
        fila("lineal", lineal);
        fila("robin-hood", robin);
        if (cuco) fila("cuco", *cuco);
    }
}
