struct Nodo {
    int linea = 1;
    virtual double valor() const = 0;
    virtual void escribir() const = 0;
};

double calcular(const Nodo* nodo);
