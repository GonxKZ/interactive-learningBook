class PilaQueSuelta extends Pila {
    // region: suelta
    @Override
    Object saca() {
        Object uno = sitios[--cuantos];
        sitios[cuantos] = null; // que nadie lo tenga por esta pila
        return uno;
    }
    // endregion
}
