struct IdUsuario {
    explicit IdUsuario(int v) : valor{v} {}
    int valor;
};

struct ConDestructor {
    explicit ConDestructor(int v) : valor{v} {}
    ~ConDestructor() {}
    int valor;
};

int siguiente(int n) { return n + 1; }
IdUsuario siguiente(IdUsuario u) { return IdUsuario{u.valor + 1}; }
ConDestructor siguiente(ConDestructor c) { return ConDestructor{c.valor + 1}; }
