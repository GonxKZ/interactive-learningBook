const unsigned char principio[] = {
#embed "propio.c" limit(16)
};

unsigned char primero(void) {
    return principio[0];
}

unsigned char cualquiera(int i) {
    return principio[i];
}
