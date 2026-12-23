class Cuenta {
    int total;
public:
    int sumar(int n);
};

int Cuenta::sumar(int n) {
    total += n;
    return total;
}
