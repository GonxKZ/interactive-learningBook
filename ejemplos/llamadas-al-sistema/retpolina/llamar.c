long llamar(long (*funcion)(long), long dato) {
    return funcion(dato) + 1;
}
