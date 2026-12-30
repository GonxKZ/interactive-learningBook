#pragma once
#include <algorithm>
#include <climits>
#include <cstdint>
#include <memory>
#include <new>
#include <vector>

// Un árbol B+ de enteros con nodos de un tamaño fijo. Todas las claves están en las hojas.
template <std::size_t Bytes>
class ArbolMas {
public:
    // region: nodos
    static constexpr int EN_HOJA = (Bytes - 16) / 4;     // el resto de la hoja son la cuenta y la siguiente
    static constexpr int DENTRO = (Bytes - 16) / 12;     // cada clave viene con un hijo, y hay un hijo más

    struct alignas(Bytes) Hoja {
        int claves[EN_HOJA];
        int cuantas = 0;
        Hoja* siguiente = nullptr;
    };

    struct alignas(Bytes) Interior {
        int claves[DENTRO];
        int cuantas = 0;
        void* hijos[DENTRO + 1];
    };
    static_assert(sizeof(Hoja) == Bytes && sizeof(Interior) == Bytes);
    // endregion

    ArbolMas() : raiz_(nueva_hoja()) {}
    ArbolMas(const ArbolMas&) = delete;
    ArbolMas& operator=(const ArbolMas&) = delete;

    // region: cuantas-menores
    // Cuántas claves del nodo son menores que x. Las casillas vacías tienen el mayor entero y no cuentan.
    template <int N>
    static int menores(const int (&claves)[N], int x) {
        int m = 0;
        for (int c : claves) m += c < x;
        return m;
    }
    // endregion

    // region: buscar
    // Dónde está la primera clave que no es menor que x, o un puntero nulo.
    const int* buscar(int x) const {
        const void* n = raiz_;
        for (int piso = pisos_; piso > 1; --piso) {
            const auto* interior = static_cast<const Interior*>(n);
            n = interior->hijos[menores(interior->claves, x)];
        }
        const auto* hoja = static_cast<const Hoja*>(n);
        const int i = menores(hoja->claves, x);
        if (i < hoja->cuantas) return &hoja->claves[i];
        return hoja->siguiente ? &hoja->siguiente->claves[0] : nullptr;
    }
    // endregion

    // region: recorrer
    // Suma las `cuantas` claves que hay a partir de x. Encuentra la hoja y ya no vuelve a subir.
    long sumar(int x, int cuantas) const {
        const void* n = raiz_;
        for (int piso = pisos_; piso > 1; --piso) {
            const auto* interior = static_cast<const Interior*>(n);
            n = interior->hijos[menores(interior->claves, x)];
        }
        const auto* hoja = static_cast<const Hoja*>(n);
        long suma = 0;
        for (int i = menores(hoja->claves, x); hoja && cuantas > 0; hoja = hoja->siguiente, i = 0)
            for (; i < hoja->cuantas && cuantas > 0; ++i, --cuantas) suma += hoja->claves[i];
        return suma;
    }
    // endregion

    void insertar(int x) {
        const Sube s = insertar(raiz_, pisos_, x);
        if (!s.derecha) return;
        Interior* r = nuevo_interior();
        r->claves[0] = s.clave;
        r->hijos[0] = raiz_;
        r->hijos[1] = s.derecha;
        r->cuantas = 1;
        raiz_ = r;
        ++pisos_;
    }

    // Las direcciones de los nodos por los que pasa una búsqueda.
    std::vector<const void*> camino(int x) const {
        std::vector<const void*> pasa{raiz_};
        for (int piso = pisos_; piso > 1; --piso) {
            const auto* interior = static_cast<const Interior*>(pasa.back());
            pasa.push_back(interior->hijos[menores(interior->claves, x)]);
        }
        return pasa;
    }

    int pisos() const { return pisos_; }
    std::size_t bytes() const { return (hojas_.size() + interiores_.size()) * Bytes; }

private:
    struct Sube {
        int clave = 0;
        void* derecha = nullptr;
    };

    // region: partir-hoja
    // La hoja está llena. La mitad de arriba va a una nueva y al padre sube una copia de su última clave de abajo.
    Sube partir(Hoja& h) {
        Hoja* nueva = nueva_hoja();
        const int quedan = (EN_HOJA + 1) / 2;
        std::copy(h.claves + quedan, h.claves + EN_HOJA, nueva->claves);
        std::fill(h.claves + quedan, h.claves + EN_HOJA, INT_MAX);
        nueva->cuantas = EN_HOJA - quedan;
        h.cuantas = quedan;
        nueva->siguiente = h.siguiente;
        h.siguiente = nueva;
        return {h.claves[quedan - 1], nueva};
    }
    // endregion

    Sube partir(Interior& n) {
        Interior* nuevo = nuevo_interior();
        const int quedan = DENTRO / 2;
        const int sube = n.claves[quedan];
        std::copy(n.claves + quedan + 1, n.claves + DENTRO, nuevo->claves);
        std::copy(n.hijos + quedan + 1, n.hijos + DENTRO + 1, nuevo->hijos);
        std::fill(n.claves + quedan, n.claves + DENTRO, INT_MAX);
        nuevo->cuantas = DENTRO - quedan - 1;
        n.cuantas = quedan;
        return {sube, nuevo};
    }

    Sube insertar(void* donde, int piso, int x) {
        if (piso == 1) {
            Hoja& h = *static_cast<Hoja*>(donde);
            const int i = menores(h.claves, x);
            if (i < h.cuantas && h.claves[i] == x) return {};
            if (h.cuantas == EN_HOJA) {
                const Sube s = partir(h);
                insertar(x > s.clave ? s.derecha : donde, 1, x);
                return s;
            }
            std::copy_backward(h.claves + i, h.claves + h.cuantas, h.claves + h.cuantas + 1);
            h.claves[i] = x;
            ++h.cuantas;
            return {};
        }
        Interior& n = *static_cast<Interior*>(donde);
        const int i = menores(n.claves, x);
        const Sube s = insertar(n.hijos[i], piso - 1, x);
        if (!s.derecha) return {};
        if (n.cuantas < DENTRO) {
            meter(n, s);
            return {};
        }
        const Sube arriba = partir(n);
        meter(s.clave > arriba.clave ? *static_cast<Interior*>(arriba.derecha) : n, s);
        return arriba;
    }

    static void meter(Interior& n, const Sube& s) {
        const int i = menores(n.claves, s.clave);
        std::copy_backward(n.claves + i, n.claves + n.cuantas, n.claves + n.cuantas + 1);
        std::copy_backward(n.hijos + i + 1, n.hijos + n.cuantas + 1, n.hijos + n.cuantas + 2);
        n.claves[i] = s.clave;
        n.hijos[i + 1] = s.derecha;
        ++n.cuantas;
    }

    Hoja* nueva_hoja() {
        hojas_.push_back(std::make_unique<Hoja>());
        std::ranges::fill(hojas_.back()->claves, INT_MAX);
        return hojas_.back().get();
    }

    Interior* nuevo_interior() {
        interiores_.push_back(std::make_unique<Interior>());
        std::ranges::fill(interiores_.back()->claves, INT_MAX);
        return interiores_.back().get();
    }

    std::vector<std::unique_ptr<Hoja>> hojas_;
    std::vector<std::unique_ptr<Interior>> interiores_;
    void* raiz_;
    int pisos_ = 1;
};
