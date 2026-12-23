#include <memory>
#include <print>
#include <string>
#include <type_traits>
#include <vector>

// region: clases
struct Contacto {
    std::string nombre;
    const int numero;
};

struct Sesion {
    std::string usuario;
    std::unique_ptr<int> clave;
};

struct Aviso {
    std::string texto;
    ~Aviso() = default;
};

struct Pagina {
    std::vector<int> lineas;
    explicit Pagina(int n) : lineas(n) {}
    Pagina(const Pagina&) = delete;
};

struct Cursor {
    int fila = 0;
    Cursor(Cursor&&) = default;
};
// endregion

constexpr const char* no = "-";

template <class T>
void fila(const char* clase) {
    const char* copia = std::is_copy_constructible_v<T> ? "copia" : no;
    const char* asigna = std::is_copy_assignable_v<T> ? "copia" : no;
    const char* mueve = std::is_nothrow_move_constructible_v<T> ? "mueve"
                        : std::is_move_constructible_v<T>       ? "copia"
                                                                : no;
    std::println("{:12}{:12}{:10}{}", clase, copia, asigna, mueve);
}

int main() {
    std::println("{:12}{:12}{:10}{}", "clase", "T b = a;", "b = a;", "T b = std::move(a);");
    fila<Contacto>("Contacto");
    fila<Sesion>("Sesion");
    fila<Aviso>("Aviso");
    fila<Pagina>("Pagina");
    fila<Cursor>("Cursor");
}
