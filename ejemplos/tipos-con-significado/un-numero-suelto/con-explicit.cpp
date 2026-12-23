#include <print>

struct IdUsuario {
    explicit IdUsuario(int v) : valor{v} {}
    int valor;
};

void eliminar_usuario(IdUsuario usuario) {
    std::println("eliminado el usuario {}", usuario.valor);
}

int main() {
    eliminar_usuario(10);
}
