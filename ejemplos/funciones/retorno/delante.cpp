class Mapa {
public:
    using Fila = int[3];
    Fila* fila(int n);

private:
    Fila casillas[2] = {{1, 2, 3}, {4, 5, 6}};
};

Fila* Mapa::fila(int n) { return &casillas[n]; }
