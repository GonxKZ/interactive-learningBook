class Peaje {
    static int porInterfaz(Tarifado t) {
        return t.tarifa();
    }

    static int porClase(Vehiculo v) {
        return v.tarifa();
    }

    static int sinObjeto(int ejes) {
        return cuota(ejes);
    }

    static int cuota(int ejes) {
        return 3 * ejes;
    }
}

interface Tarifado {
    int tarifa();
}

class Vehiculo implements Tarifado {
    int ejes = 2;

    public int tarifa() {
        return Peaje.cuota(ejes);
    }
}
