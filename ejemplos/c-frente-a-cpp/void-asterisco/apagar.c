void apagar(void *algo) {
    int *numero = algo;
    *numero = 0;
}

int main(void) {
    char marca = 1;
    apagar(&marca);
    return marca;
}
