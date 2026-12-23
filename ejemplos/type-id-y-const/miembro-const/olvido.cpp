class Marcador {
    int puntos_ = 0;

public:
    void sumar(int n) { puntos_ += n; }
    int puntos() { return puntos_; }
};

int leer(Marcador const& marcador) {
    return marcador.puntos();
}
