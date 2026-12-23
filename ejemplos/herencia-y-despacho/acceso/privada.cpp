class Nodo {
public:
    int linea = 1;
};

// region: privada
class Numero : Nodo {
public:
    double n = 2;
};

int main() {
    Numero dos;
    const Nodo& nodo = dos;
    return nodo.linea;
}
// endregion
