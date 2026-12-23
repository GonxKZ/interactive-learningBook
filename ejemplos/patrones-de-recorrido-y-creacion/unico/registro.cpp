#include "registro.hpp"

#include <cstdlib>

Registro::Registro(int primero) : siguiente{primero} {}

// Lee el primero de la configuración, y por eso no se sabe al compilar.
int primero() { return std::atoi(std::getenv("PRIMERO")); }

#ifdef CON_FUNCION
// region: funcion
Registro& el_registro() {
    static Registro unico{primero()};  // la primera vez que se pasa por aquí
    return unico;
}
// endregion
#else
// region: global
Registro el_registro_global{primero()};
// endregion
#endif
