#include <print>

struct IdUsuario {
    explicit IdUsuario(int v) : valor{v} {}
    int valor;
};

struct IdProyecto {
    explicit IdProyecto(int v) : valor{v} {}
    int valor;
};

void eliminar_usuario(IdUsuario usuario) {
    std::println("eliminado el usuario {}", usuario.valor);
}

int main() {
    IdProyecto proyecto{10};
    eliminar_usuario(proyecto);
}
