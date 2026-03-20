using UnityEngine;
using TMPro;
using System.Collections.Generic;

/**
 * ARUIManager.cs
 * Handles AR HUD, Subtitle sync, and UI notifications.
 */
public class ARUIManager : MonoBehaviour
{
    [Header("UI Elements")]
    public TextMeshProUGUI subtitleText;
    public TextMeshProUGUI placeNameText;
    public GameObject hudPanel;

    [Header("Audio")]
    public AudioSource audioSource;

    private List<ARContentLoader.ScriptSegment> currentScript;
    private int currentSegmentIndex = 0;
    private bool isPlaying = false;

    public void SetupHUD(ARContentLoader.ARData data)
    {
        placeNameText.text = data.placeName;
        currentScript = data.script;
        currentSegmentIndex = 0;
        hudPanel.SetActive(true);
        subtitleText.text = "";
        
        // Reset Renderer for fresh animation
        GetComponent<ARRenderer>().SetAvatarTalking(false);
    }

    public void StartExperience()
    {
        if (audioSource != null && audioSource.clip != null)
        {
            audioSource.Play();
            isPlaying = true;
        }
    }

    void Update()
    {
        if (!isPlaying || currentScript == null || currentSegmentIndex >= currentScript.Count) return;

        // SUBTITLE SYNC & ANIMATION LOGIC
        if (audioSource.time >= currentScript[currentSegmentIndex].startTime)
        {
            subtitleText.text = currentScript[currentSegmentIndex].text;
            
            // Trigger Talking Animation
            GetComponent<ARRenderer>().SetAvatarTalking(true);
            
            // Logic to stop talking could be based on a fixed duration or the gap between segments
            // For now, let's keep it talking until the next segment or end
            
            currentSegmentIndex++;
        }

        if (!audioSource.isPlaying && isPlaying)
        {
            isPlaying = false;
            subtitleText.text = "";
            GetComponent<ARRenderer>().SetAvatarTalking(false);
        }
    }

    public void ReplayExperience()
    {
        if (currentScript == null) return;
        currentSegmentIndex = 0;
        audioSource.Stop();
        audioSource.time = 0;
        audioSource.Play();
        isPlaying = true;
    }

    public void SwitchMode(string newMode)
    {
        // This would call the backend /api/generate-full-ar again with the new mode
        // and trigger a reload in ARContentLoader
        Debug.Log("Switching mode to: " + newMode);
        // GetComponent<ARContentLoader>().StartLoadingWithMode(newMode);
    }
}
