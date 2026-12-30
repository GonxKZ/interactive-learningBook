use std::fmt;
use std::time::Duration;

// region: ajeno
impl fmt::Display for Duration {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        let s = self.as_secs();
        write!(f, "{:02}:{:02}", s / 60, s % 60)
    }
}
// endregion

fn main() {
    println!("{}", Duration::from_secs(125));
}
