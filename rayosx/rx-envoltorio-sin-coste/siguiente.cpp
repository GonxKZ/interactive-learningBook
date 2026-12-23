struct IdUsuario {
    explicit IdUsuario(int v) : valor{v} {}
    int valor;
};

int siguiente(int n) {
    return n + 1;
}

IdUsuario siguiente(IdUsuario usuario) {
    return IdUsuario{usuario.valor + 1};
}
