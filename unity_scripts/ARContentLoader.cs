using UnityEngine;
using UnityEngine.Networking;
using System.Collections;
using System.Collections.Generic;
using UnityEngine.UI;
using TMPro;

/**
 * ARContentLoader.cs
 * Handles backend API calls, asset downloading, and Loading UI.
 */
public class ARContentLoader : MonoBehaviour
{
    [Header("API Config")]
    public string backendUrl = "http://localhost:3005";
    public string jobId;

    [Header("UI References")]
    public GameObject loadingPanel;
    public Slider progressBar;
    public TextMeshProUGUI statusText;
    public GameObject errorPanel;
    public TextMeshProUGUI errorText;

    [Header("Polling Settings")]
    public float pollInterval = 2.0f;
    public int maxRetries = 15;

    [Header("State")]
    public bool isLoaded = false;
    private ARData currentARData;

    [System.Serializable]
    public class ARData
    {
        public string placeName;
        public string status; // processing, completed, failed
        public Assets assets;
        public List<ScriptSegment> script;
    }

    [System.Serializable]
    public class Assets
    {
        public string image;
        public string audio;
        public string hologramModel;
    }

    [System.Serializable]
    public class ScriptSegment
    {
        public string text;
        public float startTime;
    }

    public void StartLoading(string id)
    {
        jobId = id;
        if (loadingPanel != null) loadingPanel.SetActive(true);
        if (errorPanel != null) errorPanel.SetActive(false);
        StartCoroutine(FetchARContent());
    }

    private IEnumerator FetchARContent()
    {
        statusText.text = "Connecting to Time Machine Cloud...";
        progressBar.value = 0.1f;

        string url = $"{backendUrl}/api/ar-content/{jobId}";
        int retries = 0;

        while (retries < maxRetries)
        {
            using (UnityWebRequest request = UnityWebRequest.Get(url))
            {
                yield return request.SendWebRequest();

                if (request.result != UnityWebRequest.Result.Success)
                {
                    ShowError("Network error: " + request.error);
                    yield break;
                }

                currentARData = JsonUtility.FromJson<ARData>(request.downloadHandler.text);

                if (currentARData.status == "completed")
                {
                    progressBar.value = 0.5f;
                    statusText.text = "Assets Ready! Downloading...";
                    yield return StartCoroutine(DownloadAssets());
                    yield break;
                }
                else if (currentARData.status == "failed")
                {
                    ShowError("Generation failed on server.");
                    yield break;
                }
                else
                {
                    // Still processing
                    statusText.text = "AI is reconstructing the past... (Please wait)";
                    progressBar.value = 0.1f + (retries * 0.05f);
                    yield return new WaitForSeconds(pollInterval);
                    retries++;
                }
            }
        }

        ShowError("Generation timed out. Please try again.");
    }

    private IEnumerator DownloadAssets()
    {
        // Download Image
        if (!string.IsNullOrEmpty(currentARData.assets.image))
        {
            statusText.text = "Loading Historical Reconstruction...";
            using (UnityWebRequest imgRequest = UnityWebRequestTexture.GetTexture(currentARData.assets.image))
            {
                yield return imgRequest.SendWebRequest();
                if (imgRequest.result == UnityWebRequest.Result.Success)
                {
                    // Handle texture (e.g. assign to a material)
                }
            }
        }
        progressBar.value = 0.7f;

        // Download Audio
        if (!string.IsNullOrEmpty(currentARData.assets.audio))
        {
            statusText.text = "Loading Voice Narration...";
            using (UnityWebRequest audioRequest = UnityWebRequestMultimedia.GetAudioClip(currentARData.assets.audio, AudioType.MPEG))
            {
                yield return audioRequest.SendWebRequest();
                if (audioRequest.result == UnityWebRequest.Result.Success)
                {
                    // Handle audio clip
                }
            }
        }
        progressBar.value = 1.0f;

        statusText.text = "Experience Ready!";
        yield return new WaitForSeconds(1f);
        
        loadingPanel.SetActive(false);
        isLoaded = true;
        
        // Trigger AR Spawn
        SendMessage("OnContentReady", currentARData);
    }

    private void ShowError(string message)
    {
        if (loadingPanel != null) loadingPanel.SetActive(false);
        if (errorPanel != null)
        {
            errorPanel.SetActive(true);
            errorText.text = message;
        }
        Debug.LogError("AR Loading Error: " + message);
    }
}
