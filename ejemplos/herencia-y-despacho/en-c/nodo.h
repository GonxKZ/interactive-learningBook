struct nodo;

struct operaciones {
    double (*valor)(const struct nodo *);
    void (*escribir)(const struct nodo *);
};

struct nodo {
    const struct operaciones *tabla;
    int linea;
};

double calcular(const struct nodo *nodo);
