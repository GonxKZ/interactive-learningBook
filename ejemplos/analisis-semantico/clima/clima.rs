fn main() {
    let clima = "sol";
    {
        let informa = || println!("{clima}");
        informa();
        let clima = "lluvia";
        informa();
        println!("{clima}");
    }
}
