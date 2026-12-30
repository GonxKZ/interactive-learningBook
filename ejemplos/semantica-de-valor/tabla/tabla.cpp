#include <print>
#include <type_traits>

// region: dentro
// Copiarlo puede lanzar y moverlo no. Así se distinguen al compilar.
struct Dentro {
    Dentro() = default;
    Dentro(const Dentro&) {}
    Dentro(Dentro&&) noexcept {}
    Dentro& operator=(const Dentro&) { return *this; }
    Dentro& operator=(Dentro&&) noexcept { return *this; }
};
// endregion

// region: clases
struct Ninguna { Dentro d; };
struct OtroConstructor { Dentro d; OtroConstructor(int) {} };
struct PorDefecto { Dentro d; PorDefecto() {} };
struct Destructor { Dentro d; ~Destructor() {} };
struct ConsCopia { Dentro d; ConsCopia(const ConsCopia&) = default; };
struct AsigCopia { Dentro d; AsigCopia& operator=(const AsigCopia&) = default; };
struct ConsMov { Dentro d; ConsMov(ConsMov&&) = default; };
struct AsigMov { Dentro d; AsigMov& operator=(AsigMov&&) = default; };
// endregion

// region: preguntar
constexpr const char* no = "-";

template <class T>
void fila(const char* declara) {
    const char* nace = std::is_default_constructible_v<T> ? "sí" : no;
    const char* copia = std::is_copy_constructible_v<T> ? "copia" : no;
    const char* asigna = std::is_copy_assignable_v<T> ? "copia" : no;
    const char* mueve = std::is_nothrow_move_constructible_v<T> ? "mueve"
                        : std::is_move_constructible_v<T>       ? "copia"
                                                                : no;
    const char* asigna_mov = std::is_nothrow_move_assignable_v<T> ? "mueve"
                             : std::is_move_assignable_v<T>       ? "copia"
                                                                  : no;
    std::println("{:28}{:6}{:10}{:8}{:16}{}", declara, nace, copia, asigna, mueve, asigna_mov);
}
// endregion

int main() {
    std::println("{:28}{:6}{:10}{:8}{:16}{}", "la clase declara", "T a;", "T b = a;", "b = a;", "T b = mover(a);",
                 "b = mover(a);");
    fila<Ninguna>("nada");
    fila<OtroConstructor>("un constructor suyo");
    fila<PorDefecto>("el constructor por defecto");
    fila<Destructor>("el destructor");
    fila<ConsCopia>("el constructor de copia");
    fila<AsigCopia>("la asignación de copia");
    fila<ConsMov>("el constructor de mover");
    fila<AsigMov>("la asignación de mover");
}
