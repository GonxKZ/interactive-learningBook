// La función está escrita en ensamblador, en suma.s. C solo conoce su declaración.
int suma(int a, int b);

int main(void) {
    // El resultado sale como código de salida del proceso: echo $? lo muestra.
    return suma(2, 3);
}
