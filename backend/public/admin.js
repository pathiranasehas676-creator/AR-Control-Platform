let currentEditingJobId = null;

async function loadJobs() {
    try {
        const response = await fetch('/api/jobs');
        const jobs = await response.json();
        renderJobList(jobs);
    } catch (error) {
        console.error("Error loading jobs:", error);
    }
}

function renderJobList(jobs) {
    const jobList = document.getElementById('jobList');
    if (jobs.length === 0) {
        jobList.innerHTML = '<div class="loading">No jobs found yet.</div>';
        return;
    }

    jobList.innerHTML = jobs.map(job => `
        <div class="job-card">
            <div class="job-info">
                <h4>${job.placeName}</h4>
                <div class="job-meta">
                    <span class="status-tag status-${job.status}" 
                          onclick="${job.status === 'ready_for_edit' ? `openEditModal('${job.id}')` : ''}">
                        ${job.status.replace('_', ' ')}
                    </span>
                    <span>${new Date(job.createdAt?._seconds * 1000).toLocaleString() || 'Just now'}</span>
                </div>
            </div>
            <div class="job-actions">
                <div class="progress-container">
                    <div class="progress-bar" style="width: ${job.progress}%"></div>
                </div>
                <span>${job.progress}%</span>
                ${job.status === 'done' ? `<a href="${job.videoUrl}" target="_blank" class="video-link">Watch 🎥</a>` : ''}
            </div>
        </div>
    `).join('');
}

async function createNewJob() {
    const placeName = document.getElementById('placeName').value;
    if (!placeName) return alert("Please enter a place name");

    const btn = document.getElementById('createBtn');
    btn.disabled = true;
    btn.innerText = "Starting...";

    try {
        const response = await fetch('/api/generate-video', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ placeName, lat: 0, lng: 0 })
        });
        const result = await response.json();
        console.log("Job created:", result);
        document.getElementById('placeName').value = "";
        loadJobs();
    } catch (error) {
        alert("Error creating job");
    } finally {
        btn.disabled = false;
        btn.innerText = "Generate Video";
    }
}

async function openEditModal(jobId) {
    currentEditingJobId = jobId;
    const modal = document.getElementById('editModal');
    const editor = document.getElementById('scriptEditor');
    
    // Fetch latest job data
    const response = await fetch(`/api/job/${jobId}`);
    const jobData = await response.json();
    
    editor.innerHTML = (jobData.script || []).map((line, i) => `
        <div class="sentence-row">
            <textarea id="line-${i}">${line}</textarea>
        </div>
    `).join('');
    
    modal.style.display = "block";
}

function closeModal() {
    document.getElementById('editModal').style.display = "none";
}

async function confirmJob() {
    const textareas = document.querySelectorAll('#scriptEditor textarea');
    const lines = Array.from(textareas).map(t => t.value);
    
    try {
        const response = await fetch(`/api/job/${currentEditingJobId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ script: lines })
        });
        
        closeModal();
        loadJobs();
    } catch (error) {
        alert("Error updating job");
    }
}

// Initial load and periodic refresh
loadJobs();
setInterval(loadJobs, 5000);
