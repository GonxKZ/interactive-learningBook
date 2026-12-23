#include <cxxabi.h>
#include <dlfcn.h>
#include <unwind.h>

#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <stdexcept>

// region: programa
struct Aviso {
    const char* nombre;
    ~Aviso() { std::printf("                             muere %s\n", nombre); }
};

int a_numero(char letra) {
    Aviso aviso{"número"};
    if (letra < '0' || letra > '9') throw std::runtime_error("no es un número");
    return letra - '0';
}

int sumar(char letra) { return 8000 + a_numero(letra); }

int leer_puerto(char letra) {
    Aviso aviso{"puerto"};
    return sumar(letra);
}

int arrancar(char letra) {
#ifdef SIN_CATCH
    return leer_puerto(letra);
#else
    try {
        return leer_puerto(letra);
    } catch (const std::runtime_error& e) {
        std::printf("                             atrapada: %s\n", e.what());
        return 0;
    }
#endif
}
// endregion

// region: espia
extern "C" _Unwind_Reason_Code __gxx_personality_v0(int version, _Unwind_Action fase, std::uint64_t clase,
                                                    _Unwind_Exception* excepcion, _Unwind_Context* marco) {
    using Rutina = decltype(&__gxx_personality_v0);
    static const auto la_de_verdad = reinterpret_cast<Rutina>(dlsym(RTLD_NEXT, "__gxx_personality_v0"));
    _Unwind_Reason_Code respuesta = la_de_verdad(version, fase, clase, excepcion, marco);

    Dl_info funcion{};
    dladdr(reinterpret_cast<void*>(_Unwind_GetRegionStart(marco)), &funcion);
    int estado = 0;
    char* nombre = abi::__cxa_demangle(funcion.dli_sname, nullptr, nullptr, &estado);
    const char* biblioteca = std::strrchr(funcion.dli_fname, '/') + 1;
    std::printf("%s  %-18s %s\n", (fase & _UA_SEARCH_PHASE) ? "buscar " : "limpiar", nombre ? nombre : biblioteca,
                respuesta == _URC_HANDLER_FOUND     ? "aquí hay un catch"
                : respuesta == _URC_INSTALL_CONTEXT ? "entra"
                                                    : "sigue");
    std::free(nombre);
    return respuesta;
}
// endregion

int main() {
    std::setvbuf(stdout, nullptr, _IONBF, 0);
    arrancar('x');
}
