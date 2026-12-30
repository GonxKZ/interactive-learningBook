struct Carta {
    int paginas;
    operator int() const { return paginas; }
};

struct Folio {
    Folio(int) {}
};

void pesar(double) {}
void guardar(Folio) {}

int main() {
    Carta carta{3};
    pesar(carta);
#ifdef DOS
    guardar(carta);
#endif
}
