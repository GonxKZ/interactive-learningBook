// region: cuentas
module notas:cuentas;  // sin `export`: es solo para los demás archivos del módulo

double suma(const double *valores, int cuantos) {
    double total = 0;
    for (int i = 0; i < cuantos; i++) total += valores[i];
    return total;
}
// endregion
