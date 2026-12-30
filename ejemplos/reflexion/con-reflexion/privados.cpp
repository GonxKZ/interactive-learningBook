// Solo compila con GCC 16 y -std=c++26 -freflection.
#include <meta>
#include <print>

// region: cuenta
class Cuenta {
public:
    int numero = 7;

private:
    double saldo = 12.5;
};

constexpr auto con_permiso = std::meta::access_context::current();
constexpr auto sin_mirar = std::meta::access_context::unchecked();
constexpr auto los_que_veo = nonstatic_data_members_of(^^Cuenta, con_permiso).size();
constexpr auto todos = nonstatic_data_members_of(^^Cuenta, sin_mirar).size();
constexpr auto el_segundo = nonstatic_data_members_of(^^Cuenta, sin_mirar)[1];
// endregion

int main() {
    // region: saldo
    std::println("{} de {}, y el saldo es {}", los_que_veo, todos, Cuenta{}.[:el_segundo:]);
    // endregion
}
