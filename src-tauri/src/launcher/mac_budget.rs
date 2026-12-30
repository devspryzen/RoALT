use crate::error::{AppError, Result};
use crate::instances::{metrics, process};

fn limit(key: &str, fallback: u64) -> Result<u64> {
    match std::env::var(key) {
        Ok(s) => s.parse::<u64>().ok().filter(|n| *n > 0)
            .ok_or_else(|| AppError::Invalid(format!("Invalid value for {key}"))),
        Err(std::env::VarError::NotPresent) => Ok(fallback),
        Err(_) => Err(AppError::Invalid(format!("Invalid value for {key}"))),
    }
}

fn fits(samples: &[u64], slots: u64, budget: u64, reserve: u64) -> bool {
    let next = samples.iter().copied().max().unwrap_or(0).max(reserve);
    (samples.len() as u64) < slots &&
        samples.iter().try_fold(next, |sum, n| sum.checked_add(*n)).is_some_and(|sum| sum <= budget)
}

pub(super) fn check() -> Result<()> {
    let slots = limit("ORBIT_CLIENTS", 4)?;
    let budget = limit("ORBIT_MEMORY_MB", 4800)?;
    let reserve = limit("ORBIT_RESERVE_MB", 1200)?;
    let mut samples = Vec::new();
    for client in process::roblox_processes() {
        let reading = metrics::read(client.pid, client.start_time)
            .filter(|r| r.memory > 0)
            .ok_or_else(|| AppError::Invalid("Client memory unavailable. Retry launch.".into()))?;
        samples.push(reading.memory.div_ceil(1_000_000));
    }
    if !fits(&samples, slots, budget, reserve) {
        return Err(AppError::Invalid(format!(
            "Mac launch stopped. {} players, {} MB used. Limits: {slots} players, {budget} MB.",
            samples.len(), samples.iter().sum::<u64>()
        )));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::fits;
    #[test]
    fn launch_headroom() {
        assert!(fits(&[1200; 3], 4, 4800, 1200));
        assert!(!fits(&[500; 4], 4, 4800, 1200));
        assert!(!fits(&[1600, 1100, 900], 4, 4800, 1200));
        assert!(!fits(&[], 4, 900, 1200));
        assert!(!fits(&[u64::MAX], 4, u64::MAX, 1));
    }
}
