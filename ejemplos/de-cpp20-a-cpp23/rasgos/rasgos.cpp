#include <print>
#include <string_view>
#include <version>

#define COMO_TEXTO(x) #x
#define FILA(que, macro) fila(que, #macro, COMO_TEXTO(macro))

// Una macro que no existe se queda como estaba, con su nombre.
static void fila(std::string_view que, std::string_view nombre, std::string_view valor) {
    std::println("{:<24}{}", que, nombre == valor ? "no está" : valor);
}

int main() {
    std::println("-- del lenguaje");
    FILA("conceptos", __cpp_concepts);
    FILA("corutinas", __cpp_impl_coroutine);
    FILA("módulos", __cpp_modules);
    FILA("objeto explícito", __cpp_explicit_this_parameter);
    FILA("if consteval", __cpp_if_consteval);
    FILA("corchetes con varios", __cpp_multidimensional_subscript);
    FILA("auto(x)", __cpp_auto_cast);
    std::println("-- de la biblioteca");
    FILA("rangos", __cpp_lib_ranges);
    FILA("std::expected", __cpp_lib_expected);
    FILA("std::print", __cpp_lib_print);
    FILA("std::flat_map", __cpp_lib_flat_map);
    FILA("std::generator", __cpp_lib_generator);
    FILA("std::stacktrace", __cpp_lib_stacktrace);
    FILA("std::mdspan", __cpp_lib_mdspan);
    FILA("std::start_lifetime_as", __cpp_lib_start_lifetime_as);
    FILA("import std", __cpp_lib_modules);
}
