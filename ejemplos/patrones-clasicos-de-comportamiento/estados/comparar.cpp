#include "contar.hpp"

#include <random>
#include "con_fijos.hpp"
#include "con_objetos.hpp"
#include "con_switch.hpp"
#include "con_variant.hpp"

// Mil trazos de diez movimientos, y las peticiones que hacen los estados.
template <class Raton>
Diario prueba(const char* nombre) {
    Raton raton;
    Diario diario;
    diario.lineas.reserve(1000);
    diario.puntos.reserve(11'000);
    peticiones = 0;
    for (int k = 0; k < 1000; ++k) {
        raton.ocurre(Suceso::pulsa, {k, 0}, diario);
        for (int i = 1; i <= 10; ++i) raton.ocurre(Suceso::mueve, {k, i}, diario);
        raton.ocurre(Suceso::suelta, {k, 10}, diario);
    }
    const long p = peticiones;
    std::println("{:<14}{:>4} bytes{:>6} peticiones por trazo", nombre,
                 sizeof(Raton), p / 1000);
    return diario;
}

// Cien mil sucesos al azar tienen que dejar el mismo diario.
template <class Raton>
Diario al_azar() {
    std::mt19937 azar{18};
    Raton raton;
    Diario diario;
    for (int i = 0; i < 100'000; ++i)
        raton.ocurre(static_cast<Suceso>(azar() % 4),
                     {static_cast<int>(azar() % 99), 0}, diario);
    return diario;
}

int main() {
    prueba<RatonConSwitch>("switch");
    prueba<RatonConObjetos>("objetos");
    prueba<RatonConFijos>("objetos fijos");
    prueba<RatonConVariant>("variant");
    const auto a = al_azar<RatonConSwitch>();
    const bool iguales = a == al_azar<RatonConObjetos>() &&
                         a == al_azar<RatonConFijos>() &&
                         a == al_azar<RatonConVariant>();
    std::println("con cien mil sucesos al azar, {} trazos y puntos, y {}",
                 a.lineas.size(),
                 iguales ? "los cuatro iguales" : "NO COINCIDEN");
}
