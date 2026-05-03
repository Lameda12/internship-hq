#[tauri::command]
async fn test_groq_key(api_key: String) -> Result<bool, String> {
    let client = reqwest::Client::new();
    let body = serde_json::json!({
        "model": "llama-3.3-70b-versatile",
        "max_tokens": 1,
        "messages": [{"role": "user", "content": "hi"}]
    });

    let resp = client
        .post("https://api.groq.com/openai/v1/chat/completions")
        .bearer_auth(&api_key)
        .json(&body)
        .send()
        .await
        .map_err(|_| "Can't reach Groq API. Check your internet connection.".to_string())?;

    let status = resp.status().as_u16();
    if resp.status().is_success() {
        Ok(true)
    } else {
        let msg = match status {
            401 => "Your Groq API key is invalid. Check it in Settings.".to_string(),
            429 => "Groq rate limit hit. Wait a minute and try again.".to_string(),
            _ => format!("Groq returned HTTP {}. Try again.", status),
        };
        Err(msg)
    }
}

#[tauri::command]
async fn generate_cover_letter(
    base_story: String,
    company: String,
    role: String,
    jd_text: String,
    api_key: String,
) -> Result<String, String> {
    let client = reqwest::Client::new();

    let system_prompt = "You are a precise cover letter writer for university students applying to internships and entry-level roles in tech.\n\nRules you must follow:\n- Write in first person, professional but not stiff\n- Do not use phrases like \"I am writing to express my interest\" or \"I believe I would be a great fit\"\n- Do not use the word \"passionate\" or \"leverage\"\n- Do not pad the letter — every sentence must earn its place\n- Output ONLY the cover letter text, no subject line, no \"Dear Hiring Manager\" header, start directly with the first paragraph\n- Max 3 paragraphs\n- Paragraph 1: what you bring that is specifically relevant to THIS role (from the job description)\n- Paragraph 2: one concrete project or experience that proves paragraph 1's claim\n- Paragraph 3: why THIS company specifically (from the job description), and a direct close\n- Do not fabricate experience — only use what is in the base story";

    let user_prompt = format!(
        "BASE STORY (this is everything real about the candidate):\n{base_story}\n\nJOB DESCRIPTION:\nCompany: {company}\nRole: {role}\nDescription:\n{jd_text}\n\nWrite the cover letter now."
    );

    let body = serde_json::json!({
        "model": "llama-3.3-70b-versatile",
        "temperature": 0.7,
        "max_tokens": 800,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ]
    });

    let resp = client
        .post("https://api.groq.com/openai/v1/chat/completions")
        .bearer_auth(&api_key)
        .json(&body)
        .send()
        .await
        .map_err(|_| "Can't reach Groq API. Check your internet connection.".to_string())?;

    if !resp.status().is_success() {
        let status = resp.status().as_u16();
        let msg = match status {
            401 => "Your Groq API key is invalid. Check it in Settings.".to_string(),
            429 => "Groq rate limit hit. Wait a minute and try again.".to_string(),
            _ => "Something went wrong. Try again.".to_string(),
        };
        return Err(msg);
    }

    let json: serde_json::Value = resp
        .json()
        .await
        .map_err(|_| "Something went wrong. Try again.".to_string())?;

    let content = json["choices"][0]["message"]["content"]
        .as_str()
        .ok_or_else(|| "Something went wrong. Try again.".to_string())?
        .to_string();

    Ok(content)
}

#[tauri::command]
async fn save_csv(app: tauri::AppHandle, content: String) -> Result<(), String> {
    use tauri::Manager;
    let path = app
        .path()
        .download_dir()
        .map_err(|e| e.to_string())?
        .join("applications_export.csv");
    std::fs::write(&path, content).map_err(|e| e.to_string())?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_sql::Builder::default().build())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            test_groq_key,
            generate_cover_letter,
            save_csv,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
