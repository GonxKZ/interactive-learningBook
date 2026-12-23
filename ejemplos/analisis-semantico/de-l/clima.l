fn principal() {
  sea clima = "sol";
  si cierto {
    sea informa = fn() { escribe(clima); };
    informa();
    sea clima = "lluvia";
    informa();
    escribe(clima);
  }
}
