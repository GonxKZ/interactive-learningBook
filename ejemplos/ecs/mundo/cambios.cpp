// Poner y quitar veneno en un mundo de diez mil entidades, y buscar a las que
// se mueven. Usar: ./cambios MANERA CAMBIOS
#include <cstdlib>
#include <print>
#include <random>
#include <string_view>

#include "almacenes.hpp"
#include "tablas.hpp"

using std::uint32_t;
constexpr uint32_t ENTIDADES = 10'000;

using Quienes = std::vector<uint32_t>;

static void cambia(Tablas& t, const Quienes& quienes) {
    for (const uint32_t e : quienes)
        if (t.de(e) & BIT<Veneno>)
            t.quita<Veneno>(e);
        else
            t.pon<Veneno>(e, {3});
}
static void cambia(Almacen<Veneno>& a, const Quienes& quienes) {
    for (const uint32_t e : quienes)
        if (a.tiene(e))
            a.quita(e);
        else
            a.pon(e, {3});
}

// Los que se cuentan. Los de preparar el mundo no pasan por aquí.
[[gnu::noinline]] void mide(Tablas& t, const Quienes& q) { cambia(t, q); }
[[gnu::noinline]] void mide(Almacen<Veneno>& a, const Quienes& q) {
    cambia(a, q);
}

int main(int argc, char** argv) {
    if (argc < 3) return std::println("uso: cambios MANERA CAMBIOS"), 2;
    const bool conTablas = std::string_view{argv[1]} == "tablas";
    std::mt19937 azar{2026};
    std::vector<uint32_t> quienes(static_cast<std::size_t>(std::atoi(argv[2])));
    for (uint32_t& e : quienes) e = static_cast<uint32_t>(azar() % ENTIDADES);

    Tablas tablas;
    Almacenes a;
    for (uint32_t e = 0; e < ENTIDADES; ++e) {
        tablas.crea();
        tablas.pon<Posicion>(e, {});
        tablas.pon<Vida>(e, {});
        tablas.pon<Dibujo>(e, {});
        a.de<Posicion>().pon(e, {});
        a.de<Vida>().pon(e, {});
        a.de<Dibujo>().pon(e, {});
        if (azar() % 2) continue;
        tablas.pon<Velocidad>(e, {});
        a.de<Velocidad>().pon(e, {});
    }
    // La mitad empiezan envenenadas.
    std::vector<uint32_t> antes;
    for (uint32_t e = 0; e < ENTIDADES; ++e)
        if (azar() % 2) antes.push_back(e);
    cambia(tablas, antes);
    cambia(a.de<Veneno>(), antes);

    copiados = 0;
    if (conTablas)
        mide(tablas, quienes);
    else
        mide(a.de<Veneno>(), quienes);
    std::println("{}", copiados);
}
