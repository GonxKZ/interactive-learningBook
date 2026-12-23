class Caja {
public:
    void meter(long) {}

private:
    void meter(int) {}
};

void cobrar(int) {}
void cobrar(double) = delete;

int main() {
    Caja caja;
    caja.meter(7L);
    cobrar(20);
#ifdef PRIVADA
    caja.meter(7);
#endif
#ifdef BORRADA
    cobrar(19.99);
#endif
}
