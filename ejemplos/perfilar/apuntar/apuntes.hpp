#pragma once
#include "medir.hpp"

// region: apuntes
struct Apunte {
    void* funcion;
    std::uint64_t veces, entro, gastado;
};
Apunte apuntes[8];

Apunte& el_de(void* funcion) {
    Apunte* suyo = apuntes;
    while (suyo->funcion && suyo->funcion != funcion) suyo++;
    suyo->funcion = funcion;
    return *suyo;
}

// GCC llama a la primera al entrar en cada función.
extern "C" void __cyg_profile_func_enter(void* funcion, void*) {
    Apunte& suyo = el_de(funcion);
    suyo.veces++;
    suyo.entro = ciclos();
}

// Y a esta, justo antes de salir.
extern "C" void __cyg_profile_func_exit(void* funcion, void*) {
    std::uint64_t sale = ciclos();
    Apunte& suyo = el_de(funcion);
    suyo.gastado += sale - suyo.entro;
}
// endregion
