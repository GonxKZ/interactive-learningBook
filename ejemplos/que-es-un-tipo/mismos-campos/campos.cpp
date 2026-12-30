struct Posicion {
    int x;
};
struct Velocidad {
    int x;
};

int main() {
    Velocidad v{3};
    Posicion p = v;
}
