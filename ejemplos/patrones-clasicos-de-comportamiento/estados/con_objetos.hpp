#pragma once
#include "comun.hpp"

// region: objetos
struct Estado {
    virtual ~Estado() = default;
    // Devuelve el estado nuevo, o nada si se sigue en este.
    virtual std::unique_ptr<Estado> ocurre(Suceso, Punto, Diario&) = 0;
};

struct Quieto : Estado {
    std::unique_ptr<Estado> ocurre(Suceso, Punto, Diario&) override;
};

struct Apretado : Estado {
    explicit Apretado(Punto p) : desde{p} {}
    std::unique_ptr<Estado> ocurre(Suceso, Punto, Diario&) override;
    Punto desde;
};

struct Trazando : Estado {
    Trazando(Punto a, Punto b) : puntos{a, b} {}
    std::unique_ptr<Estado> ocurre(Suceso, Punto, Diario&) override;
    std::vector<Punto> puntos;
};
// endregion

// region: raton
class RatonConObjetos {
public:
    void ocurre(Suceso s, Punto p, Diario& diario) {
        if (auto otro = estado->ocurre(s, p, diario))
            estado = std::move(otro);  // aquí se destruye el que había
    }

private:
    std::unique_ptr<Estado> estado = std::make_unique<Quieto>();
};
// endregion

inline std::unique_ptr<Estado> Quieto::ocurre(Suceso s, Punto p, Diario&) {
    if (s == Suceso::pulsa) return std::make_unique<Apretado>(p);
    return nullptr;
}

// region: apretado
inline std::unique_ptr<Estado> Apretado::ocurre(Suceso s, Punto p,
                                                Diario& diario) {
    if (s == Suceso::mueve) return std::make_unique<Trazando>(desde, p);
    if (s == Suceso::suelta) diario.apunta("un punto");
    if (s == Suceso::pulsa) return nullptr;
    return std::make_unique<Quieto>();
}
// endregion

inline std::unique_ptr<Estado> Trazando::ocurre(Suceso s, Punto p,
                                                Diario& diario) {
    if (s == Suceso::mueve) puntos.push_back(p);
    if (s == Suceso::suelta) diario.apunta(un_trazo(puntos.size()));
    if (s == Suceso::mueve || s == Suceso::pulsa) return nullptr;
    return std::make_unique<Quieto>();
}
