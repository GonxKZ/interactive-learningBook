template <typename T>
T maximo(T a, T b) {
    return a < b ? b : a;
}

struct Partida {
    int puntos;
};

int main() {
    Partida mejor = maximo(Partida{120}, Partida{95});
    return mejor.puntos;
}
