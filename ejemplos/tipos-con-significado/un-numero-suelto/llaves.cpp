#include <print>

struct IdUsuario {
    int valor;
};

void eliminar_usuario(IdUsuario usuario) {
    std::println("eliminado el usuario {}", usuario.valor);
}

int main() {
    eliminar_usuario({10});
}
