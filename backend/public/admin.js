let currentEditingJobId = null;

async function loadJobs() {
    const jobList = document.getElementById('jobList');
    try {
        const response = await fetch('/api/jobs');
        const jobs = await response.json();
        
        // Update Stats
        updateStats(jobs);

        if (jobs.length === 0) {
            jobList.innerHTML = '<div class="stat-card glass" style="grid-column: 1/-1; padding: 3rem;">' +
                                '<p style="color: var(--text-muted)">No historical packages found in the archive.</p></div>';
            return;
        }

        jobList.innerHTML = jobs.map((job, index) => `
            <div class="job-card glass" style="animation-delay: ${index * 0.1}s">
                <div class="job-info">
                    <h4>${job.placeName}</h4>
                    <div class="job-meta">
                        <span class="status-tag status-${job.status}">${job.status.replace(/_/g, ' ')}</span>
                        ${job.qualityScore ? `<span class="badge quality-badge">${Math.round(job.qualityScore)}% Quality</span>` : ''}
                        <span class="badge ar-badge">ID: ${job.id.substring(0, 6)}</span>
                    </div>
                </div>
                <div class="job-actions">
                    <div class="progress-container">
                        <div class="progress-bar" style="width: ${job.progress || 0}%"></div>
                    </div>
                    ${job.status === 'ready_for_edit' ? 
                        `<button class="btn-primary" onclick="openEditModal('${job.id}')">Review & Edit</button>` : 
                        job.status === 'done' ? 
                        `<a href="${job.videoUrl}" target="_blank" class="btn-text">View Reconstruction 🎥</a>` : 
                        `<span style="color: var(--text-muted); font-weight: 700;">${job.progress || 0}%</span>`
                    }
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error("System Link Failure:", error);
    }
}

function updateStats(jobs) {
    const totalJobs = jobs.filter(j => j.status === 'done').length;
    const avgQuality = jobs.length > 0 ? 
        Math.round(jobs.reduce((acc, j) => acc + (j.qualityScore || 0), 0) / (jobs.filter(j => j.qualityScore).length || 1)) : 0;
    
    document.getElementById('stats-jobs').innerText = totalJobs;
    document.getElementById('stats-quality').innerText = `${avgQuality}%`;
}

async function createNewJob() {
    const placeName = document.getElementById('placeName').value;
    const language = document.getElementById('language').value;
    const mode = document.getElementById('mode').value;
    
    if (!placeName) return alert("Please enter a place name");

    const btn = document.getElementById('createBtn');
    btn.disabled = true;
    btn.innerText = "Initializing AI...";

    try {
        const response = await fetch('/api/generate-video', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ placeName, language, mode })
        });
        const result = await response.json();
        document.getElementById('placeName').value = "";
        loadJobs();
    } catch (error) {
        alert("Transmission Error. Check local server.");
    } finally {
        btn.disabled = false;
        btn.innerText = "Generate Video";
    }
}

async function openEditModal(jobId) {
    currentEditingJobId = jobId;
    const modal = document.getElementById('editModal');
    const editor = document.getElementById('scriptEditor');
    
    const response = await fetch(`/api/job/${jobId}`);
    const jobData = await response.json();
    
    editor.innerHTML = (jobData.script || []).map((line, i) => `
        <textarea id="line-${i}">${line}</textarea>
    `).join('');

    const feedbackEl = document.getElementById('validationFeedback');
    if (jobData.validationFeedback) {
        feedbackEl.innerHTML = `<div class="validation-feedback">💡 <b>AI Guide Insight:</b> ${jobData.validationFeedback}</div>`;
        feedbackEl.style.display = 'block';
    } else {
        feedbackEl.style.display = 'none';
    }
    
    modal.style.display = "flex";
}

function closeModal() {
    document.getElementById('editModal').style.display = "none";
}

async function confirmJob() {
    const textareas = document.querySelectorAll('#scriptEditor textarea');
    const lines = Array.from(textareas).map(t => t.value);
    
    try {
        await fetch(`/api/job/${currentEditingJobId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ script: lines })
        });
        
        closeModal();
        loadJobs();
    } catch (error) {
        alert("Audit Confirmation Failed.");
    }
}

window.onclick = function(event) {
    const modal = document.getElementById('editModal');
    if (event.target == modal) closeModal();
}

// Global Refresh
setInterval(loadJobs, 3000);
loadJobs();
