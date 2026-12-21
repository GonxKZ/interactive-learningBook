thread_local int mia = 5;
int comun = 5;

void sumar(void) {
    mia++;
    comun++;
}
