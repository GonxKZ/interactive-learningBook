unsigned char datos[] = {0xc3};

int main(void) {
    void (*funcion)(void) = (void (*)(void))datos;
    funcion();
    return 0;
}
