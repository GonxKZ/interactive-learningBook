void main() {
    String clima = "sol";
    {
        Runnable informa = () -> System.out.println(clima);
        informa.run();
        String clima = "lluvia";
        informa.run();
    }
}
