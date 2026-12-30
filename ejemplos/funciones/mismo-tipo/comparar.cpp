#include <print>
#include <type_traits>

int base(int, int);

int nombres(int vida, int puntos);
[[nodiscard]] int atributo(int, int);
[[maybe_unused]] static int estatica(int, int) { return 0; }
inline int en_linea(int, int) { return 0; }
constexpr int constante(int, int) { return 0; }
auto flecha(int, int) -> int;
int defecto(int, int = 1);
int con_const(const int, const int);
int seria(int, int) noexcept;
int referencia(const int&, int);
long larga(int, int);

template <typename F>
void mirar(const char* que) {
    bool igual = std::is_same_v<F, decltype(base)>;
    std::println("{:<11}{}", que, igual ? "el mismo" : "otro");
}

int main() {
    mirar<decltype(nombres)>("nombres");
    mirar<decltype(atributo)>("atributo");
    mirar<decltype(estatica)>("estatica");
    mirar<decltype(en_linea)>("en_linea");
    mirar<decltype(constante)>("constante");
    mirar<decltype(flecha)>("flecha");
    mirar<decltype(defecto)>("defecto");
    mirar<decltype(con_const)>("con_const");
    mirar<decltype(seria)>("seria");
    mirar<decltype(referencia)>("referencia");
    mirar<decltype(larga)>("larga");
}
