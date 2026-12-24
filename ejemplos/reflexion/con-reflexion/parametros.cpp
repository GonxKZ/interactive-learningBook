// Solo compila con GCC 16 y -std=c++26 -freflection.
#include <meta>
#include <print>

// region: declarar
void mover(int ficha, double metros);
void mover(int ficha, double centimetros);
// endregion

int main() {
    // region: preguntar
    template for (constexpr auto p : std::define_static_array(parameters_of(^^mover)))
        if constexpr (has_identifier(p))
            std::println("{} {}", display_string_of(type_of(p)), identifier_of(p));
        else
            std::println("{}, y el nombre no se sabe", display_string_of(type_of(p)));
    // endregion
}
