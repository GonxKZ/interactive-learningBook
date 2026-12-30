struct Nodo {
    int linea = 1;
    virtual void escribir() const = 0;
    virtual double valor() const = 0;
};

double suelta(const Nodo& nodo);

double directa(const Nodo& nodo) {
    return 1 + suelta(nodo);
}

double con_virtual(const Nodo& nodo) {
    return 1 + nodo.valor();
}
