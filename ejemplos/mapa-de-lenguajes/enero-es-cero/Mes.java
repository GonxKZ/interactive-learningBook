import java.util.Date;

class Mes {
    public static void main(String[] args) {
        var dia = new Date(126, 0, 15);
        System.out.println(dia.getMonth() + " " + dia.getYear());
    }
}
