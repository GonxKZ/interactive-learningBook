#pragma once
#include <algorithm>
#include <array>
#include <cstdint>
#include <memory>
#include <string>
#include <string_view>
#include <utility>
#include <variant>

struct Nodo;
struct Hoja {
    std::string clave;
};
using Enlace = std::variant<std::monostate, std::unique_ptr<Nodo>, std::unique_ptr<Hoja>>;

// region: cuatro-nodos
// Hasta 4 o hasta 16 hijos. En la casilla i de cada array están el byte y el hijo que le toca.
template <std::size_t N>
struct Lista {
    std::size_t cuantos = 0;
    std::array<std::uint8_t, N> bytes{};
    std::array<Enlace, N> hijos;

    bool lleno() const { return cuantos == N; }
    Enlace* buscar(std::uint8_t b) {
        for (std::size_t i = 0; i < cuantos; ++i)
            if (bytes[i] == b) return &hijos[i];
        return nullptr;
    }
    Enlace& meter(std::uint8_t b) {
        std::size_t i = cuantos++;
        for (; i > 0 && bytes[i - 1] > b; --i) {
            bytes[i] = bytes[i - 1];
            hijos[i] = std::move(hijos[i - 1]);
        }
        bytes[i] = b;
        return hijos[i];
    }
    void cada_uno(auto f) {
        for (std::size_t i = 0; i < cuantos; ++i) f(bytes[i], hijos[i]);
    }
};

// Hasta 48. Con el byte se mira en qué casilla está el hijo.
struct ConIndice {
    static constexpr std::uint8_t NADA = 48;
    std::uint8_t cuantos = 0;
    std::array<std::uint8_t, 256> casilla;
    std::array<Enlace, 48> hijos;

    ConIndice() { casilla.fill(NADA); }
    bool lleno() const { return cuantos == 48; }
    Enlace* buscar(std::uint8_t b) { return casilla[b] == NADA ? nullptr : &hijos[casilla[b]]; }
    Enlace& meter(std::uint8_t b) {
        casilla[b] = cuantos;
        return hijos[cuantos++];
    }
    void cada_uno(auto f) {
        for (int b = 0; b < 256; ++b)
            if (Enlace* e = buscar(std::uint8_t(b))) f(std::uint8_t(b), *e);
    }
};

// Hasta 256. El byte es la casilla.
struct Directo {
    std::array<Enlace, 256> hijos;

    static bool lleno() { return false; }
    Enlace* buscar(std::uint8_t b) { return hijos[b].index() == 0 ? nullptr : &hijos[b]; }
    Enlace& meter(std::uint8_t b) { return hijos[b]; }
    void cada_uno(auto f) {
        for (int b = 0; b < 256; ++b)
            if (Enlace* e = buscar(std::uint8_t(b))) f(std::uint8_t(b), *e);
    }
};
// endregion

struct Nodo {
    std::string salto;  // los bytes que comparten todas las claves de aquí abajo, para no preguntar por ellos
    std::variant<Lista<4>, Lista<16>, ConIndice, Directo> hijos;
};

// region: crecer
// Pasa los hijos a un nodo de la clase siguiente.
template <class Grande>
void pasar(auto& pequeno, Nodo& n) {
    Grande grande;
    pequeno.cada_uno([&](std::uint8_t b, Enlace& e) { grande.meter(b) = std::move(e); });
    n.hijos = std::move(grande);
}

inline void crecer(Nodo& n) {
    if (auto* a = std::get_if<Lista<4>>(&n.hijos)) pasar<Lista<16>>(*a, n);
    else if (auto* b = std::get_if<Lista<16>>(&n.hijos)) pasar<ConIndice>(*b, n);
    else if (auto* c = std::get_if<ConIndice>(&n.hijos)) pasar<Directo>(*c, n);
}
// endregion

inline Enlace* buscar_hijo(Nodo& n, char b) {
    return std::visit([&](auto& h) { return h.buscar(std::uint8_t(b)); }, n.hijos);
}

inline void meter_hijo(Nodo& n, char b, Enlace e) {
    if (std::visit([](const auto& h) { return h.lleno(); }, n.hijos)) crecer(n);
    std::visit([&](auto& h) { h.meter(std::uint8_t(b)) = std::move(e); }, n.hijos);
}

inline std::size_t iguales(std::string_view a, std::string_view b) {
    return std::size_t(std::ranges::mismatch(a, b).in1 - a.begin());
}

inline std::unique_ptr<Hoja> hoja_de(std::string_view clave) { return std::make_unique<Hoja>(std::string(clave)); }

// region: insertar
// Los `d` primeros bytes de la clave ya se han gastado al bajar. Ninguna clave es el principio de otra.
inline void insertar(Enlace& e, std::string_view clave, std::size_t d = 0) {
    if (e.index() == 0) {
        e = hoja_de(clave);
        return;
    }
    if (const auto* hoja = std::get_if<std::unique_ptr<Hoja>>(&e)) {
        const std::string otra = (*hoja)->clave;
        if (otra == clave) return;
        // Hasta ahora no hacía falta distinguirla de ninguna. Ahora sí.
        auto n = std::make_unique<Nodo>();
        const std::size_t p = iguales(std::string_view(otra).substr(d), clave.substr(d));
        n->salto = clave.substr(d, p);
        meter_hijo(*n, otra[d + p], std::move(e));
        meter_hijo(*n, clave[d + p], hoja_de(clave));
        e = std::move(n);
        return;
    }
    Nodo& n = *std::get<std::unique_ptr<Nodo>>(e);
    const std::size_t p = iguales(n.salto, clave.substr(d));
    if (p < n.salto.size()) {
        // Se separa a mitad del salto. Encima se pone un nodo con lo que sí comparten.
        auto arriba = std::make_unique<Nodo>();
        arriba->salto = n.salto.substr(0, p);
        const char sigue = n.salto[p];
        n.salto.erase(0, p + 1);
        meter_hijo(*arriba, sigue, std::move(e));
        meter_hijo(*arriba, clave[d + p], hoja_de(clave));
        e = std::move(arriba);
        return;
    }
    d += p;
    if (Enlace* h = buscar_hijo(n, clave[d])) insertar(*h, clave, d + 1);
    else meter_hijo(n, clave[d], hoja_de(clave));
}
// endregion

// region: buscar
// Devuelve cuántos nodos ha mirado, o 0 si la clave no está.
inline int buscar(Enlace& raiz, std::string_view clave) {
    Enlace* e = &raiz;
    int nodos = 0;
    std::size_t d = 0;
    while (const auto* n = std::get_if<std::unique_ptr<Nodo>>(e)) {
        ++nodos;
        if (!clave.substr(d).starts_with((*n)->salto)) return 0;
        d += (*n)->salto.size();
        if (d == clave.size()) return 0;
        e = buscar_hijo(**n, clave[d++]);
        if (!e) return 0;
    }
    const auto* hoja = std::get_if<std::unique_ptr<Hoja>>(e);
    return hoja && (*hoja)->clave == clave ? nodos : 0;
}
// endregion
