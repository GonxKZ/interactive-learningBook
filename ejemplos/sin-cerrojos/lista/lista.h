#pragma once
#include <atomic>
#include <climits>
#include <cstdint>
#include <memory>
#include <vector>

// region: enlace
struct Nodo;
// La dirección de un Nodo es múltiplo de 8 y su último bit sobra.
// Ahí se apunta si el nodo que tiene este enlace está borrado.
using Enlace = std::uintptr_t;

inline bool borrado(Enlace e) { return (e & 1) != 0; }
inline Enlace con_marca(Enlace e) { return e | 1; }
inline Nodo* a_quien(Enlace e) {
    return reinterpret_cast<Nodo*>(e & ~Enlace{1});
}
inline Enlace hacia(Nodo* n) { return reinterpret_cast<Enlace>(n); }
// endregion

struct Nodo {
    int clave = 0;
    std::atomic<Enlace> sig = 0;
};

// Una lista en orden. Los nodos que se quitan no se liberan: cuándo se
// puede es otro problema.
template <bool marca>
class Lista {
    Nodo fin{INT_MAX};
    Nodo principio{INT_MIN, hacia(&fin)};

    struct Sitio {
        Nodo* izquierda;
        Nodo* derecha;
    };

    // region: busca
    // El primero que no es menor y el que va justo antes. De camino,
    // desengancha los borrados que encuentra.
    Sitio busca(int clave) {
        for (;;) {
            Nodo* izquierda = &principio;
            Nodo* aqui = a_quien(izquierda->sig.load());
            for (;;) {
                Enlace e = aqui->sig.load();
                if (borrado(e)) {
                    Enlace visto = hacia(aqui);
                    if (!izquierda->sig.compare_exchange_strong(
                            visto, hacia(a_quien(e))))
                        break;
                    aqui = a_quien(e);
                } else if (aqui->clave < clave) {
                    izquierda = aqui;
                    aqui = a_quien(e);
                } else {
                    return {izquierda, aqui};
                }
            }
        }
    }
    // endregion

public:
    // region: mete
    bool mete(Nodo* nuevo) {
        for (;;) {
            auto [izquierda, derecha] = busca(nuevo->clave);
            if (derecha->clave == nuevo->clave) return false;
            nuevo->sig.store(hacia(derecha));
            Enlace visto = hacia(derecha);
            if (izquierda->sig.compare_exchange_strong(visto, hacia(nuevo)))
                return true;
        }
    }
    // endregion

    // region: quita
    bool quita(int clave) {
        for (;;) {
            auto [izquierda, derecha] = busca(clave);
            if (derecha->clave != clave) return false;
            Enlace e = derecha->sig.load();
            if (borrado(e)) continue;
            if constexpr (marca) {
                if (!derecha->sig.compare_exchange_strong(e, con_marca(e)))
                    continue;
            }
            Enlace visto = hacia(derecha);
            bool fuera =
                izquierda->sig.compare_exchange_strong(visto, e);
            if (marca || fuera) return true;
        }
    }
    // endregion

    bool esta(int clave) { return busca(clave).derecha->clave == clave; }
};
