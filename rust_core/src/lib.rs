use pyo3::prelude::*;
use serde::{Serialize, Deserialize};

#[derive(Serialize, Deserialize)]
struct Viseme {
    time: f64,
    value: String,
}

#[pyfunction]
fn generate_visemes_rust(text: &str) -> PyResult<String> {
    let words: Vec<&str> = text.split_whitespace().collect();
    let mut visemes = Vec::new();
    let mut current_time = 0.0;

    for word in words {
        let duration = word.len() as f64 * 0.1;
        
        // Simulating high-fidelity viseme logic in Rust
        // In a real scenario, this would involve phonetic analysis
        visemes.push(Viseme {
            time: current_time,
            value: "A".to_string(),
        });
        visemes.push(Viseme {
            time: current_time + (duration / 2.0),
            value: "O".to_string(),
        });
        
        current_time += duration;
    }

    let result = serde_json::to_string(&visemes).map_err(|e| {
        PyErr::new::<pyo3::exceptions::PyRuntimeError, _>(format!("JSON error: {}", e))
    })?;

    Ok(result)
}

#[pyfunction]
fn search_heritage_rust(query: &str, documents: Vec<String>, k: usize) -> PyResult<Vec<String>> {
    let query_lower = query.to_lowercase();
    let query_words: Vec<&str> = query_lower.split_whitespace().collect();

    let mut scored_docs: Vec<(f64, String)> = documents
        .into_iter()
        .map(|doc| {
            let doc_lower = doc.to_lowercase();
            let mut score = 0.0;
            
            for word in &query_words {
                if doc_lower.contains(word) {
                    score += 1.0;
                }
            }
            (score, doc)
        })
        .filter(|(score, _)| *score > 0.0)
        .collect();

    // Sort by score descending
    scored_docs.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap_or(std::cmp::Ordering::Equal));

    let results: Vec<String> = scored_docs
        .into_iter()
        .take(k)
        .map(|(_, doc)| doc)
        .collect();

    Ok(results)
}

/// A Python module implemented in Rust.
#[pymodule]
fn rust_core(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(generate_visemes_rust, m)?)?;
    m.add_function(wrap_pyfunction!(search_heritage_rust, m)?)?;
    Ok(())
}
