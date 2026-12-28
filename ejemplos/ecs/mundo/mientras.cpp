// Una nube de veneno pasa por encima de diez duendes. A cada uno le tienen que
// quedar tres turnos.
#include <functional>
#include <print>

#include "almacenes.hpp"
#include "tablas.hpp"

using std::uint32_t;
constexpr uint32_t DUENDES = 10;
constexpr Mascara PIDE = LAS_DE<Posicion, Vida>;

// region: nube
void intoxica(Tablas& t, uint32_t e) {
    if (t.de(e) & BIT<Veneno>) {
        const auto [tabla, fila] = t.sitio[e];
        t.tablas[tabla].columna<Veneno>()[fila].turnos += 3;
    } else {
        t.pon<Veneno>(e, {3});  // y se muda de tabla
    }
}
// endregion

// region: etapa
struct Etapa {
    std::vector<std::function<void(Tablas&)>> pedidos;

    void cierra(Tablas& t) {
        for (const auto& pedido : pedidos) pedido(t);
        pedidos.clear();
    }
};
// endregion

Tablas diez() {
    Tablas t;
    t.consultas.push_back({PIDE, {}});
    t.tablaDe(PIDE);
    for (uint32_t e = 0; e < DUENDES; ++e) {
        t.crea();
        t.muda(e, PIDE);
        t.tablas[t.sitio[e].tabla].columna<Posicion>().push_back({});
        t.tablas[t.sitio[e].tabla].columna<Vida>().push_back({});
    }
    return t;
}
void escribe(Tablas& t) {
    for (uint32_t e = 0; e < DUENDES; ++e) {
        const auto [tabla, fila] = t.sitio[e];
        auto& veneno = t.tablas[tabla].columna<Veneno>();
        std::print(" {}", veneno.empty() ? 0 : veneno[fila].turnos);
    }
    std::println("");
}

void directa() {
    Tablas t = diez();
    // region: directa
    for (std::size_t i = 0; i < t.consultas[0].encajan.size(); ++i) {
        const uint32_t cual = t.consultas[0].encajan[i];
        for (std::size_t fila = 0; fila < t.tablas[cual].quien.size(); ++fila)
            intoxica(t, t.tablas[cual].quien[fila]);
    }
    // endregion
    std::print("según pasa: ");
    escribe(t);
}
void apuntando() {
    Tablas t = diez();
    // region: apuntando
    Etapa etapa;
    t.cada<>(t.consultas[0], [&](uint32_t e) {
        etapa.pedidos.push_back([e](Tablas& luego) { intoxica(luego, e); });
    });
    etapa.cierra(t);
    // endregion
    std::print("apuntándolo:");
    escribe(t);
}

// Lo mismo con almacenes, borrando a los que están en la nube.
void borrar() {
    // region: borrar
    const auto llenar = [] {
        Almacen<Vida> a;
        for (uint32_t e = 0; e < DUENDES; ++e) a.pon(e, {});
        return a;
    };
    Almacen<Vida> alante = llenar();
    for (std::size_t i = 0; i < alante.quien.size(); ++i)
        alante.quita(alante.quien[i]);

    Almacen<Vida> atras = llenar();
    for (std::size_t i = atras.quien.size(); i-- > 0;)
        atras.quita(atras.quien[i]);
    // endregion
    std::println("del primero al último quedan {}, y del último al primero, {}",
                 alante.quien.size(), atras.quien.size());
}

int main(int argc, char**) {
    if (argc > 1) return borrar(), 0;
    directa();
    apuntando();
}
