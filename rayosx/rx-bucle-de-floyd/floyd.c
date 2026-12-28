// Mira si a los n sitios de la fila de i se llega antes pasando por k.
void pasando_por_k(int *de_i, const int *de_k, int hasta_k, int n) {
    for (int j = 0; j < n; j++) {
        int sale = hasta_k + de_k[j];
        de_i[j] = sale < de_i[j] ? sale : de_i[j];
    }
}
