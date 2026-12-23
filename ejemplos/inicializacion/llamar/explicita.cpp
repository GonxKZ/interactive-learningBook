struct Nota {
    explicit Nota(int) {}
};

void leer(Nota) {}
Nota crear() { return 5; }

int main() {
    leer(7);
    leer(Nota{7});
}
