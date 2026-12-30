#include <print>

using IdUsuario = int;
using IdProyecto = int;

void eliminar_usuario(IdUsuario usuario) {
    std::println("eliminado el usuario {}", usuario);
}

int main() {
    IdProyecto proyecto = 10;
    eliminar_usuario(proyecto);
}
