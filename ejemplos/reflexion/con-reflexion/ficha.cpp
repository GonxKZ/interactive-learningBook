// Solo compila con GCC 16 y -std=c++26 -freflection.
#include <meta>
#include <print>

struct Particula {
    float x, y;
    int vecinas;
    double masa;
};

int main() {
    // region: recorrer
    constexpr auto permiso = std::meta::access_context::current();
    template for (constexpr auto m : std::define_static_array(nonstatic_data_members_of(^^Particula, permiso)))
        std::println("{:7} {:7} byte {:2}, mide {}", identifier_of(m), display_string_of(type_of(m)), offset_of(m).bytes, size_of(m));
    // endregion
}
