struct Marcador {
    int puntos = 0;
    void sumar(int n) { puntos += n; }
};

int main() {
    Marcador casa();
    casa.sumar(3);
}
