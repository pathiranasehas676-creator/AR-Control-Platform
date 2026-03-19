using UnityEngine;
using UnityEngine.UI;
using TMPro;

public class UIManager : MonoBehaviour {
    [Header("UI Panels")]
    public GameObject searchPanel;
    public GameObject loadingPanel;
    public GameObject previewPanel;
    public GameObject editPanel;
    public GameObject arCanvas;

    [Header("Inputs & Text")]
    public TMP_InputField searchInput;
    public TMP_Text statusText;
    public TMP_Text logText;
    public TMP_InputField scriptEditField;
    public Image[] imagePreviews;

    [Header("References")]
    public APIClient apiClient;
    public ARManager arManager;

    private string currentJobId;
    private string lastVideoUrl;

    public void OnGenerateButtonClicked() {
        string place = searchInput.text;
        if (string.IsNullOrEmpty(place)) return;

        searchPanel.SetActive(false);
        loadingPanel.SetActive(true);
        statusText.text = "Fetching data & generating history...";

        apiClient.RequestVideoGeneration(place, 0, 0, (jobId) => {
            currentJobId = jobId;
            StartStatusPolling();
        });
    }

    private void StartStatusPolling() {
        InvokeRepeating("PollStatus", 3f, 3f);
    }

    private void PollStatus() {
        apiClient.CheckStatus(currentJobId, (res) => {
            logText.text = "Progress: " + res.progress + "%\nStatus: " + res.status;
            
            if (res.status == "ready_for_edit") {
                CancelInvoke("PollStatus");
                ShowEditPanel(res);
            } else if (res.status == "done") {
                CancelInvoke("PollStatus");
                ShowPreviewPanel(res.videoUrl);
            } else if (res.status == "failed") {
                CancelInvoke("PollStatus");
                statusText.text = "Generation Failed!";
            }
        });
    }

    private void ShowEditPanel(JobStatusResponse res) {
        loadingPanel.SetActive(false);
        editPanel.SetActive(true);
        
        // Populate script for editing
        string combined = string.Join("\n", res.script);
        scriptEditField.text = combined;

        // Display images (Simplified download logic needed for Unity Sprites)
        Debug.Log("Editing script and images for: " + currentJobId);
    }

    public void OnConfirmEdit() {
        // Send PUT request to /job/:id via API Client
        // Then Start Polling again for 'rendering' and 'done'
        editPanel.SetActive(false);
        loadingPanel.SetActive(true);
        statusText.text = "Rendering final video...";
        
        // (Pseudocode for PUT logic in APIClient needed here)
        // apiClient.UpdateJob(currentJobId, scriptEditField.text, ...);
        StartStatusPolling();
    }

    private void ShowPreviewPanel(string videoUrl) {
        lastVideoUrl = videoUrl;
        loadingPanel.SetActive(false);
        previewPanel.SetActive(true);
        
        Debug.Log("Final video ready: " + videoUrl);
        // Play video in preview UI (Unity VideoPlayer)
    }

    public void SwitchToAR() {
        previewPanel.SetActive(false);
        arCanvas.SetActive(true);
        arManager.PlaceVideo(lastVideoUrl);
    }
}
