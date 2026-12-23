struct IdUsuario {
    explicit IdUsuario(int v) : valor{v} {}
    int valor;
};

void eliminar_usuario(IdUsuario usuario);
void eliminar_usuario(int) = delete("envuelve el número en un IdUsuario");

void prueba() {
    eliminar_usuario(10);
}
