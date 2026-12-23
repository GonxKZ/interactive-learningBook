#include <print>

struct IdUsuario {
    explicit IdUsuario(int v) : valor{v} {}
    explicit operator int() const { return valor; }
    int valor;
};

struct IdProyecto {
    explicit IdProyecto(int v) : valor{v} {}
    explicit operator int() const { return valor; }
    int valor;
};

int main() {
    IdUsuario usuario{10};
    IdProyecto proyecto{10};
    std::println("{} {}", usuario == proyecto, usuario + proyecto);
}
