// Mil partidas al azar con las dos maneras a la vez. Después de cada cambio se
// comprueba que las dos guardan lo mismo y que por dentro cuadran.
#include <cstdlib>
#include <print>
#include <random>

#include "almacenes.hpp"
#include "tablas.hpp"

using std::uint32_t;

static void exige(bool cierto, const char* que) {
    if (cierto) return;
    std::println("falla: {}", que);
    std::exit(1);
}

struct Mundo {
    Tablas tablas;
    Almacenes almacenes;
    Grupo<Posicion, Velocidad> grupo{almacenes.de<Posicion>(),
                                     almacenes.de<Velocidad>()};
    std::vector<Mascara> modelo;  // lo que tendría que tener cada una

    template <typename T> void cambia(uint32_t e, T valor) {
        constexpr Mascara AMBAS = LAS_DE<Posicion, Velocidad>;
        const bool estaba = (modelo[e] & AMBAS) == AMBAS;
        const Mascara antes = modelo[e];
        modelo[e] ^= BIT<T>;
        const bool esta = (modelo[e] & AMBAS) == AMBAS;
        if (antes & BIT<T>) {
            if (estaba && !esta) grupo.sale(e);
            almacenes.de<T>().quita(e);
            tablas.quita<T>(e);
        } else {
            almacenes.de<T>().pon(e, valor);
            tablas.pon<T>(e, valor);
            if (esta && !estaba) grupo.entra(e);
        }
    }

    // region: cuadran
    template <typename T> void cuadra(auto mismo) {
        Almacen<T>& a = almacenes.de<T>();
        exige(a.quien.size() == a.valor.size(), "los densos van a la par");
        for (uint32_t i = 0; i < a.quien.size(); ++i)
            exige(a.lugar[a.quien[i]] == i, "denso y disperso se señalan");
        for (uint32_t e = 0; e < modelo.size(); ++e) {
            exige(a.tiene(e) == ((modelo[e] & BIT<T>) != 0), "está quien toca");
            const auto [tabla, fila] = tablas.sitio[e];
            Tabla& t = tablas.tablas[tabla];
            exige(t.tiene == modelo[e] && t.quien[fila] == e, "su tabla");
            if (a.tiene(e))
                exige(mismo(a.de(e), t.columna<T>()[fila]), "mismo valor");
        }
    }
    // endregion
    void cuadra() {
        const auto dos = [](auto p, auto q) { return p.x == q.x && p.y == q.y; };
        cuadra<Posicion>(dos);
        cuadra<Velocidad>(dos);
        cuadra<Vida>([](Vida p, Vida q) { return p.puntos == q.puntos; });
        cuadra<Veneno>([](Veneno p, Veneno q) { return p.turnos == q.turnos; });
        uint32_t con_las_dos = 0;
        for (const Mascara m : modelo) con_las_dos += (m & 3) == 3;
        exige(grupo.cuantos == con_las_dos, "el grupo tiene a las que son");
        for (uint32_t i = 0; i < grupo.cuantos; ++i)
            exige(grupo.a.quien[i] == grupo.b.quien[i], "y en el mismo orden");
    }
};

int main() {
    long cambios = 0;
    for (uint32_t semilla = 0; semilla < 1000; ++semilla) {
        std::mt19937 azar{semilla};
        Mundo mundo;
        const auto n = static_cast<uint32_t>(1 + azar() % 12);
        for (uint32_t e = 0; e < n; ++e) mundo.tablas.crea();
        mundo.modelo.assign(n, 0);
        for (int i = 0; i < 100; ++i) {
            const auto e = static_cast<uint32_t>(azar() % n);
            const auto x = static_cast<float>(azar() % 100);
            switch (azar() % 4) {
                case 0: mundo.cambia<Posicion>(e, {x, -x}); break;
                case 1: mundo.cambia<Velocidad>(e, {-x, x}); break;
                case 2: mundo.cambia<Vida>(e, {static_cast<int>(x)}); break;
                case 3: mundo.cambia<Veneno>(e, {static_cast<int>(x)}); break;
            }
            mundo.cuadra();
            ++cambios;
        }
    }
    std::println("{} cambios en 1000 partidas, y todo cuadra", cambios);
}
