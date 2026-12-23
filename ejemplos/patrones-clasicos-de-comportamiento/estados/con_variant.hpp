#pragma once
#include "comun.hpp"

template <class... F>
struct Casos : F... {
    using F::operator()...;
};

// region: variant
class RatonConVariant {
public:
    void ocurre(Suceso s, Punto p, Diario& diario) {
        estado = std::visit(
            Casos{[&](Quieto) -> Estado {
                      if (s == Suceso::pulsa) return Apretado{p};
                      return Quieto{};
                  },
                  [&](Apretado e) -> Estado {
                      if (s == Suceso::mueve) return Trazando{{e.desde, p}};
                      if (s == Suceso::suelta) diario.apunta("un punto");
                      if (s == Suceso::pulsa) return e;
                      return Quieto{};
                  },
                  [&](Trazando& e) -> Estado {
                      if (s == Suceso::mueve) e.puntos.push_back(p);
                      if (s == Suceso::suelta)
                          diario.apunta(un_trazo(e.puntos.size()));
                      if (s == Suceso::suelta || s == Suceso::escape)
                          return Quieto{};
                      return std::move(e);
                  }},
            estado);
    }

private:
    struct Quieto {};
    struct Apretado {
        Punto desde;
    };
    struct Trazando {
        std::vector<Punto> puntos;
    };
    using Estado = std::variant<Quieto, Apretado, Trazando>;
    Estado estado;
};
// endregion
