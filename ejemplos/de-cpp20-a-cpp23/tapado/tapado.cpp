#include <print>

// region: tapado
struct Base {
    int saldo = 100;
    int mira(this const auto &yo) { return yo.saldo; }
    int mira_bien(this const auto &yo) { return yo.Base::saldo; }
};

struct Cuenta : Base {
    int saldo = 3;  // otro, con el mismo nombre
};

int main() {
    Cuenta cuenta;
    std::println("mira       {}", cuenta.mira());
    std::println("mira_bien  {}", cuenta.mira_bien());
}
// endregion
