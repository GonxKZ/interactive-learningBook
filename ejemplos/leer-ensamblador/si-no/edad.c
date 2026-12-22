void cuenta(long edad, long *menores, long *mayores) {
    if (edad < 18) {
        *menores += 1;
    } else {
        *mayores += 1;
    }
}
